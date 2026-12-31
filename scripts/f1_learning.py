"""Build the approved Supertonic 3 F1 learning set from local weights."""
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
META = ROOT / 'config/f1-learning.json'
BANK = ROOT / 'shared/voice/f1'


def inventory():
    data = (ROOT / 'shared/voice/sohee/lines.js').read_text(encoding='utf8')
    lines = json.loads(data[data.index('{'):data.rindex('}')+1])
    terms = {k:v for k,v in lines.items() if re.match(r'english/|park/count-\d+$', k)}
    words = (ROOT / 'shared/hangul/words.js').read_text(encoding='utf8')
    korean = set(re.findall(r"(?:s|word): '([가-힣]+)'", words))
    blocks = (ROOT / 'games/hangul/blocks/game.js').read_text(encoding='utf8')
    entries = json.loads(blocks.split('const blockWords = ', 1)[1].split(';', 1)[0])
    for _, word in entries:
        korean.update((word, word[0]))
    for text in sorted(korean):
        terms['hangul/' + '-'.join(str(ord(c)) for c in text)] = text
    tools = (ROOT / 'games/thinking/tools/game.js').read_text(encoding='utf8')
    prompts = json.loads(tools.split('const toolPrompts = ',1)[1].split(';',1)[0])
    terms.update({'tools/task-'+str(i):text for i,text in enumerate(prompts)})
    return terms


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    check = sys.argv[1:] == ['--check']
    records = json.loads(META.read_text(encoding='utf8')) if META.exists() else {}
    terms = inventory()
    if check:
        assert set(records) == {'f1/'+key for key in terms}
    else:
        import numpy as np
        import soundfile as sf
        from supertonic import TTS
        model = Path(sys.argv[1])
        engine = TTS(model='supertonic-3', model_dir=model, auto_download=False,
                     intra_op_num_threads=4, inter_op_num_threads=1)
        style = engine.get_voice_style('F1')
    demo = '가 가방 나 나비 하나 둘 셋 A Apple Dog'.split()
    for key, text in terms.items():
        path = BANK / (key+'.ogg')
        retry = text in ('셋', '열셋', '하', '국', '밥', '공룡', '시계')
        seed = 78 if text in ('열셋', '하') else 123 if retry else 42+demo.index(text) if text in demo else int(hashlib.sha256(key.encode()).hexdigest()[:7],16)
        settings = dict(text=text, model='Supertonic 3', voice='F1', speed=.83 if retry else .78,
                        pitch_ratio=1.035, steps=10, seed=seed, language='en' if key.startswith('english/') else 'ko',
                        prompt=text if text.endswith('?') else text + ('.' if retry else '!'))
        uid = 'f1/'+key
        old = records.get(uid, {})
        if path.exists() and old == dict(settings, audio_sha256=sha(path)):
            continue
        if check:
            raise ValueError(uid)
        np.random.seed(seed)
        x,_ = engine.synthesize(settings['prompt'], voice_style=style, lang=settings['language'],
                                speed=settings['speed'], total_steps=settings['steps'])
        x = x.squeeze()
        z = np.where(abs(x)>.003)[0]
        x = x[max(0,z[0]-3500):z[-1]+5500]
        x = np.interp(np.arange(0,len(x)-1,settings['pitch_ratio']),np.arange(len(x)),x)
        x *= min(.86/max(abs(x)),.055/np.sqrt(np.mean(x*x)))
        path.parent.mkdir(parents=True,exist_ok=True)
        sf.write(path,x,engine.sample_rate,subtype='VORBIS')
        records[uid] = dict(settings,audio_sha256=sha(path))
        META.write_text(json.dumps(records,ensure_ascii=False,indent=2,sort_keys=True)+'\n',encoding='utf8')
    print(len(terms), 'F1 recordings verified')


if __name__ == '__main__':
    main()
