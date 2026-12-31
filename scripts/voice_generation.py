"""Incremental narration generation with per-file provenance and atomic outputs."""
import argparse
import hashlib
import json
import subprocess
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def load_inputs(root):
    source = (root / 'shared/voice/sohee/lines.js').read_text(encoding='utf-8-sig')
    lines = json.loads(source[source.index('{'):source.rindex('}') + 1])
    settings = json.loads((root / 'config/voice-generation.json').read_text(encoding='utf-8'))
    record_file = root / 'config/voice-recordings.json'
    records = json.loads(record_file.read_text(encoding='utf-8')) if record_file.exists() else {}
    return lines, settings, records

def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()

def settings_for(settings, key, speaker=None, root=None):
    if key.startswith('english/'):
        english = {**settings, 'language': 'en', 'max_tokens': 48, 'terminal_punctuation': '.', 'style': 'Speak in clear, friendly American English for a young child. Say the single letter name or word once, then stop.'}
        file = root / 'config/english-pronunciation.json' if root else None
        if speaker and file and file.exists():
            english.update(json.loads(file.read_text(encoding='utf-8')).get(speaker + '/' + key, {}))
        return english
    if key in {f'park/count-{n}' for n in range(1, 21)}:
        short = {**settings, 'max_tokens': 48, 'terminal_punctuation': '.', 'style': 'Speak one Korean number clearly and warmly for a young child, once, then stop.'}
        if (speaker, key) in {('sohee', 'park/count-1'), ('sohee', 'park/count-3'), ('vivian', 'park/count-4')}:
            short['seed'] = 328
        if (speaker, key) == ('sohee', 'park/count-3'):
            short.update(seed=329, max_tokens=24)
        file = root / 'config/number-pronunciation.json' if root else None
        if speaker and file and file.exists():
            short.update(json.loads(file.read_text(encoding='utf-8')).get(speaker + '/' + key, {}))
        return short
    return settings

def pending(root, lines, settings, records, group=None):
    result = []
    for speaker in settings['speakers']:
        for key, text in lines.items():
            if group and not key.startswith(group + '/'):
                continue
            file = root / 'shared/voice' / speaker / (key + '.ogg')
            old = records.get(speaker + '/' + key, {})
            if (old.get('text') != text or old.get('settings') != settings_for(settings, key, speaker, root) or
                    not file.exists() or old.get('audio_sha256') != digest(file)):
                result.append((speaker, key, text))
    return result

def publish_records(temporary, destination):
    # On Windows a reader can briefly hold the index open without delete sharing.
    for attempt in range(6):
        try:
            temporary.replace(destination)
            return
        except PermissionError:
            if attempt == 5:
                raise
            time.sleep(0.1 * (attempt + 1))

def generate(root, engine, model, ffmpeg, group=None):
    lines, settings, records = load_inputs(root)
    if model.name != settings['model']:
        raise ValueError('Model filename differs from config/voice-generation.json')
    work_root = root / '.tmp/voices'
    work_root.mkdir(parents=True, exist_ok=True)
    for speaker, key, text in pending(root, lines, settings, records, group):
        line_settings = settings_for(settings, key, speaker, root)
        with tempfile.TemporaryDirectory(dir=work_root) as directory:
            work = Path(directory)
            requests, waves = work / 'requests', work / 'waves'
            requests.mkdir()
            waves.mkdir()
            (requests / 'line.txt').write_text(line_settings.get('synthesis_text', text + line_settings.get('terminal_punctuation', '')), encoding='utf-8')
            command = [str(engine), '--task', 'tts', '--family', 'qwen3_tts',
                       '--backend', 'cpu', '--threads', '4', '--model', str(model),
                       '--batch-text-dir', str(requests), '--out-dir', str(waves),
                       '--language', line_settings['language'], '--seed', str(line_settings['seed']),
                       '--request-option', 'voice_id=' + speaker,
                       '--instruct', line_settings['style'], '--max-tokens', str(line_settings['max_tokens'])]
            subprocess.run(command, check=True, timeout=1200, stdout=subprocess.DEVNULL)
            preset = settings['speakers'][speaker]
            encoding = settings['encoding']
            filters = f"rubberband=pitch={2 ** (preset['semitones'] / 12):.9f}:formant=shifted:pitchq=quality"
            if preset['high_shelf_db']:
                filters += f",highshelf=f=2500:g={preset['high_shelf_db']}"
            filters += f",loudnorm=I={encoding['loudness']}:TP={encoding['peak']}:LRA={encoding['range']},apad=pad_dur={encoding['padding']}"
            output = work / 'line.ogg'
            subprocess.run([str(ffmpeg), '-hide_banner', '-loglevel', 'error', '-y',
                            '-i', str(waves / 'line.wav'), '-af', filters,
                            '-ar', str(encoding['sample_rate']), '-ac', '1',
                            '-c:a', 'libvorbis', '-q:a', str(encoding['quality']), str(output)], check=True)
            if output.stat().st_size < 1000 or output.read_bytes()[:4] != b'OggS':
                raise ValueError('Invalid generated recording')
            subprocess.run([str(ffmpeg), '-v', 'error', '-i', str(output), '-f', 'null', '-'], check=True)
            destination = root / 'shared/voice' / speaker / (key + '.ogg')
            destination.parent.mkdir(parents=True, exist_ok=True)
            output.replace(destination)
            records[speaker + '/' + key] = {
                'text': text, 'settings': line_settings, 'audio_sha256': digest(destination),
                'origin': 'generated'
            }
            temporary = root / 'config/voice-recordings.json.tmp'
            temporary.write_text(json.dumps(records, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
            publish_records(temporary, root / 'config/voice-recordings.json')
            print('Generated', speaker, key, flush=True)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--group')
    for key in ('engine', 'model', 'ffmpeg'):
        parser.add_argument('--' + key, type=Path)
    args = parser.parse_args()
    lines, settings, records = load_inputs(ROOT)
    changes = pending(ROOT, lines, settings, records, args.group)
    if args.check:
        for speaker, key, _ in changes:
            print('Needs recording:', speaker, key)
        raise SystemExit(1 if changes else 0)
    if not changes:
        print('All recordings match their scripts and settings.')
        return
    if not all((args.engine, args.model, args.ffmpeg)):
        parser.error('--engine, --model and --ffmpeg are required for changed recordings')
    generate(ROOT, args.engine, args.model, args.ffmpeg, args.group)

if __name__ == '__main__':
    main()
