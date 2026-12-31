import copy
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import voice_generation as voice

class GenerationTests(unittest.TestCase):
    def test_record_index_retries_only_transient_permission_errors(self):
        with patch('voice_generation.time.sleep'), patch.object(Path, 'replace') as replace:
            replace.side_effect = [PermissionError(), None]
            voice.publish_records(Path('index.tmp'), Path('index'))
            self.assertEqual(replace.call_count, 2)
            replace.side_effect = PermissionError()
            with self.assertRaises(PermissionError):
                voice.publish_records(Path('index.tmp'), Path('index'))
            replace.side_effect = FileNotFoundError()
            with self.assertRaises(FileNotFoundError):
                voice.publish_records(Path('index.tmp'), Path('index'))

    def test_english_settings_preserve_korean_recordings(self):
        settings = {'language': 'ko', 'max_tokens': 220, 'style': 'Korean prompt'}
        self.assertEqual(voice.settings_for(settings, 'story/robot-1'), settings)
        english = voice.settings_for(settings, 'english/letter-a')
        self.assertEqual(english['language'], 'en')
        self.assertEqual(english['max_tokens'], 48)
        self.assertEqual(english['terminal_punctuation'], '.')
        self.assertEqual(settings['language'], 'ko')

    def test_changes_and_failed_generation_preserve_recording(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            folder = root / 'shared/voice/sohee'
            (folder / 'battle').mkdir(parents=True)
            (root / 'config').mkdir()
            text = '안녕'
            key = 'battle/hello'
            recording = folder / 'battle/hello.ogg'
            recording.write_bytes(b'OggS' + b'a' * 1100)
            settings = json.loads((voice.ROOT / 'config/voice-generation.json').read_text(encoding='utf-8'))
            settings['model'] = 'test.gguf'
            settings['speakers'] = {'sohee': settings['speakers']['sohee']}
            records = {'sohee/' + key: {'text': text, 'settings': settings, 'audio_sha256': voice.digest(recording)}}
            lines = {key: text}
            self.assertEqual(voice.pending(root, lines, settings, records), [])
            changed = {key: '바뀐 대사'}
            self.assertEqual(len(voice.pending(root, changed, settings, records)), 1)
            altered_settings = copy.deepcopy(settings)
            altered_settings['seed'] += 1
            self.assertEqual(len(voice.pending(root, lines, altered_settings, records)), 1)
            (folder / 'lines.js').write_text('const SoheeLines = ' + json.dumps(changed) + ';', encoding='utf-8')
            (root / 'config/voice-generation.json').write_text(json.dumps(settings), encoding='utf-8')
            metadata = root / 'config/voice-recordings.json'
            metadata.write_text(json.dumps(records), encoding='utf-8')
            previous = recording.read_bytes(), metadata.read_bytes()
            with patch('voice_generation.subprocess.run', side_effect=RuntimeError('engine failed')):
                with self.assertRaises(RuntimeError):
                    voice.generate(root, Path('engine'), Path('test.gguf'), Path('ffmpeg'))
            self.assertEqual(previous, (recording.read_bytes(), metadata.read_bytes()))
            def fake_process(command, **kwargs):
                if '--out-dir' in command:
                    (Path(command[command.index('--out-dir') + 1]) / 'line.wav').write_bytes(b'wave fixture')
                elif command[-1].endswith('.ogg'):
                    Path(command[-1]).write_bytes(b'OggS' + b'b' * 1200)
            with patch('voice_generation.subprocess.run', side_effect=fake_process) as run:
                voice.generate(root, Path('engine'), Path('test.gguf'), Path('ffmpeg'))
                self.assertEqual(run.call_count, 3)
                voice.generate(root, Path('engine'), Path('test.gguf'), Path('ffmpeg'))
                self.assertEqual(run.call_count, 3)
            updated_lines, updated_settings, updated_records = voice.load_inputs(root)
            self.assertEqual(voice.pending(root, updated_lines, updated_settings, updated_records), [])
            recording.write_bytes(b'damaged')
            self.assertEqual(len(voice.pending(root, lines, settings, records)), 1)

if __name__ == '__main__':
    unittest.main()
