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

const activity = {
  deck: () => Park.shuffled([['🌷','🌻'],['🍓','🍀'],['🍄','🌼'],['🌷','🦋'],['🦋','🍀']].map(([a,b],i) => {
    const repeat = i < 3 ? [a,b] : [a,a,b];
    return { id:String(i), a,b,repeat,answer:'goal',label:Array.from({length:5},(_,n)=>repeat[n%repeat.length]).join(' '),prompt:'꽃의 반복 규칙을 따라 한 칸씩 걸어가 보자.',voice:'flower-walk' };
  })),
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
    const mirror = Number(q.id)%2===1;
    const transform = i => mirror ? Math.floor(i/4)*4+3-i%4 : i;
    const path = [0,1,2,3,7].map(transform);
    const sequence = path.map((_,i)=>q.repeat[i%q.repeat.length]);
    const cells = Array.from({length:12},(_,i)=>({text:'🌿',art:flowerImage('🌿'),label:'잎사귀 · 지나갈 수 없는 길 '+(i+1),blocked:true}));
    path.forEach((index,i)=>{cells[index]={text:sequence[i],art:flowerImage(sequence[i]),label:patternFlowers[sequence[i]][1]};});
    const goal = cells[path.at(-1)];
    goal.goal = true;
    goal.label += ' · 목적지';
    goal.art += patternImage('flag','','pattern-flag');
    const branch = sequence[2]===q.a ? q.b : q.a;
    cells[transform(5)] = {text:branch,art:flowerImage(branch),label:patternFlowers[branch][1]};

    let step = 0;
    const rule = el('div','pattern-rule');
    const rulePictures = el('div','pattern-rule-pictures');
    const ruleStatus = el('p','pattern-rule-status');
    ruleStatus.setAttribute('aria-live','polite');
    rule.append(rulePictures,ruleStatus);
    board.append(rule);
    function drawRule() {
      const count = q.repeat.length+step+1;
      const examples = Array.from({length:count},(_,i)=>q.repeat[i%q.repeat.length]).slice(-4);
      rulePictures.replaceChildren();
      examples.forEach((symbol,i)=>{
        if(i>0)rulePictures.append(el('span','pattern-separator','→'));
        const tile = el('span','pattern-example');
        tile.innerHTML = flowerImage(symbol,patternFlowers[symbol][1]);
        if(i===examples.length-1)tile.classList.add('pattern-example-current');
        rulePictures.append(tile);
      });
      if(step<path.length-1) {
        rulePictures.append(el('span','pattern-separator','→'),el('span','pattern-example pattern-unknown','?'));
        ruleStatus.textContent = '반복 규칙을 따라 다음 꽃을 찾아요!';
      } else ruleStatus.textContent = '꽃길을 모두 이었어요!';
      rulePictures.setAttribute('aria-label',patternNames(examples)+(step<path.length-1?' → 다음 꽃을 찾아요':' · 꽃길 완성'));
    }
    drawRule();
    board.dataset.route = path.join(',');
    activePatternGrid = Interaction.grid(ctx, {
      cells,columns:4,start:path[0],showTrail:true,keyboard:true,
      accept:index=>index===path[step+1],description:index=>index===path[step+1],
      wrongMessage:'다음에 갈 꽃을 살펴봐!',
      onWrong(){Park.narrate([['retry','천천히 다시 해 보자.']]);},
      onMove(){step++;drawRule();feedback.textContent='꽃길을 이어 가요!';return step===path.length-1;},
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
