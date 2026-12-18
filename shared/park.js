'use strict';

const Park = (() => {
  const base = new URL('../', document.currentScript.src);
  const url = (path) => new URL(path, base).href;
  const characters = CharacterCatalog;
  const { areas, games } = GameCatalog;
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
        const english = group === 'english';
        u.lang = english ? 'en-US' : 'ko-KR';
        u.rate = 0.96;
        const voices = window.speechSynthesis
          .getVoices()
          .filter((v) => (english ? /^en(?:-|$)/i : /^ko(?:-|$)/i).test(v.lang));
        // Some devices have no Korean voice, including during voice loading.
        // The saved recording is immediately usable instead of silent speech.
        if (!voices.length && onError) {
          onError();
          return;
        }
        u.voice =
          voices.find((v) => (!english || /^en-US$/i.test(v.lang)) &&
            /Natural|Neural|Premium|Enhanced|SunHi|Google/i.test(v.name)
          ) ||
          (english && voices.find(v => /^en-US$/i.test(v.lang))) || voices[0] ||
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
