'use strict';
const activity = {
  deck: () => Park.shuffled([
    ['umbrella', '우산', '비를 안 맞으려면 무엇이 필요할까?'],
    ['torch', '손전등', '어두운 곳을 비추려면 무엇이 필요할까?'],
    ['scissors', '가위', '종이를 자르려면 무엇이 필요할까?'],
    ['watering', '물뿌리개', '목마른 꽃에 물을 주려면?'],
    ['soap', '비누', '더러운 손을 씻으려면 무엇이 필요할까?'],
  ].map(([id, label, prompt]) => ({ id, label, prompt, answer: id, voice: 'tool-' + id }))),
  show(q, { board, choices, picture, win }) {
    const scene = picture(BattleArt.scene(q.id + '-before'), q.prompt, 'scene-card');
    board.append(scene);
    choices([{ key: q.id, label: q.label, art: BattleArt.icon(q.id) },
      { key: 'comb', label: '빗', art: BattleArt.icon('comb') },
      { key: 'spoon', label: '숟가락', art: BattleArt.icon('spoon') }], q.answer, () => {
      scene.innerHTML = BattleArt.scene(q.id + '-after');
      scene.setAttribute('aria-label', q.label + '로 해결했어!');
      win();
    });
  },
};
