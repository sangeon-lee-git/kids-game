'use strict';
const activity = {
  deck: () => Park.shuffled([[2, 4, 'more'], [3, 1, 'less'], [5, 4, 'more'], [2, 3, 'less'], [1, 5, 'more']].map(([a, b, goal], id) => {
    const [left, right] = Park.shuffled([a, b]);
    return { id: String(id), left, right, goal, answer: (goal === 'more' ? left > right : left < right) ? 'left' : 'right',
      label: Math.min(a, b) + ' < ' + Math.max(a, b), prompt: '별이 더 ' + (goal === 'more' ? '많은' : '적은') + ' 쪽은?', voice: goal };
  })),
  show(q, { board, el, choices }) {
    board.append(el('p', 'compare-rule', q.goal === 'more' ? '더 많아!' : '더 적어!'));
    const stars = n => '<span class="star-group">' + Array.from({ length: n }, () => '<span class="count-star">' + BattleArt.icon('star') + '</span>').join('') + '</span>';
    // Keep the two spatial choices stable; the quantities already swap sides.
    choices([{ key: 'left', label: '별 ' + q.left + '개', art: stars(q.left), hideLabel: true },
      { key: 'right', label: '별 ' + q.right + '개', art: stars(q.right), hideLabel: true }], q.answer, undefined, { shuffle: false });
  },
};
