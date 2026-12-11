'use strict';

const Park = (() => {
  const base = new URL('../', document.currentScript.src);
  const url = (path) => new URL(path, base).href;
  const characters = CharacterCatalog;
  const areas = {
    hangul: { name: '한글', symbol: '가', color: '#ffabbb' },
    numbers: { name: '숫자', symbol: '3', color: '#ffcb7b' },
    inference: { name: '추론', symbol: '✦', color: '#97ded4' },
    thinking: { name: '사고력', symbol: '◆', color: '#c5b4ff' },
  };
  const games = [
    { id: 'blocks', area: 'hangul', name: '글자 블록 대전', description: '자음과 모음을 합쳐 글자 마법을 쏴요.', skill: '글자 만들기' },
    { id: 'word-pieces', area: 'hangul', name: '낱말 조각 대전', description: '두 글자를 순서대로 놓아 마법을 완성해요.', skill: '낱말 순서' },
    { id: 'more-less', area: 'numbers', name: '별 무리 대전', description: '더 많고 적은 별 무리를 찾아 공격해요.', skill: '수량 비교' },
    { id: 'star-combine', area: 'numbers', name: '별 합체 대전', description: '두 무리의 별을 합쳐 별빛 마법을 써요.', skill: '수 합치기' },
    { id: 'shadows', area: 'inference', name: '그림자 대전', description: '같은 그림자를 찾아 구름이와 대전해요.', skill: '윤곽 추론' },
    { id: 'story-order', area: 'inference', name: '이야기 순서 대전', description: '다음 장면을 찾아 이야기 마법을 써요.', skill: '원인과 결과' },
    { id: 'tools', area: 'thinking', name: '척척 도구 대전', description: '알맞은 도구로 문제를 풀고 공격해요.', skill: '도구의 쓰임' },
    { id: 'picture-pieces', area: 'thinking', name: '그림 조각 대전', description: '빠진 그림을 완성해 필살기를 날려요.', skill: '부분과 전체' },
    {
      id: 'battle',
      area: 'hangul',
      name: '숲속 별빛 대전',
      description: '한글을 골라 별빛 마법을 쏴요.',
      skill: '글자 익히기',
    },
    {
      id: 'pairs',
      area: 'hangul',
      name: '한글 짝꿍 카드',
      description: '그림과 첫 글자가 같은 짝을 찾아요.',
      skill: '짝 기억하기',
    },
    {
      id: 'count',
      area: 'numbers',
      name: '반짝별 세기',
      description: '별을 하나씩 톡톡 눌러 세어요.',
      skill: '수 세기',
    },
    {
      id: 'train',
      area: 'numbers',
      name: '칙칙폭폭 숫자 기차',
      description: '비어 있는 기차 칸에 숫자를 태워요.',
      skill: '수의 순서',
    },
    {
      id: 'pattern',
      area: 'inference',
      name: '알록달록 꽃길',
      description: '반복되는 꽃길의 다음 모양을 찾아요.',
      skill: '규칙 찾기',
    },
    {
      id: 'detective',
      area: 'inference',
      name: '꼬마 동물 탐정',
      description: '두 가지 단서를 듣고 동물을 찾아요.',
      skill: '단서 듣기',
    },
    {
      id: 'basket',
      area: 'thinking',
      name: '쏙쏙 바구니',
      description: '함께 담을 물건을 골라요.',
      skill: '분류하기',
    },
    {
      id: 'trail',
      area: 'thinking',
      name: '별 보물 길찾기',
      description: '발판을 따라 별까지 한 칸씩 걸어요.',
      skill: '공간 탐색',
    },
  ];
  const session = new Map();
  function read(key) {
    try {
      return localStorage.getItem('kids-park.' + key) ?? session.get(key);
    } catch {
      return session.get(key);
    }
  }
  function write(key, value) {
    session.set(key, value);
    try {
      localStorage.setItem('kids-park.' + key, value);
    } catch {}
  }
  function shuffled(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
  const gameUrl = (game, hero) =>
    url('games/' + game.area + '/' + game.id + '/index.html?hero=' + hero);
  const homeUrl = (area) => url('index.html#' + area);
  const heroId = new URLSearchParams(location.search).get('hero');
  const hero = Object.hasOwn(characters, heroId) ? heroId : 'jeongwon';
  const rememberedSound = () => read('sound') !== 'off';
  let clip,
    generation = 0,
    context;
  function hush() {
    generation++;
    if (clip) {
      clip.pause();
      clip = null;
    }
    window.speechSynthesis?.cancel();
  }
  function voiceChoice() {
    const value = read('voice');
    return ['sohee', 'vivian', 'device'].includes(value)
      ? value
      : 'sohee';
  }
  // Leaving a game stops scheduled effects as well as narration. Keep hush()
  // separate because a new spoken line should not cut off its reward sound.
  function stopAudio() {
    hush();
    if (context) {
      context.close().catch(() => {});
      context = undefined;
    }
  }
  function narrate(lines, { voice = voiceChoice(), preview = false } = {}) {
    hush();
    if (!preview && !rememberedSound()) return;
    const token = generation;
    function play(i) {
      if (i >= lines.length || token !== generation) return;
      const [key, words, group = 'park'] = lines[i];
      const path = group + '/' + key;
      function device(onError) {
        if (token !== generation) return;
        if (!window.speechSynthesis) {
          onError?.();
          return;
        }
        const u = new SpeechSynthesisUtterance(SoheeLines[path] || words);
        u.lang = 'ko-KR';
        u.rate = 0.96;
        const korean = window.speechSynthesis
          .getVoices()
          .filter((v) => /^ko(?:-|$)/i.test(v.lang));
        // Some devices have no Korean voice, including during voice loading.
        // The saved recording is immediately usable instead of silent speech.
        if (!korean.length && onError) {
          onError();
          return;
        }
        u.voice =
          korean.find((v) =>
            /Natural|Neural|Premium|Enhanced|SunHi|Google/i.test(v.name)
          ) ||
          korean[0] ||
          null;
        u.onend = () => play(i + 1);
        if (onError)
          u.onerror = () => {
            if (token === generation) onError();
          };
        window.speechSynthesis.speak(u);
      }
      function recording(speaker, fallback) {
        if (token !== generation) return;
        const audio = new Audio(url('shared/voice/' + speaker + '/' + path + '.ogg?v=voices3'));
        clip = audio;
        let failed = false;
        const onFailure = () => {
          if (failed || token !== generation) return;
          failed = true;
          fallback();
        };
        audio.onended = () => play(i + 1);
        audio.onerror = onFailure;
        audio.play().catch(onFailure);
      }
      const hasRecording = Object.hasOwn(SoheeLines, path);
      if (voice === 'device') {
        if (!navigator.onLine && hasRecording) {
          recording('sohee', () => device());
          return;
        }
        device(() => {
          if (hasRecording) recording('sohee', () => {});
        });
      } else if (hasRecording) {
        recording(voice, () => device());
      } else device();
    }
    play(0);
  }
  function tone(notes = [523, 784]) {
    if (!rememberedSound()) return;
    try {
      context ||= new (window.AudioContext || window.webkitAudioContext)();
      if (context.state === 'suspended') context.resume().catch(() => {});
      notes.forEach((note, i) => {
        const osc = context.createOscillator(),
          gain = context.createGain();
        const t = context.currentTime + i * 0.095;
        osc.type = 'sine';
        osc.frequency.value = note;
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.1, t + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.23);
        osc.connect(gain);
        gain.connect(context.destination);
        osc.start(t);
        osc.stop(t + 0.25);
        osc.onended = () => {
          osc.disconnect();
          gain.disconnect();
        };
      });
    } catch {}
  }
  function soundButton(button, onEnable) {
    function paint() {
      button.textContent = rememberedSound() ? '♫  소리 켜짐' : '♪  소리 꺼짐';
      button.setAttribute('aria-pressed', String(rememberedSound()));
    }
    paint();
    button.onclick = () => {
      const enabled = !rememberedSound();
      write('sound', enabled ? 'on' : 'off');
      hush();
      paint();
      if (enabled) {
        tone();
        onEnable?.();
      }
    };
    window.addEventListener('pageshow', paint);
  }
  window.addEventListener('pagehide', stopAudio);
  return {
    url,
    characters,
    areas,
    games,
    read,
    write,
    shuffled,
    gameUrl,
    homeUrl,
    hero,
    rememberedSound,
    narrate,
    voiceChoice,
    hush,
    stopAudio,
    tone,
    soundButton,
  };
})();
