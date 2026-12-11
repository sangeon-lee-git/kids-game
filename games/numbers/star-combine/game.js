'use strict';
const activity = {
  deck: () => Park.shuffled([[1, 1], [1, 2], [2, 2], [2, 3], [3, 1]].map(([a, b]) => ({
    id: '' + a + b, a, b, answer: a + b, label: a + ' + ' + b + ' = ' + (a + b),
    prompt: '별 ' + a + '개와 ' + b + '개를 합치면?', voice: 'combine-' + a + b,
  }))),
  show(q, { board, el, choices, isPlaying, win }) {
    const groups = el('div', 'combine-board');
    let counted = 0;
    for (const [i, n] of [q.a, q.b].entries()) {
      if (i) groups.append(el('span', 'combine-plus', '+'));
      const group = el('div', 'star-group');
      group.style.setProperty('--stars', n);
      group.setAttribute('aria-label', (i + 1) + '번째 무리, 별 ' + n + '개');
      for (let j = 0; j < n; j++) {
        const tile = el('span', 'count-star');
        const button = el('button');
        button.type = 'button';
        button.innerHTML = BattleArt.icon('star');
        button.setAttribute('aria-label', (i + 1) + '번째 무리의 ' + (j + 1) + '번째 별 세기');
        let wasCounted = false;
        button.onclick = () => {
          if (wasCounted || !isPlaying()) return;
          wasCounted = true;
          counted++;
          tile.classList.add('counted');
          button.append(el('small', '', counted));
          button.setAttribute('aria-label', '센 별 ' + counted);
          Park.tone([392 + counted * 70]);
        };
        tile.append(button);
        group.append(tile);
      }
      groups.append(group);
    }
    board.append(groups);
    const other = Park.shuffled([1, 2, 3, 4, 5].filter(n => n !== q.answer)).slice(0, 2);
    choices([q.answer, ...other].map(n => ({ key: n, label: String(n) })), q.answer, () => {
      const combined = el('div', 'star-group');
      combined.style.setProperty('--stars', q.answer);
      combined.setAttribute('aria-label', '합친 별 ' + q.answer + '개');
      combined.append(...groups.querySelectorAll('.count-star'));
      groups.classList.add('combined');
      groups.replaceChildren(combined, el('span', 'letter-goal', '= ' + q.answer));
      win();
    });
  },
};
