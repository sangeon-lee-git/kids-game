"""Generate the approved battle narration using the existing Qwen3-TTS presets.

Pass --engine, --model and --ffmpeg paths. No cloud service or reference voice.
Intermediate files stay in .tmp/voices; only Ogg recordings belong in the site.
"""
import argparse
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
for option in ('engine', 'model', 'ffmpeg'):
    parser.add_argument('--' + option, required=True, type=Path)
args = parser.parse_args()
source = (ROOT / 'shared/voice/sohee/lines.js').read_text(encoding='utf-8-sig')
lines = json.loads(source[source.index('{'):source.rindex('}') + 1])
lines = {key: value for key, value in lines.items() if key.startswith('battle/')}
style = 'Speak in Korean with a cheerful, light, friendly tone for a young child. Keep pronunciation clear and the pace relaxed.'

for speaker, semitones in [('sohee', 2), ('vivian', 1)]:
    pending = [(key, value) for key, value in lines.items()
               if not (ROOT / 'shared/voice' / speaker / (key + '.ogg')).exists()]
    for start in range(0, len(pending), 4):
        batch = pending[start:start + 4]
        work = ROOT / '.tmp/voices' / speaker / str(start)
        requests, waves = work / 'requests', work / 'waves'
        requests.mkdir(parents=True, exist_ok=True)
        waves.mkdir(parents=True, exist_ok=True)
        for key, words in batch:
            (requests / (key.split('/')[1] + '.txt')).write_text(words, encoding='utf-8')
        command = [str(args.engine), '--task', 'tts', '--family', 'qwen3_tts',
                   '--backend', 'cpu', '--threads', '4', '--model', str(args.model),
                   '--batch-text-dir', str(requests), '--out-dir', str(waves),
                   '--language', 'ko', '--seed', '327', '--request-option', 'voice_id=' + speaker,
                   '--instruct', style, '--max-tokens', '220']
        print(f'Generating {speaker}: {start + 1}-{start + len(batch)} / {len(pending)}', flush=True)
        with (work / 'engine.log').open('w', encoding='utf-8') as log:
            subprocess.run(command, stdout=log, stderr=subprocess.STDOUT, timeout=1200, check=True)
        for key, words in batch:
            raw = waves / (key.split('/')[1] + '.wav')
            out = ROOT / 'shared/voice' / speaker / (key + '.ogg')
            out.parent.mkdir(parents=True, exist_ok=True)
            filters = f'rubberband=pitch={2 ** (semitones / 12):.9f}:formant=shifted:pitchq=quality'
            if speaker == 'vivian':
                filters += ',highshelf=f=2500:g=1.5'
            filters += ',loudnorm=I=-20:TP=-1.5:LRA=8,apad=pad_dur=0.15'
            subprocess.run([str(args.ffmpeg), '-hide_banner', '-loglevel', 'error', '-y',
                            '-i', str(raw), '-af', filters, '-ar', '24000', '-ac', '1',
                            '-c:a', 'libvorbis', '-q:a', '5', str(out)], check=True)
            if out.stat().st_size < 1000:
                raise RuntimeError('Empty recording: ' + str(out))
            print('Saved', speaker, key, flush=True)
