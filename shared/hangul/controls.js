'use strict';
const $ = (id) => document.getElementById(id);
const hero = Park.characters[Park.hero];
const isBattle = document.body.dataset.game === 'battle';
const characterName = () => hero.name;
const shuffle = Park.shuffled;
let hangulStory;
function resetStory(total = 5) {
  hangulStory?.root.remove();
  document.querySelectorAll('.story-finale,.victory-stars').forEach(node => node.remove());
  const game = Park.games.find(game => game.id === document.body.dataset.game);
  hangulStory = StoryRewards.create(game.reward, hero, { total });
  document.body.classList.add('story-mode');
  $(isBattle ? 'battleLesson' : 'memoryPanel').before(hangulStory.root);
}
function storySpeech(value) {
  if (sound) Park.narrate([hangulStory.voice(value)]);
}
function storyResult() {
  hangulStory.root.hidden = true;
  $('resultTitle').after(hangulStory.result());
  $('resultTitle').textContent = hangulStory.theme.end;
}
let mode = 'match',
  optionCount = 3,
  round = 1,
  deck = [],
  index = 0,
  mistakes = 0,
  phase = 'starting';
let sound = Park.rememberedSound();
let audioContext,
  nextTimer,
  effectTimers = [],
  sceneTimers = [],
  lastFocus;
function later(fn, ms) {
  const id = setTimeout(fn, ms);
  effectTimers.push(id);
  return id;
}
function uiDelay(fn, ms) {
  const id = setTimeout(fn, ms);
  sceneTimers.push(id);
  return id;
}
const reducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function uiTone(kind) {
  Park.tone(kind === 'win' ? [523, 659, 784, 1046] : [659, 880]);
}
function stopVoice() {
  Park.hush();
}
function hangulLine(text) {
  const term = /^(.*)\. (?:같은 글자|첫 글자)를 찾아 줘\.$/.exec(text)?.[1];
  // Only the forest game adds new match and initial-syllable prompts.
  const group = text.endsWith('같은 글자를 찾아 줘.') ? 'match-' : 'word-';
  const key = clips[text]?.slice(0,-4) || (isBattle && term ? group+text.charCodeAt(0) : undefined);
  return [key, text, 'hangul', term];
}
function say(text, selectedMode = Park.voiceChoice(), manual = false) {
  if (!sound) return;
  const line = hangulLine(text);
  if (!Object.hasOwn(SoheeLines,'hangul/'+line[0])) return;
  Park.narrate([line], { voice: selectedMode, manual });
}
function lockScene() {
  document.querySelector('main').inert =
    !$('result').hidden || !$('parent').hidden;
}
function openModal(id) {
  lastFocus = document.activeElement;
  if (id === 'result') {
    Park.write('clear.' + document.body.dataset.game, '1');
    $('victoryPortrait').src = hero.image;
    $('victoryPortrait').alt = hero.name;
    uiTone('win');
  }
  $(id).hidden = false;
  lockScene();
  [...$(id).querySelectorAll('button,select,a[href]')]
    .find((b) => !b.hidden && !b.disabled)
    ?.focus();
}
function closeSettings() {
  stopVoice();
  $('parent').hidden = true;
  lockScene();
  if (lastFocus?.isConnected) lastFocus.focus();
}
function cancelTimers() {
  clearTimeout(nextTimer);
  sceneTimers.forEach(clearTimeout);
  sceneTimers = [];
  effectTimers.forEach(clearTimeout);
  effectTimers = [];
  if (!isBattle) clearMemory();
  stopVoice();
}
function launch(action) {
  cancelTimers();
  $('parent').hidden = true;
  $('result').hidden = true;
  lockScene();
  ParkCountdown.show(isBattle ? '숲에 불빛을 밝혀요' : '동물 친구의 짝꿍 찾기', () => {
    action();
    const scene = $(isBattle ? 'arena' : 'memoryGrid');
    const effect = isBattle ? 'arrival' : 'dealing';
    scene.classList.remove(effect);
    void scene.offsetWidth;
    scene.classList.add(effect);
    uiDelay(() => scene.classList.remove(effect), 850);
  });
}
function syncSound() {
  sound = Park.rememberedSound();
  $('sound').textContent = sound ? '♫ 소리 켜짐' : '♪ 소리 꺼짐';
  $('sound').setAttribute('aria-pressed', String(sound));
}
function startHangul() {
  document.querySelector('header .brand').outerHTML = ParkHome.link();
  $('home').outerHTML = ParkHome.link('home');
  const photo = $(isBattle ? 'heroSprite' : 'memoryHero');
  photo.src = hero.image;
  photo.alt = hero.name;
  $('petPortrait').src = hero.petImage;
  $('petPortrait').alt = hero.name + '의 ' + hero.pet + ' 애착인형';
  $('petLabel').title = $('petPortrait').alt;
  if (isBattle) $('heroName').textContent = hero.name;
  if (isBattle) $('arena').classList.toggle('gentle', Park.read('battle.motion') === 'gentle');
  syncSound();
  $('sound').onclick = () => {
    Park.write('sound', sound ? 'off' : 'on');
    syncSound();
    if (sound) say('소리를 켰어요.');
    else stopVoice();
  };
  $('again').onclick = () =>
    launch(() => {
      if (isBattle) round++;
      begin();
    });
  $('settings').onclick = () => {
    stopVoice();
    Park.openAudioSettings($('voiceSelect'));
    $('voiceSelect').value = Park.voiceChoice();
    $('countSelect').value = String(optionCount);
    if (isBattle) {
      $('modeSelect').value = mode;
      $('motionSelect').value = $('arena').classList.contains('gentle')
        ? 'gentle'
        : 'strong';
    }
    openModal('parent');
  };
  $('parentClose').onclick = closeSettings;
  $('voicePreview').onclick = () => {
    const text = '토리와 함께 한글 마법을 시작해 볼까요?';
    Park.narrate([hangulLine(text)], { voice: $('voiceSelect').value, preview: true });
  };
  $('apply').onclick = () => {
    Park.saveAudioSettings();
    syncSound();
    Park.write('voice', $('voiceSelect').value);
    optionCount = Number($('countSelect').value);
    round = 1;
    if (isBattle) {
      mode = $('modeSelect').value;
      Park.write('battle.motion', $('motionSelect').value);
      $('arena').classList.toggle(
        'gentle',
        $('motionSelect').value === 'gentle'
      );
    }
    launch(begin);
  };
  document.addEventListener('keydown', (e) => {
    const dialog = ['result', 'parent'].map($).find((d) => !d.hidden);
    if (!dialog) return;
    if (e.key === 'Escape' && dialog.id === 'parent') {
      closeSettings();
      return;
    }
    if (e.key !== 'Tab') return;
    const buttons = [...dialog.querySelectorAll('button,select,a[href]')].filter(
      (b) => !b.disabled && !b.hidden
    );
    const first = buttons[0],
      last = buttons.at(-1);
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    }
    if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
  window.addEventListener('pagehide', cancelTimers);
  window.addEventListener('park:leave', cancelTimers);
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      syncSound();
      launch(begin);
    }
  });
  launch(begin);
}
