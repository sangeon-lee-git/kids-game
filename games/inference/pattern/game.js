'use strict';

const patternFlowers = {
  '🌷': ['tulip', '튤립'], '🌻': ['sunflower', '해바라기'],
  '🍓': ['strawberry', '딸기'], '🍀': ['clover', '클로버'],
  '🍄': ['mushroom', '버섯'], '🌼': ['flower', '보라색 꽃'],
  '🦋': ['butterfly', '나비'], '🌿': ['leaves', '잎사귀'],
};
const patternAsset = name => 'assets/' + name + '.png';
const patternImage = (name, label = '', className = '') => `<img class="${className}" src="${patternAsset(name)}" alt="${label}" draggable="false">`;
const flowerImage = (symbol, label = '') => patternImage(patternFlowers[symbol][0], label);
const patternNames = symbols => symbols.map(symbol => patternFlowers[symbol][1]).join(' → ');
let activePatternGrid;

// Each board is a 4×3 row-major map. Letters represent flower kinds; '-' is a leaf obstacle.
// The reference paths validate the puzzles and identify their destinations. During play the
// next flower in the repeating sequence, not the reference path index, decides a move.
const patternBoards = {
  AB: [
    { tiles:'BAAAA--ABABA', path:[1,0,4,8,9] },
    { tiles:'ABABBB-ABAB-', path:[7,3,2,1,0] },
    { tiles:'ABAAB-ABABAB', path:[2,1,0,4,8] },
  ],
  AAB: [
    { tiles:'BBABAAB-BAAB', path:[10,9,8,4,5] },
    { tiles:'BAB-AAAAABBA', path:[1,5,9,8,4] },
    { tiles:'-ABBAAABABBB', path:[6,5,9,8,4] },
  ],
  ABB: [
    { tiles:'A-ABABAABBAB', path:[6,5,9,10,11] },
    { tiles:'ABA-AAABBBBB', path:[4,8,9,5,1] },
    { tiles:'BAAAAAAB-BBB', path:[5,9,10,6,7] },
  ],
  ABC: [
    { tiles:'ACA-ACBBBCAC', path:[10,6,5,4,8,9] },
    { tiles:'-BCBCAAAAABC', path:[7,3,2,6,10,11] },
    { tiles:'CAAB-BCCBABA', path:[11,10,6,2,3,7] },
  ],
  AABB: [
    { tiles:'AABABBBAAAB-', path:[9,8,4,5,1,0] },
    { tiles:'A-ABAAAABBBA', path:[2,6,10,9,5,4] },
    { tiles:'AAA-BBAABAAB', path:[7,6,5,4,0,1] },
  ],
  ABAC: [
    { tiles:'-AABCAAACBAC', path:[5,9,10,11,7,3,2] },
    { tiles:'BCABAAAA-BAC', path:[10,9,5,1,2,3,7] },
    { tiles:'ACABBACABCB-', path:[2,3,7,6,5,4,0] },
  ],
  ABCB: [
    { tiles:'A-ABACCBBCBA', path:[4,8,9,10,11,7,6] },
    { tiles:'CBCBCACA-BCA', path:[7,3,2,1,5,9,10] },
    { tiles:'CAB-CACABABB', path:[1,2,6,10,9,8,4] },
  ],
};
const patternStages = [['AB'], ['AAB','ABB'], ['ABC'], ['AABB'], ['ABAC','ABCB']];

function patternRouteVariants(rule) {
  return patternBoards[rule].flatMap(({tiles,path})=>[0,1,2,3].map(orientation=>{
    const transform = i => (orientation & 2 ? 2-Math.floor(i/4) : Math.floor(i/4))*4 + (orientation & 1 ? 3-i%4 : i%4);
    const reflected = Array(12);
    [...tiles].forEach((tile,i)=>{reflected[transform(i)] = tile;});
    return { tiles:reflected.join(''), path:path.map(transform) };
  }));
}
const patternRouteSignature = path => path.slice(1).map((index,i)=>index-path[i]).join(',');

function patternQuestion(rule, route, stage) {
  const flowers = Park.shuffled(Object.keys(patternFlowers).filter(symbol=>symbol!=='🌿'));
  const palette = { A:flowers[0], B:flowers[1], C:flowers[2] };
  const repeat = [...rule].map(letter=>palette[letter]);
  return { id:String(stage), rule, palette, repeat, route, answer:'goal', label:route.path.map((_,i)=>repeat[i%repeat.length]).join(' '), prompt:'꽃의 반복 규칙을 따라 한 칸씩 걸어가 보자.', voice:'flower-walk' };
}

const activity = {
  deck() {
    const used = new Set();
    return patternStages.map((rules,stage)=>{
      const rule = Park.shuffled(rules)[0];
      const route = Park.shuffled(patternRouteVariants(rule)).find(candidate=>!used.has(patternRouteSignature(candidate.path)));
      used.add(patternRouteSignature(route.path));
      return patternQuestion(rule,route,stage);
    });
  },
  heroImage: id => '../../../shared/storybook/' + id + '.png',
  setup({main,story}) {
    const header = main.querySelector('header');
    header.insertBefore(main.querySelector('.intro'), header.querySelector('.header-actions'));
    main.querySelector('.lesson').after(story.root);
    main.querySelector('#settings').setAttribute('aria-label','보호자 설정');
  },
  storyArt(hero) {
    const blooms = ['tulip','sunflower','flower','tulip','sunflower'];
    const flowers = blooms.map((name,i) => `<div class="garden-bloom" style="--plant:${i}">${patternImage('leaves','', 'garden-bud')}<span data-reveal="${i+1}">${patternImage(name)}</span></div>`).join('');
    return `<div class="pattern-garden-scene" aria-hidden="true">${flowers}<div class="garden-visitors" data-reveal="5">${patternImage('butterfly')}${patternImage('butterfly')}<img class="garden-hero" src="${hero.image}" alt=""></div></div>`;
  },
  dispose() {
    activePatternGrid?.dispose();
    activePatternGrid = undefined;
  },
  show(q,ctx) {
    activity.dispose();
    const {board,el,win,feedback} = ctx;
    const { path, tiles } = q.route;
    const cells = [...tiles].map((letter,i)=>{
      const symbol = q.palette[letter];
      if (!symbol) return {text:'🌿',art:flowerImage('🌿'),label:'잎사귀 · 지나갈 수 없는 길 '+(i+1),blocked:true};
      return {text:symbol,art:flowerImage(symbol),label:patternFlowers[symbol][1]};
    });
    const goal = cells[path.at(-1)];
    goal.goal = true;
    goal.label += ' · 목적지';
    goal.art += patternImage('flag','','pattern-flag');

    let step = 0;
    const rule = el('div','pattern-rule');
    const rulePictures = el('div','pattern-rule-pictures');
    if(q.repeat.length===4)rulePictures.classList.add('pattern-rule-long');
    const ruleStatus = el('p','pattern-rule-status');
    ruleStatus.textContent = '같은 꽃 순서가 반복돼요!';
    rule.append(rulePictures,ruleStatus);
    board.append(rule);
    rulePictures.setAttribute('role','img');
    rulePictures.setAttribute('aria-label',patternNames(q.repeat)+' · 반복 · '+patternNames(q.repeat));
    for (let cycle=0; cycle<2; cycle++) {
      if(cycle>0)rulePictures.append(el('span','pattern-separator','|'));
      const group = el('div','pattern-rule-group'+(cycle>0?' pattern-rule-group-repeat':''));
      q.repeat.forEach(symbol=>{
        const tile = el('span','pattern-example');
        tile.innerHTML = flowerImage(symbol,patternFlowers[symbol][1]);
        group.append(tile);
      });
      rulePictures.append(group);
    }
    rulePictures.append(el('span','pattern-repeat-mark','↻'));
    board.dataset.route = path.join(',');
    board.dataset.pattern = q.rule;
    const matchesNext = index => cells[index].text===q.repeat[(step+1)%q.repeat.length];
    activePatternGrid = Interaction.grid(ctx, {
      cells,columns:4,start:path[0],showTrail:true,preventRevisit:true,keyboard:true,
      accept:matchesNext,description:matchesNext,
      wrongMessage:'다음에 갈 꽃을 살펴봐!',
      onWrong(){Park.narrate([['retry','천천히 다시 해 보자.']]);},
      onMove(index){step++;feedback.textContent='꽃길을 이어 가요!';return index===path.at(-1);},
      onFinish:win,
    });
  },
  review(q,el) {
    const item = el('div','learned-item pattern-learned');
    item.setAttribute('aria-label',patternNames(q.repeat));
    item.innerHTML = q.repeat.map(symbol=>flowerImage(symbol,patternFlowers[symbol][1])).join('');
    return item;
  },
};
