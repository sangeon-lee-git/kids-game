'use strict';
const activity = {
  deck: () => Park.shuffled([
    ['umbrella', '우산', ['mushroom', 'tree']], ['key', '열쇠', ['spoon', 'fish']],
    ['fish', '물고기', ['tree', 'cup']], ['star', '별', ['flower', 'balloon']],
    ['train', '기차', ['cup', 'umbrella']], ['cup', '컵', ['bag', 'key']],
  ].map(([id, label, others]) => ({ id, label, others, answer: id, prompt: label + '과 같은 그림자는?', voice: 'shadow' }))),
  show(q, { board, choices, picture, win }) {
    const target = picture(BattleArt.icon(q.id), q.label);
    board.append(target);
    const names = { umbrella: '우산', mushroom: '버섯', tree: '나무', key: '열쇠', spoon: '숟가락', fish: '물고기',
      cup: '컵', star: '별', flower: '꽃', balloon: '풍선', train: '기차', bag: '가방' };
    choices([q.id, ...q.others].map(id => ({ key: id, label: names[id] + ' 그림자', art: BattleArt.icon(id, true), hideLabel: true })), q.answer, () => {
      const chosen = [...document.querySelectorAll('#choices button')].find(button => button.dataset.key === q.answer);
      chosen.querySelector('.choice-picture').innerHTML = BattleArt.icon(q.id);
      win();
    });
  },
};
