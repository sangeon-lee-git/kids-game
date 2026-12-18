"""Decode the new narration and report duration, level and clipping."""
import argparse
import array
import json
import math
import subprocess
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--ffmpeg', required=True, type=Path)
parser.add_argument('--group', default='battle')
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
report = []
source = (root / 'shared/voice/sohee/lines.js').read_text(encoding='utf-8-sig')
lines = json.loads(source[source.index('{'):source.rindex('}') + 1])
keys = sorted(key for key in lines if key.startswith(args.group + '/'))
assert keys, 'No narration scripts in group ' + args.group
for speaker in ('sohee', 'vivian'):
    for key in keys:
        file = root / 'shared/voice' / speaker / (key + '.ogg')
        result = subprocess.run([str(args.ffmpeg), '-v', 'error', '-i', str(file), '-f', 's16le',
                                 '-ar', '24000', '-ac', '1', '-'], capture_output=True, check=True)
        pcm = array.array('h', result.stdout)
        seconds = len(pcm) / 24000
        rms = math.sqrt(sum(v * v for v in pcm) / len(pcm)) / 32768
        peak = max(abs(v) for v in pcm) / 32768
        clipped = sum(abs(v) >= 32760 for v in pcm)
        if args.group == 'english':
            assert 0.3 < seconds < 4.5, (file, seconds)
        else:
            assert 0.5 < seconds < 20, (file, seconds)
        assert 0.008 < rms < 0.3, (file, rms)
        assert clipped == 0, (file, clipped)
        report.append({'speaker': speaker, 'key': file.stem, 'seconds': round(seconds, 2),
                       'rms_db': round(20 * math.log10(rms), 1), 'peak_db': round(20 * math.log10(peak), 1)})
assert len(report) == len(keys) * 2, len(report)
(root / '.tmp').mkdir(exist_ok=True)
(root / '.tmp/voice-report.json').write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding='utf-8')
print(len(report), 'recordings decoded; no clipping. Duration:', min(r['seconds'] for r in report), '-', max(r['seconds'] for r in report), 'seconds.')
