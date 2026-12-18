'use strict';
function combat(kind) {
  uiTone(kind === 'guard' ? 'pair' : 'win');
}
function prompt() {
  const q = deck[Math.min(index, deck.length - 1)];
  return mode === 'match'
    ? q.s + '. 같은 글자를 찾아 줘.'
    : q.word + '. ' + q.s + '. 첫 글자를 찾아 줘.';
}
function resetEffects() {
  clearTimeout(nextTimer);
  effectTimers.forEach(clearTimeout);
  effectTimers = [];
  for (const [id, classes] of Object.entries({
    hero: ['attack', 'kick', 'beam', 'guarding'],
    rival: ['hit', 'countering'],
    energy: ['fire'],
    arena: ['beam', 'finisher', 'shaking'],
    impact: ['burst'],
    slash: ['active'],
    shield: ['active'],
    counterShot: ['active'],
    combatLabel: ['active'],
    combo: ['pulse'],
  }))
    $(id).classList.remove(...classes);
}
function render() {
  $('battleLesson').classList.remove('waiting-next');
  mistakes = 0;
  const q = deck[index];
  $('step').textContent =
    mode === 'match'
      ? '첫걸음 · 같은 글자 찾기'
      : '한 걸음 더 · 그림 첫 글자 찾기';
  $('roundLabel').textContent = '숲속 탐험 · ' + round + ' / 3';
  $('target').textContent = mode === 'match' ? q.s : q.emoji;
  $('target').setAttribute('aria-label', mode === 'match' ? q.s : q.word);
  $('question').textContent =
    mode === 'match' ? '같은 글자를 찾아줘!' : q.word + '의 첫 글자는?';
  $('feedback').textContent = '글자를 맞혀서 숲에 불빛을 밝혀요.';
  $('bubble').textContent = '글자 마법, 준비됐나요?';
  updateMeter();
  $('dots').replaceChildren();
  for (let n = 0; n < 5; n++) {
    const d = document.createElement('span');
    d.className =
      'dot' + (n < index ? ' done' : '') + (n === index ? ' current' : '');
    $('dots').append(d);
  }
  $('dots').setAttribute('aria-label', `5문제 중 ${index + 1}번째`);
  const options = shuffle([
    q,
    ...shuffle(bank.filter((x) => x.s !== q.s)).slice(0, optionCount - 1),
  ]);
  $('choices').style.gridTemplateColumns = `repeat(${optionCount},1fr)`;
  $('choices').replaceChildren();
  options.forEach((item) => {
    const b = document.createElement('button');
    b.className = 'choice';
    b.textContent = item.s;
    b.setAttribute('aria-label', item.s + ' 선택');
    b.onclick = () => choose(item.s, b);
    $('choices').append(b);
  });
  const old = $('next');
  if (old) old.remove();
}
function updateMeter() {
  const left = 5 - index;
  $('rivalFill').style.width = left * 20 + '%';
  $('rivalMeter').setAttribute('aria-valuenow', left * 20);
  $('energyNote').textContent = '구름 에너지 ' + left + ' / 5';
}
function choose(letter, button) {
  if (phase !== 'playing') return;
  const q = deck[index];
  if (letter !== q.s) {
    mistakes++;
    combat('guard');
    button.classList.remove('wrong');
    void button.offsetWidth;
    button.classList.add('wrong');
    $('feedback').textContent =
      mistakes >= 2
        ? '초록 테두리 글자를 함께 눌러 볼까요?'
        : '괜찮아! 다시 듣고 골라 보자.';
    say(prompt());
    if (mistakes >= 2)
      [...$('choices').children]
        .find((b) => b.textContent === q.s)
        .classList.add('hint');
    return;
  }
  phase = 'animating';
  button.classList.add('correct');
  [...$('choices').children].forEach((b) => (b.disabled = true));
  combat('strike', index);
  index++;
  hangulStory.update(index);
  $('feedback').textContent = hangulStory.theme.lines[index];
  storySpeech(index);
  updateMeter();
  $('dots').children[index - 1].classList.add('done');
  nextTimer = setTimeout(() => {
    resetEffects();
    phase = 'between';
    const b = document.createElement('button');
    b.id = 'next';
    b.className = 'primary';
    b.style.cssText =
      'display:block;max-width:360px;margin:17px auto 0;font-size:17px;padding:14px';
    b.textContent = index === 5 ? hangulStory.theme.resultButton : '다음 문제 →';
    b.onclick = () => {
      if (phase !== 'between') return;
      if (index === 5) finish();
      else {
        phase = 'playing';
        render();
        $('listen').focus();
        say(prompt());
      }
    };
    $('feedback').after(b);
    $('battleLesson').classList.add('waiting-next');
    if ($('parent').hidden) b.focus();
  }, 0);
}
function finish() {
  phase = 'result';
  $('resultBadge').textContent = round + '번째 숲속 탐험 완료';
  $('resultTitle').textContent =
    round >= 3 ? '이제 잠깐 쉬어 가요!' : '멋진 한글 히어로!';
  $('resultText').textContent =
    round >= 3
      ? '세 판이나 연습했어요! 몸을 쭉 펴고, 오늘 만난 글자를 함께 읽어 보세요.'
      : '숲속 친구들이 모두 나왔어요. 오늘 만난 글자를 함께 읽어 보세요!';
  $('learned').textContent = deck.map((x) => x.s).join(' ');
  $('again').hidden = round >= 3;
  storyResult();
  if (round >= 3) $('resultTitle').textContent = '이제 잠깐 쉬어 가요!';
  openModal('result');
  if (sound) {
    const lines = [hangulStory.voice(5)];
    const rest = '참 잘했어! 이제 잠깐 쉬자.';
    if (round >= 3) lines.push([clips[rest].slice(0, -4), rest, 'hangul']);
    Park.narrate(lines);
  }
}
const arenaPointer = (e) => {
  if (hangulStory) return;
  if (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    $('arena').classList.contains('gentle')
  )
    return;
  const box = $('arena').getBoundingClientRect();
  const x = ((e.clientX - box.left) / box.width - 0.5) * 10,
    y = ((e.clientY - box.top) / box.height - 0.5) * 7;
  $('arena').style.setProperty('--view-x', x + 'px');
  $('arena').style.setProperty('--view-y', y + 'px');
};
$('arena').addEventListener('pointermove', arenaPointer);
$('arena').addEventListener('pointerleave', () => {
  $('arena').style.setProperty('--view-x', '0px');
  $('arena').style.setProperty('--view-y', '0px');
});
function begin() {
  resetEffects();
  stopVoice();
  resetStory();
  deck = shuffle(bank).slice(0, 5);
  index = 0;
  phase = 'playing';
  $('again').textContent = '다음 모험으로!';
  $('combo').textContent = '★ 0 HIT';
  render();
  $('listen').focus();
  if (sound) Park.narrate([hangulStory.voice(0), [clips[prompt()].slice(0, -4), prompt(), 'hangul']]);
}
$('listen').onclick = () => {
  if (deck.length) say(prompt());
};
startHangul();
