'use strict';

(() => {
  const game = Park.games.find((item) => item.id === document.body.dataset.game);
  const selectedHero = Park.characters[Park.hero];
  const hero = activity.heroImage ? { ...selectedHero, image: activity.heroImage(Park.hero) } : selectedHero;
  const area = Park.areas[game.area];
  const main = document.querySelector('main');
  main.innerHTML = '<header>' + ParkHome.link() + '<div class="header-actions"><button class="small" id="sound"></button><button class="small" id="settings">보호자 설정</button></div></header>' +
    '<section class="intro"><h1>' + game.name + '</h1><div class="round-label" id="roundLabel"></div></section>' + BattleStage +
    '<section class="lesson" aria-label="학습 문제"><div class="lesson-top"><span class="step">' + area.name + ' · ' + game.skill + '</span><div class="dots" id="dots"></div></div>' +
    '<div class="battle-question"><h2 id="question" tabindex="-1"></h2><button class="listen" id="listen">♫ 다시 듣기</button></div>' +
    '<div class="activity-board" id="board"></div><div class="choices" id="choices"></div><p class="feedback" id="feedback" role="status"></p><button class="primary next-turn" id="next" hidden></button></section>' +
    '<footer class="bottom"><span>틀려도 괜찮아. 천천히 골라 봐!</span><span>' + hero.name + ' · ' + hero.pet + ' 인형과 함께</span></footer>';

  const el = (tag, className, text) => {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text !== undefined) item.textContent = text;
    return item;
  };
  const at = (id) => document.getElementById(id);
  const result = el('dialog', 'battle-dialog');
  result.id = 'battleResult';
  result.setAttribute('aria-labelledby', 'resultTitle');
  result.innerHTML = '<img class="result-hero" src="' + hero.image + '" alt="' + hero.name + '"><div class="result-stars" aria-label="별 다섯 개">★★★★★</div><h2 id="resultTitle" tabindex="-1">멋진 대전이었어!</h2><p>다섯 번의 마법을 모두 해냈어.</p><div id="learned" class="learned"></div><button class="primary" id="again">한 번 더 대전하기</button>' + ParkHome.link();
  const settings = el('dialog', 'battle-dialog');
  settings.id = 'battleSettings';
  settings.setAttribute('aria-labelledby', 'settingsTitle');
  settings.innerHTML = '<h2 id="settingsTitle">보호자 설정</h2><label>목소리<select id="voiceSelect"><option value="sohee">소희 · 밝은 목소리</option><option value="vivian">Vivian · 경쾌한 목소리</option><option value="device">기기 한국어 음성</option></select></label><button class="small" id="voicePreview">목소리 미리 듣기</button><label>액션 연출<select id="motionSelect"><option value="strong">박진감 있게</option><option value="gentle">부드럽게</option></select></label><p>틀려도 감점은 없어요. 같은 단계에서 두 번 틀리면 정답에 테두리가 생겨요.</p><button class="primary" id="apply">적용하고 새로 시작</button><button class="small" id="settingsClose">돌아가기</button>';
  document.body.append(result, settings);
  activity.addSettings?.(settings);
  const story = game.reward ? StoryRewards.create(game.reward, hero, { renderArt: activity.storyArt }) : null;
  if (story) {
    document.body.classList.add('story-mode');
    main.querySelector('.lesson').before(story.root);
    result.querySelector('.result-stars').remove();
    result.querySelector('h2').textContent = story.theme.end;
    result.querySelector('p').textContent = hero.name + ', 함께 해냈어!';
    at('again').textContent = '한 번 더 놀기';
  }
  activity.setup?.({ main, result, settings, story, hero });
  at('heroName').textContent = hero.name;
  at('heroSprite').src = hero.image;
  at('arena').setAttribute('aria-label', hero.name + '와 구름이의 마법 대전');
  document.title = game.name + ' · 별빛 놀이공원';
  let deck = [], round = 0, completed = 0, phase = 'starting', mistakes = 0, step = 0;
  let timers = [], activeVoice, correctKey;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gentle = () => reduced() || Park.read('battle.motion') === 'gentle';
  const setPhase = (value) => {
    phase = value;
    document.body.dataset.phase = value;
  };
  function later(fn, delay) { timers.push(setTimeout(fn, delay)); }
  function clearEffects() {
    timers.forEach(clearTimeout);
    timers = [];
    const effects = { hero: ['attack', 'kick', 'beam', 'guarding'], rival: ['hit', 'countering'],
      arena: ['beam', 'finisher', 'shaking', 'static-strike', 'static-guard'], energy: ['fire'],
      impact: ['burst'], slash: ['active'], shield: ['active'], counterShot: ['active'],
      combatLabel: ['active'], combo: ['pulse'] };
    for (const [id, classes] of Object.entries(effects)) at(id).classList.remove(...classes);
  }
  function lockChoices(locked) {
    for (const button of at('choices').querySelectorAll('button')) button.disabled = locked;
    for (const button of at('board').querySelectorAll('button')) button.disabled = locked;
    for (const button of at('choiceAudio')?.querySelectorAll('button') || []) button.disabled = locked;
  }
  function combat(guard) {
    clearEffects();
    if (story) return;
    const heroBox = at('hero'), rivalBox = at('rival');
    const heroMiddle = heroBox.offsetTop + heroBox.offsetHeight / 2;
    const rivalMiddle = rivalBox.offsetTop + rivalBox.offsetHeight / 2;
    at('arena').style.setProperty('--dash', Math.max(35, rivalBox.offsetLeft - heroBox.offsetLeft - heroBox.offsetWidth * .45) + 'px');
    at('energy').style.top = (heroMiddle - 38) + 'px';
    at('slash').style.top = (heroMiddle - 36) + 'px';
    at('impact').style.top = (rivalMiddle - 72) + 'px';
    at('impact').style.left = (rivalBox.offsetLeft - 8) + 'px';
    at('counterShot').style.top = (rivalMiddle - 21) + 'px';
    Object.assign(at('shield').style, { top: (heroBox.offsetTop - 10) + 'px', bottom: 'auto',
      left: (heroBox.offsetLeft - 12) + 'px', width: (heroBox.offsetWidth + 24) + 'px', height: (heroBox.offsetHeight + 20) + 'px' });
    at('combatLabel').style.top = Math.max(86, Math.min(heroBox.offsetTop, rivalBox.offsetTop) - 48) + 'px';
    const final = completed === 5;
    const move = (completed - 1) % 3;
    at('arena').classList.toggle('gentle', gentle());
    at('combatLabel').textContent = guard ? '반짝 방패!' : final ? '필살! 별빛 파동!' : ['반짝 돌진 펀치!', '빙글 별빛 킥!', '무지개 에너지파!'][move];
    at('combatLabel').classList.add('active');
    if (gentle()) {
      at('arena').classList.add(guard ? 'static-guard' : 'static-strike');
    } else if (guard) {
      at('hero').classList.add('guarding');
      at('rival').classList.add('countering');
      at('shield').classList.add('active');
      at('counterShot').classList.add('active');
    } else {
      at('hero').classList.add('attack');
      if (move === 1) at('hero').classList.add('kick');
      if (move === 2 || final) {
        at('hero').classList.add('beam');
        at('arena').classList.add('beam');
      }
      if (final) at('arena').classList.add('finisher');
      at('rival').classList.add('hit');
      at('arena').classList.add('shaking');
      at('energy').classList.add('fire');
      at('impact').classList.add('burst');
      at('impactText').textContent = final ? '콰앙!' : '팡!';
      at('slash').classList.add('active');
    }
  }
  function meter() {
    at('rivalFill').style.width = (5 - completed) * 20 + '%';
    at('rivalMeter').setAttribute('aria-valuenow', (5 - completed) * 20);
    at('energyNote').textContent = '구름 에너지 ' + (5 - completed) + ' / 5';
    at('combo').textContent = '★ ' + completed + ' HIT';
    at('roundLabel').textContent = activity.roundLabel?.(completed, round) ?? (Math.min(round + 1, 5) + ' / 5 문제');
    at('dots').replaceChildren();
    for (let i = 0; i < 5; i++) at('dots').append(el('span', 'dot' + (i < completed ? ' done' : '') + (i === round ? ' current' : '')));
    at('dots').setAttribute('aria-label', '맞힌 문제 ' + completed + '개, 전체 5개');
  }
  function speak(manual = false) { if (activeVoice) Park.narrate(activity.promptLines?.(deck[round], activeVoice) || [activeVoice], { manual }); }
  function question(text, key, group = 'battle', words = text) {
    at('question').textContent = text;
    activeVoice = [key, words, group];
  }
  function wrong() {
    if (phase !== 'playing') return;
    const focusTarget = document.activeElement;
    mistakes++;
    setPhase('defending');
    lockChoices(true);
    combat(true);
    AnswerEffects.show(false);
    at('feedback').textContent = story ? (mistakes >= 2 ? '반짝이는 테두리를 살펴봐!' : '괜찮아, 다시 골라 봐.') : mistakes >= 2 ? '반짝 방패! 테두리가 반짝이는 답을 살펴봐.' : '반짝 방패! 괜찮아, 다시 골라 봐.';
    Park.narrate([['retry', '천천히 다시 해 보자.'], ...(activeVoice?.[2] === 'english' ? [activeVoice] : [])]);
    if (activity.hintAfter) {
      const hint = activity.revealHint(deck[round], at('board'), mistakes);
      at('feedback').textContent = mistakes >= activity.hintAfter ? '테두리가 있는 답을 살펴봐!' : hint || '그림에서 단서를 찾아봐!';
    }
    if (mistakes >= (activity.hintAfter ?? 2)) {
      [...at('choices').children].find(b => b.dataset.key === String(correctKey))?.classList.add('hint');
      if (!activity.hintAfter) activity.revealHint?.(deck[round], at('board'));
    }
    later(() => {
      clearEffects(); setPhase('playing'); lockChoices(false);
      if (!settings.open && focusTarget?.isConnected) focusTarget.focus({ preventScroll: true });
    }, gentle() ? 320 : 920);
  }
  function win(option, cards) {
    if (phase !== 'playing') return;
    setPhase('attacking');
    completed++;
    lockChoices(true);
    meter();
    combat(false);
    if (story) {
      story.update(completed, activity.storyDetail?.(deck[round], deck));
      at('feedback').textContent = story.theme.lines[completed];
      activity.reveal?.(deck[round], at('board'));
      const confirmation = activity.completionLines?.(deck[round]) || (activeVoice?.[2] === 'english' ? [activeVoice] : []);
      Park.narrate([...confirmation, story.voice(completed)]);
      setPhase('between');
      at('next').textContent = completed === 5 ? story.theme.resultButton : '다음 문제 →';
      at('next').hidden = false;
      at('next').focus({ preventScroll: true });
      AnswerEffects.show(true, cards);
      return;
    }
    AnswerEffects.show(true, cards);
    at('feedback').textContent = '★ 맞았어! 구름 에너지가 한 칸 줄었어.';
    Park.narrate([['right', '맞았어! 별 하나를 모았어.']]);
    later(() => {
      clearEffects();
      setPhase('between');
      at('next').textContent = completed === 5 ? '대전 결과 보기 ★' : '다음 문제 →';
      at('next').hidden = false;
      if (!settings.open) at('next').focus({ preventScroll: true });
    }, gentle() ? 420 : 1150);
  }
  function choices(options, answer, onCorrect = win, { shuffle = true } = {}) {
    ActivityValidation.choices(options, answer);
    step++;
    const thisStep = step;
    correctKey = answer;
    mistakes = 0;
    at('choices').replaceChildren();
    at('choices').style.setProperty('--choice-count', options.length);
    const arranged = shuffle ? Park.shuffled(options) : options;
    at('choiceAudio')?.remove();
    for (const option of arranged) {
      const button = el('button', 'choice');
      button.type = 'button';
      button.dataset.key = option.key;
      button.setAttribute('aria-label', option.label + (option.caption ? ' · ' + option.caption : ''));
      if (option.art) {
        const picture = el('span', 'choice-picture');
        picture.innerHTML = option.art;
        button.append(picture);
        if (!option.hideLabel) button.append(el('span', 'choice-caption', option.label));
      } else {
        button.append(el('span', 'choice-symbol', option.label));
        if (option.caption) button.append(el('span', 'choice-caption', option.caption));
      }
      button.onclick = () => {
        if (phase !== 'playing' || thisStep !== step || settings.open) return;
        if (option.key !== correctKey) { wrong(); return; }
        button.classList.add('correct');
        onCorrect(option);
        if (phase === 'playing') AnswerEffects.show(true);
      };
      at('choices').append(button);
    }
    if (arranged.some(option => option.listen)) {
      const audioRow = el('div', 'english-choice-audio');
      audioRow.id = 'choiceAudio';
      audioRow.style.setProperty('--choice-count', arranged.length);
      for (const option of arranged) {
        const audio = el('button', 'small', '🔊 듣기');
        audio.type = 'button';
        audio.setAttribute('aria-label', option.label + ' 발음 듣기');
        audio.onclick = () => { if (phase === 'playing' && thisStep === step && !settings.open) Park.narrate([option.listen]); };
        audioRow.append(audio);
      }
      at('choices').after(audioRow);
    }
  }
  function render() {
    activity.dispose?.();
    clearEffects();
    setPhase('playing');
    step++;
    at('next').hidden = true;
    at('choices').replaceChildren();
    at('choiceAudio')?.remove();
    at('board').replaceChildren();
    at('board').className = 'activity-board board-' + game.id;
    at('feedback').textContent = story ? '천천히 답을 골라 봐!' : '답을 고르면 마법이 나가요.';
    at('bubble').textContent = '준비됐니? 함께 마법을 써 보자!';
    const q = deck[round];
    activity.shown?.(q);
    at('board').dataset.question = q.id;
    question(q.prompt, q.voice, q.voiceGroup, q.voiceText);
    if (q.learningText) activeVoice.push(q.learningText);
    activity.show(q, { board: at('board'), el, choices, win, question, feedback: at('feedback'), round, deck, hero,
      complete: (matched, cards) => {
        if (phase !== 'playing' || settings.open) return;
        const index = deck.findIndex(item => item.id === matched.id);
        if (index < round) return;
        [deck[round], deck[index]] = [deck[index], deck[round]];
        activeVoice = [matched.voice, matched.voiceText || matched.prompt, matched.voiceGroup || 'battle'];
        // The fifth task on a six-pair board spans two matches.
        if (deck.length === 6 && round === 4) {
          round++;
          AnswerEffects.show(true, cards);
          activity.penultimate?.(story?.root, matched);
          at('question').textContent = '한 쌍 더 찾으면 완성!';
          at('feedback').textContent = '마지막 두 장을 열어 봐!';
          Park.narrate([activeVoice]);
          meter();
          return;
        }
        win(null, cards);
      },
      picture: (markup, label, className = 'picture-card') => {
        const card = el('div', className);
        card.setAttribute('role', 'img');
        card.setAttribute('aria-label', label);
        card.innerHTML = markup;
        return card;
      }, isPlaying: () => phase === 'playing' && !settings.open });
    meter();
    at('question').focus({ preventScroll: true });
    if (story && round === 0) Park.narrate([story.voice(0), ...(activity.promptLines?.(q, activeVoice) || [activeVoice])]);
    else speak();
  }
  function start() {
    activity.dispose?.();
    clearEffects();
    Park.hush();
    setPhase('starting');
    completed = 0;
    round = 0;
    if (story) { story.update(0); story.root.hidden = false; result.querySelector('.story-finale')?.remove(); }
    step++;
    lockChoices(true);
    at('next').hidden = true;
    if (result.open) result.close();
    if (settings.open) settings.close();
    at('arena').classList.toggle('gentle', gentle());
    meter();
    ParkCountdown.show(story ? story.theme.title : area.name + ' · 마법 대전', () => {
      deck = activity.deck();
      ActivityValidation.deck(deck, true);
      deck = deck.slice(0, activity.memorySize?.() ?? 5);
      activity.begin?.(deck);
      render();
    });
  }
  function finish() {
    setPhase('result');
    Park.write('clear.' + game.id, '1');
    at('learned').replaceChildren(...deck.map(q => {
      if (!activity.review) return el('span', 'learned-item', q.label);
      return activity.review(q, el);
    }));
    if (story) { result.querySelector('h2').after(story.result()); story.root.hidden = true; }
    result.showModal();
    at('resultTitle').focus();
    Park.narrate(story ? [story.voice(5)] : [['win', '별 다섯 개를 모았어!']]);
  }
  at('next').onclick = () => {
    if (phase !== 'between') return;
    if (completed === 5) finish();
    else { round++; render(); }
  };
  at('again').onclick = start;
  result.addEventListener('cancel', e => e.preventDefault());
  at('listen').onclick = () => speak(true);
  Park.soundButton(at('sound'), speak);
  at('sound').addEventListener('click', () => {
    if (phase === 'playing' || phase === 'defending') activity.refreshPrompt?.(deck[round], at('board'));
  });
  at('settings').onclick = () => {
    Park.hush();
    Park.openAudioSettings(at('voiceSelect'));
    at('voiceSelect').value = Park.voiceChoice();
    at('motionSelect').value = Park.read('battle.motion') === 'gentle' ? 'gentle' : 'strong';
    activity.openSettings?.(settings);
    settings.showModal();
  };
  at('voicePreview').onclick = () => Park.narrate([activeVoice || ['count', '별이 몇 개인지 세어 봐.']], { voice: at('voiceSelect').value, preview: true });
  at('settingsClose').onclick = () => settings.close();
  settings.addEventListener('close', () => { Park.hush(); at('settings').focus(); });
  at('apply').onclick = () => {
    Park.saveAudioSettings();
    Park.write('voice', at('voiceSelect').value);
    Park.write('battle.motion', at('motionSelect').value);
    activity.applySettings?.(settings);
    start();
  };
  window.addEventListener('pagehide', () => { activity.dispose?.(); clearEffects(); Park.hush(); });
  window.addEventListener('park:leave', () => { activity.dispose?.(); clearEffects(); });
  window.addEventListener('pageshow', event => { if (event.persisted) start(); });
  start();
})();
