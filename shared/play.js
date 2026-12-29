'use strict';

const game = Park.games.find((item) => item.id === document.body.dataset.game);
const hero = Park.characters[Park.hero];
const area = Park.areas[game.area];
const screen = document.querySelector('main');
document.title = game.name + ' · 별빛 놀이공원';
document.documentElement.style.setProperty('--area', area.color);
const el = (tag, className, text) => {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text !== undefined) item.textContent = text;
  return item;
};
const at = (id) => document.getElementById(id);
document.querySelector('header').innerHTML =
  ParkHome.link() + '<button class="sound" id="sound"></button>';
screen.innerHTML =
  '<div class="play-heading"><div><p class="zone"></p><h1 class="play-title"></h1></div><div class="party-token"><img class="player" alt=""><img class="pet" alt=""><span></span></div></div>' +
  '<div class="machine"><div class="machine-top"><button class="listen" id="listen">♫ 다시 듣기</button><div id="progress"></div></div>' +
  '<h2 id="prompt" tabindex="-1"></h2><div class="board" id="board"></div><div class="answers" id="answers"></div>' +
  '<p id="feedback" class="feedback" role="status"></p><button id="next" class="action" hidden></button></div>';
document.querySelector('.zone').textContent = area.name + ' 구역';
document.querySelector('.play-title').textContent = game.name;
document.querySelector('.player').src = hero.image;
document.querySelector('.pet').src = hero.petImage;
document.querySelector('.pet').alt = hero.pet + ' 애착인형';
document.querySelector('.party-token span').textContent = hero.name;
const story = game.reward ? StoryRewards.create(game.reward, hero) : null;
if (story) {
  document.body.classList.add('story-mode');
  document.querySelector('.machine').before(story.root);
}
let deck, round, locked, mistakes, hintKey, audioLines;
function promptVoice() {
  Park.narrate(audioLines);
}
Park.soundButton(at('sound'), promptVoice);
at('listen').onclick = () => Park.narrate(audioLines, { manual: true });
function progress(detail) {
  at('progress').replaceChildren();
  if (story) {
    const stage = round + Number(locked);
    at('progress').textContent = stage + ' / 5';
    at('progress').setAttribute('aria-label', '완료한 단계 ' + stage + '개, 전체 5개');
    story.update(stage, locked ? detail ?? activity.storyDetail?.(deck[round]) : undefined);
    return;
  }
  for (let i = 0; i < deck.length; i++)
    at('progress').append(
      el('span', i < round + Number(locked) ? 'earned' : '', '★')
    );
  at('progress').setAttribute(
    'aria-label',
    '모은 별 ' + (round + Number(locked)) + '개'
  );
}
function wrong() {
  if (locked) return;
  mistakes++;
  AnswerEffects.show(false);
  at('feedback').textContent =
    mistakes >= 2 ? '반짝이는 테두리를 살펴봐!' : '괜찮아, 다시 해 보자!';
  Park.narrate([['retry', '괜찮아. 다시 해 보자.']]);
  if (mistakes >= 2)
    [...at('answers').children]
      .find((b) => b.dataset.key === String(hintKey))
      ?.classList.add('hint');
}
function success(detail) {
  if (locked) return;
  locked = true;
  at('board').classList.add('reward');
  at('answers')
    .querySelectorAll('button')
    .forEach((b) => (b.disabled = true));
  at('board')
    .querySelectorAll('button')
    .forEach((b) => (b.disabled = true));
  progress(detail);
  Park.narrate(story ? [story.voice(round + 1)] : [['right', '맞았어! 별 하나를 모았어.']]);
  at('feedback').textContent = story ? story.theme.lines[round + 1] : '★ 맞았어! 별 하나를 모았어.';
  at('next').textContent =
    round === deck.length - 1 ? (story ? story.theme.resultButton : '별 모아 보기') : '다음 놀이 ▶';
  at('next').hidden = false;
  at('next').focus({ preventScroll: true });
  AnswerEffects.show(true);
}
function choices(options, correctKey, onPick) {
  ActivityValidation.choices(options, correctKey);
  hintKey = correctKey;
  const box = at('answers');
  box.replaceChildren();
  box.style.setProperty('--columns', String(options.length));
  for (const opt of options) {
    const b = el('button', 'answer');
    b.type = 'button';
    b.dataset.key = String(opt.key);
    b.setAttribute('aria-label', opt.label);
    b.append(el('span', 'answer-icon', opt.icon ?? opt.key));
    if (opt.icon !== undefined && opt.label !== opt.icon)
      b.append(el('small', '', opt.label));
    b.onclick = () => {
      if (locked) return;
      if (opt.key !== hintKey) {
        wrong();
        return;
      }
      b.classList.add('hit');
      if (onPick) onPick(opt);
      else success();
    };
    box.append(b);
  }
}
function optionalHint(key) {
  hintKey = key;
  mistakes = 0;
  at('answers')
    .querySelectorAll('.hint,.hit')
    .forEach((b) => b.classList.remove('hint', 'hit'));
}
function numbers(n, max) {
  const universe = Array.from({ length: max }, (_, i) => i + 1);
  return Park.shuffled([
    n,
    ...Park.shuffled(universe.filter((x) => x !== n)).slice(0, 2),
  ]).map((k) => ({ key: k, label: String(k) }));
}
function renderRound() {
  locked = false;
  mistakes = 0;
  at('next').hidden = true;
  at('feedback').textContent = '';
  at('board').replaceChildren();
  at('answers').replaceChildren();
  at('board').className = 'board board-' + game.id;
  const q = deck[round];
  audioLines = [
    [activity.voice, activity.question],
    ...(q.voice ? [q.voice] : []),
  ];
  if (story && round === 0) audioLines.unshift(story.voice(0));
  at('prompt').textContent = activity.question;
  activity.show(q, {
    board: at('board'),
    feedback: at('feedback'),
    el,
    choices,
    success,
    optionalHint,
    numbers,
    hero,
  });
  progress();
  at('prompt').focus({ preventScroll: true });
  promptVoice();
}
function victory() {
  Park.write('clear.' + game.id, '1');
  Park.tone([523, 659, 784, 1046]);
  Park.narrate(story ? [story.voice(5)] : [['win', '해냈어! 별 다섯 개를 모았어.']]);
  const panel = document.querySelector('.machine');
  panel.hidden = true;
  at('next').hidden = true;
  const result = el('section', 'victory');
  result.id = 'victory';
  result.innerHTML =
    '<div class="victory-stars" aria-label="별 다섯 개">★★★★★</div><div class="result-portraits"><img src="' +
    hero.image +
    '" alt=""></div>' +
    '<h2 tabindex="-1">' +
    hero.name +
    ', 해냈어!</h2><p>별 다섯 개를 모았어요.</p><button class="action" id="again">한 번 더 놀기</button> ' + ParkHome.link();
  screen.append(result);
  if (story) {
    story.root.hidden = true;
    result.querySelector('.victory-stars').replaceWith(story.result());
    result.querySelector('h2').textContent = story.theme.end;
    result.querySelector(':scope > p').textContent = hero.name + ', 함께 해냈어!';
    const learned = deck.map(q => activity.reviewLabel?.(q)).filter(Boolean);
    if (learned.length) {
      const list = el('ul', 'story-learned');
      list.setAttribute('aria-label', '오늘 배운 내용');
      learned.forEach(label => list.append(el('li', '', label)));
      result.querySelector('#again').before(list);
    }
  }
  result.querySelector('h2').focus();
  at('again').onclick = () => {
    result.remove();
    panel.hidden = false;
    start();
  };
}
function start() {
  if (story) { story.update(0); story.root.hidden = false; }
  ParkCountdown.show(area.name + ' 구역', () => {
    deck = activity.deck();
    ActivityValidation.deck(deck);
    ActivityValidation.voice(activity.voice);
    deck = deck.slice(0, 5);
    round = 0;
    renderRound();
  });
}
at('next').onclick = () => {
  if (!locked) return;
  if (round >= deck.length) return;
  if (++round === deck.length) victory();
  else renderRound();
};
let leftGame = false;
window.addEventListener('park:leave', () => { leftGame = true; locked = true; });
window.addEventListener('pageshow', (event) => {
  if (event.persisted && (leftGame || ParkCountdown.showing)) {
    leftGame = false;
    document.getElementById('victory')?.remove();
    document.querySelector('.machine').hidden = false;
    start();
  }
});
start();
