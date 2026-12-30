'use strict';

function sums(min,max) {
  const pairs = [];
  for (let a=1; a<=max/2; a++) {
    for (let b=Math.max(a,min-a); a+b<=max; b++) pairs.push({a,b,key:a+'-'+b});
  }
  return pairs;
}
function makeSum(pair, missing, max) {
  const [a,b] = Park.shuffled([pair.a,pair.b]);
  const total = a+b;
  const hidden = missing !== 'sum';
  const answer = hidden ? (missing==='left' ? a : b) : total;
  const options = [answer];
  for (let d=1; options.length<3; d++) {
    for (const n of [answer-d,answer+d]) if (n>=1 && n<=max && options.length<3) options.push(n);
  }
  const equation = [missing==='left'?'□':a,missing==='right'?'□':b,hidden?total:'□'];
  return {
    id:['sum',a,b,missing].join('-'), key:pair.key, a,b,total,missing,answer,options,
    label:a+' + '+b+' = '+total,
    prompt:equation[0]+' + '+equation[1]+' = '+equation[2],
    voice:hidden?'combine-hidden':'combine-total',
    voiceText:hidden?'가려진 통에는 별이 몇 개일까?':'두 통의 별을 합치면 몇 개일까?',
  };
}
const activity = {
  ...toyLevels('star-combine',['쉬움 · 5까지','보통 · 10까지','도전 · 20까지 빈칸']),
  roundLabel: (_, round) => (round + 1) + ' / 5',
  deck() {
    const recent = this.recent().map(row=>row.key);
    const choose = (min,max,count) => Park.shuffled(sums(min,max))
      .sort((x,y)=>recent.lastIndexOf(x.key)-recent.lastIndexOf(y.key)).slice(0,count);
    const level = this.level();
    if (level==='challenge') {
      const extra = Park.read('star-combine.lastSide')==='left'?'right':'left';
      const slots = ['sum',...Park.shuffled(['sum','left','right',extra])];
      return choose(11,20,5).map((pair,i)=>({...makeSum(pair,slots[i],20),extra}));
    }
    const easy = level==='easy';
    const pairs = easy ? Park.shuffled(choose(2,5,5)) : [...choose(2,5,1),...choose(6,10,4)];
    return pairs.map(pair=>makeSum(pair,'sum',easy?5:10));
  },
  revealHint(q,board,attempt) {
    board.classList.add('compare');
    if (attempt!==2) return;
    if (q.missing==='sum') {
      board.classList.add('recount');
      return;
    }
    const dots = document.createElement('div');
    dots.className = 'remaining';
    dots.setAttribute('aria-label','전체에서 보이는 별을 빼고 남은 점을 세어 봐.');
    for(let i=0;i<q.total;i++) {
      const dot = document.createElement('i');
      if(i<q.total-q.answer) dot.className = 'crossed';
      dots.append(dot);
    }
    board.querySelector('.covered').replaceChildren(dots);
  },
  show(q, { board, el, choices, isPlaying, win }) {
    const groups = el('div', 'combine-board');
    if(q.extra) Park.write('star-combine.lastSide',q.extra);
    const sum = el('span', 'sum', q.missing==='sum'?'?':q.total);
    const formula = el('span','formula',q.prompt);
    board.append(formula);
    const rocket = el('div','rocket');
    const battery = el('span','charge');
    for (let i=0; i<5; i++) battery.append(el('i'));
    rocket.append(battery);
    const stage = document.querySelector('main .story-reward');
    function charge() {
      const level = Number(stage.dataset.stage);
      rocket.setAttribute('role','img');
      rocket.setAttribute('aria-label','로켓 에너지 ' + level + ' / 5');
      [...battery.children].forEach((part,i) => part.classList.toggle('lit',i<level));
      if (level === 5) rocket.classList.add('launch');
    }
    charge();
    let counted = 0;
    function fill(group,i,n) {
      group.className = 'star-group';
      if (n>3) {
        group.classList.add('packed');
        group.style.setProperty('--cols',n===4?2:5);
        group.style.setProperty('--rows',Math.ceil(n/(n===4?2:5)));
      }
      group.setAttribute('aria-label', (i + 1) + '번째 무리, 별 ' + n + '개');
      for (let j = 0; j < n; j++) {
        const tile = el('span', 'count-star');
        const button = el('button');
        button.type = 'button';
        button.append(el('span','clay-star'));
        button.setAttribute('aria-label', (i + 1) + '번째 무리의 ' + (j + 1) + '번째 별 세기');
        let wasCounted = false;
        button.onclick = () => {
          if (wasCounted || !isPlaying()) return;
          wasCounted = true;
          counted++;
          Park.narrate([Interaction.numberLine(counted)]);
          tile.classList.add('counted');
          button.append(el('small', '', counted));
          button.setAttribute('aria-label', '센 별 ' + counted);
          Park.tone([392 + counted * 70]);
        };
        tile.append(button);
        group.append(tile);
      }
    }
    for (const [i,n] of [q.a,q.b].entries()) {
      const group = el('div','star-group');
      if (q.missing===['left','right'][i]) {
        group.classList.add('covered');
        group.textContent = '?';
        group.setAttribute('aria-label','가려진 통');
      } else fill(group,i,n);
      groups.append(group);
    }
    board.append(groups, sum, rocket);
    choices(q.options.map(n => ({ key: n, label: String(n) })), q.answer, () => {
      board.classList.remove('compare','recount');
      board.querySelector('.remaining')?.remove();
      const covered = groups.querySelector('.covered');
      if (covered) {
        covered.replaceChildren();
        fill(covered,q.missing==='left'?0:1,q.answer);
      }
      formula.textContent = q.label;
      // Fly copies into the sum, leaving both quantities available to count.
      const dock = sum.getBoundingClientRect();
      groups.querySelectorAll('.count-star').forEach((star, index) => {
        const rect = star.getBoundingClientRect();
        const spark = el('span', 'clay-star spark-copy');
        spark.style.setProperty('--dx', (dock.x + dock.width/2 - rect.x - rect.width/2) + 'px');
        spark.style.setProperty('--dy', (dock.y + dock.height/2 - rect.y - rect.height/2) + 'px');
        spark.style.animationDelay = (index * Math.min(65,480/q.total)) + 'ms';
        star.append(spark);
      });
      groups.classList.add('combined');
      sum.textContent = q.total;
      win();
      charge();
    });
  },
};
