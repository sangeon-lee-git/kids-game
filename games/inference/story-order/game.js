'use strict';
const activity = {
  deck: () => Park.shuffled([
    ['balloon', '풍선에 바람 불기', '풍선이 부풀어', '바람을 불면 풍선은 어떻게 될까?', ['shirt-after', 'cup-empty']],
    ['seed', '씨앗에 물 주기', '싹이 나', '씨앗에 물을 주고 기다리면?', ['ice-after', 'balloon-after']],
    ['rain', '비가 내려', '땅이 젖어', '비가 내리면 땅은 어떻게 될까?', ['balloon-after', 'shirt-after']],
    ['ice', '따뜻한 곳의 얼음', '얼음이 녹아', '따뜻한 곳의 얼음은 어떻게 될까?', ['seed-after', 'balloon-after']],
    ['shirt', '햇볕에 젖은 옷 널기', '옷이 말라', '햇볕에 젖은 옷을 널면?', ['ice-after', 'seed-after']],
  ].map(([id, before, label, prompt, others]) => ({ id, before, label, prompt, others, answer: id + '-after', voice: 'story-' + id }))),
  show(q, { board, el, choices, picture, win }) {
    const flow = el('div', 'story-flow');
    const first = picture(BattleArt.scene(q.id + '-before'), q.before, 'scene-card');
    first.append(el('small', '', q.before));
    const last = el('div', 'scene-card');
    last.append(el('div', 'story-target', '?'));
    flow.append(first, el('span', 'story-arrow', '→'), last);
    board.append(flow);
    const names = { 'balloon-after': '풍선이 부풀어', 'seed-after': '싹이 나', 'rain-after': '땅이 젖어', 'ice-after': '얼음이 녹아', 'shirt-after': '옷이 말라', 'cup-empty': '빈 컵' };
    choices([q.answer, ...q.others].map(key => ({ key, label: names[key], art: BattleArt.scene(key) })), q.answer, () => {
      last.innerHTML = BattleArt.scene(q.answer);
      last.append(el('small', '', q.label));
      win();
    });
  },
};
