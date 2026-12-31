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
  const audioMode = () => !rememberedSound() ? 'mute'
    : ['effects', 'full'].includes(read('audioMode')) ? read('audioMode') : 'learning';
  const speechEnabled = () => ['learning', 'full'].includes(audioMode());

  function openAudioSettings(voice) {
    let select = document.getElementById('audioMode');
    if (!select) {
      const label = document.createElement('label');
      label.innerHTML = '소리 방식<select id="audioMode"><option value="learning">학습 음성만 · F1</option><option value="full">전체 음성</option><option value="effects">효과음만</option><option value="mute">전체 무음</option></select>';
      (voice.labels[0] || voice).before(label);
      select = label.querySelector('select');
    }
    select.value = audioMode();
    const preview = document.getElementById('voicePreview') || document.getElementById('voiceListen');
    function refreshPreview() {
      hush();
      preview.disabled = ['effects', 'mute'].includes(select.value);
      voice.disabled = select.value !== 'full';
      voice.hidden = select.value === 'learning';
      for (const label of voice.labels) label.hidden = voice.hidden;
    }
    select.onchange = refreshPreview;
    refreshPreview();
  }
  function saveAudioSettings() {
    const mode = document.getElementById('audioMode').value;
    stopAudio();
    if (mode !== 'mute') write('audioMode', mode);
    write('sound', mode === 'mute' ? 'off' : 'on');
    window.dispatchEvent(new Event('park:audio'));
  }
  // The F1 bank contains isolated words, not directions or story narration.
  function learningLines(lines) {
    return lines.flatMap(line => {
      const [key, , group = 'park', term] = line;
      if (group === 'english' || (group === 'park' && /^count-\d+$/.test(key))) return [line];
      if (!term) return [];
      return term.split('. ').map(word => [
        Array.from(word, c => c.codePointAt(0)).join('-'), word, 'hangul'
      ]);
    });
  }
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
  function narrate(lines, { voice = voiceChoice(), preview = false, manual = false, onUnavailable } = {}) {
    if (preview && document.getElementById('audioMode')?.value === 'learning') {
      voice = 'f1';
      lines = [['44032', '가', 'hangul'], ['44032-48169', '가방', 'hangul']];
    }
    if (!preview) {
      if (!speechEnabled()) return;
      if (audioMode() === 'learning') {
        const terms = learningLines(lines);
        if (terms.length || !manual) {
          lines = terms;
          voice = 'f1';
        }
      }
      if (!lines.length) return;
    }
    hush();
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
          onUnavailable?.();
          fallback();
        };
        audio.onended = () => {
          if (voice === 'f1' && group === 'hangul' && i + 1 < lines.length)
            setTimeout(() => play(i + 1), 360);
          else play(i + 1);
        };
        audio.onerror = onFailure;
        audio.play().catch(onFailure);
      }
      const hasRecording = Object.hasOwn(SoheeLines, path);
      if (voice === 'f1' || group === 'tools') {
        recording('f1', () => device());
      } else if (voice === 'device') {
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
  // A short filtered noise burst gives paper, leaves and wind their texture.
  function rustle(ctx, motif, correct) {
    const duration = correct ? 0.23 : 0.13;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const start = ctx.currentTime;
    const hz = { page: 2600, flight: 780, petal: 3600, shell: 4200 }[motif];
    filter.frequency.setValueAtTime(hz, start);
    filter.frequency.exponentialRampToValueAtTime(motif === 'flight' ? 1950 : hz / 3, start + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.095, start + (motif === 'flight' ? 0.08 : 0.012));
    gain.gain.linearRampToValueAtTime(0, start + duration);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
  }
  function tone(notes = [523, 784], {type = "sine", effect, correct} = {}) {
    if (!rememberedSound()) return;
    try {
      context ||= new (window.AudioContext || window.webkitAudioContext)();
      if (context.state === 'suspended') context.resume().catch(() => {});
      if (effect === 'page' || effect === 'flight' || effect === 'shell' || (effect === 'petal' && !correct))
        rustle(context, effect, correct);
      notes.forEach((note, i) => {
        const osc = context.createOscillator(),
          gain = context.createGain();
        const t = context.currentTime + i * 0.095;
        osc.type = type;
        osc.frequency.setValueAtTime(note, t);
        if (effect) {
          const slide = ['steam','rainbow','paw','flight','merge'].includes(effect);
          const end = slide && correct ? 1.32 : correct ? 0.98 : 0.76;
          osc.frequency.exponentialRampToValueAtTime(note * end, t + 0.095);
        }
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(effect ? 0.055 : 0.1, t + (effect ? 0.006 : 0.014));
        gain.gain.exponentialRampToValueAtTime(0.001, t + (effect && !['steam','star','spark'].includes(effect) ? 0.115 : 0.23));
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
      stopAudio();
      paint();
      if (enabled) {
        tone();
        onEnable?.();
      }
    };
    window.addEventListener('park:audio', paint);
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
    rememberedSound, speechEnabled, audioMode, openAudioSettings, saveAudioSettings,
    narrate,
    voiceChoice,
    hush,
    stopAudio,
    tone,
    soundButton,
  };
})();
