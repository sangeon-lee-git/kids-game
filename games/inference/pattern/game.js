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

// Each route has five distinct adjacent cells and one dead-end branch at its second cell.
// Branches touch only that cell, so the wrong flower cannot accidentally become a valid choice later.
const patternRoutes = [
  { path:[0,1,5,9,10], branch:2 },
  { path:[0,4,5,6,2], branch:8 },
  { path:[3,2,6,10,11], branch:1 },
  { path:[9,5,6,2,3], branch:4 },
  { path:[7,6,2,1,0], branch:10 },
  { path:[8,9,5,1,0], branch:10 },
  { path:[2,6,5,9,8], branch:7 },
  { path:[5,1,2,3,7], branch:0 },
];

const activity = {
  deck() {
    const routes = Park.shuffled(patternRoutes);
    const questions = [['🌷','🌻'],['🍓','🍀'],['🍄','🌼'],['🌷','🦋'],['🦋','🍀']].map(([a,b],i) => {
      const repeat = i < 3 ? [a,b] : [a,a,b];
      return { id:String(i), a,b,repeat,route:routes[i],answer:'goal',label:Array.from({length:5},(_,n)=>repeat[n%repeat.length]).join(' '),prompt:'꽃의 반복 규칙을 따라 한 칸씩 걸어가 보자.',voice:'flower-walk' };
    });
    return Park.shuffled(questions);
  },
  heroImage: id => patternAsset(id),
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
    const { path, branch: branchIndex } = q.route;
    const sequence = path.map((_,i)=>q.repeat[i%q.repeat.length]);
    const cells = Array.from({length:12},(_,i)=>({text:'🌿',art:flowerImage('🌿'),label:'잎사귀 · 지나갈 수 없는 길 '+(i+1),blocked:true}));
    path.forEach((index,i)=>{cells[index]={text:sequence[i],art:flowerImage(sequence[i]),label:patternFlowers[sequence[i]][1]};});
    const goal = cells[path.at(-1)];
    goal.goal = true;
    goal.label += ' · 목적지';
    goal.art += patternImage('flag','','pattern-flag');
    const branch = sequence[2]===q.a ? q.b : q.a;
    cells[branchIndex] = {text:branch,art:flowerImage(branch),label:patternFlowers[branch][1]};

    let step = 0;
    const rule = el('div','pattern-rule');
    const rulePictures = el('div','pattern-rule-pictures');
    const ruleStatus = el('p','pattern-rule-status');
    ruleStatus.textContent = '같은 꽃 순서가 반복돼요!';
    rule.append(rulePictures,ruleStatus);
    board.append(rule);
    rulePictures.setAttribute('role','img');
    rulePictures.setAttribute('aria-label',patternNames(q.repeat)+' · 반복 · '+patternNames(q.repeat));
    for (let cycle=0; cycle<2; cycle++) {
      if(cycle>0)rulePictures.append(el('span','pattern-separator','|'));
      const group = el('div','pattern-rule-group');
      q.repeat.forEach(symbol=>{
        const tile = el('span','pattern-example');
        tile.innerHTML = flowerImage(symbol,patternFlowers[symbol][1]);
        group.append(tile);
      });
      rulePictures.append(group);
    }
    board.dataset.route = path.join(',');
    activePatternGrid = Interaction.grid(ctx, {
      cells,columns:4,start:path[0],showTrail:true,preventRevisit:true,keyboard:true,
      accept:index=>index===path[step+1],description:index=>index===path[step+1],
      wrongMessage:'다음에 갈 꽃을 살펴봐!',
      onWrong(){Park.narrate([['retry','천천히 다시 해 보자.']]);},
      onMove(){step++;feedback.textContent='꽃길을 이어 가요!';return step===path.length-1;},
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
