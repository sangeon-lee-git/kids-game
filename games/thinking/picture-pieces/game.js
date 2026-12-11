'use strict';
const activity = {
  deck: () => Park.shuffled([
    ['rainbow', '무지개', 3], ['butterfly', '나비', 0], ['flower', '꽃', 2],
    ['car', '자동차', 1], ['house', '집', 3],
  ].map(([id, label, missing]) => ({ id, label, missing, answer: String(missing),
    prompt: label + '의 빠진 조각을 찾아 줘!', voice: 'puzzle' }))),
  show(q, { board, el, choices, win }) {
    const grid = el('div', 'puzzle-grid');
    grid.setAttribute('role', 'img');
    grid.setAttribute('aria-label', q.label + ' 그림, ' + ['왼쪽 위', '오른쪽 위', '왼쪽 아래', '오른쪽 아래'][q.missing] + ' 조각이 비어 있어요');
    let missing;
    for (let i = 0; i < 4; i++) {
      const cell = el('div', 'puzzle-cell');
      if (i === q.missing) { cell.classList.add('empty'); cell.textContent = '?'; missing = cell; }
      else cell.innerHTML = BattleArt.puzzle(q.id, i);
      grid.append(cell);
    }
    board.append(grid);
    const others = Park.shuffled([0, 1, 2, 3].filter(n => n !== q.missing)).slice(0, 2);
    const pieces = Park.shuffled([q.missing, ...others]);
    choices(pieces.map((crop, i) => ({ key: String(crop), label: '조각 ' + (i + 1), art: BattleArt.puzzle(q.id, crop) })), q.answer, () => {
      missing.classList.remove('empty');
      missing.innerHTML = BattleArt.puzzle(q.id, q.missing);
      grid.setAttribute('aria-label', '완성한 ' + q.label + ' 그림');
      win();
    });
  },
};
