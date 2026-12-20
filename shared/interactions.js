'use strict';
const Interaction = (() => {
  const numberLine = n => ['count-'+n, SoheeLines['park/count-'+n], 'park'];
  // Counted objects belong to a single round. A completed or repeated touch never increments.
  function countGroup(values, {el, isPlaying}, {label, draw, sequential = false, voiceNumber, onComplete}) {
    const group = el('div', 'interaction-count');
    group.setAttribute('aria-label', label);
    const items = el('div', 'interaction-count-items');
    let count = 0;
    const status = el('p', 'interaction-status', '0 / ' + values.length);
    const buttons = values.map((value, index) => {
      const button = el('button', 'interaction-count-item');
      button.type = 'button'; button.dataset.countIndex = index;
      button.setAttribute('aria-label', label + ' ' + (index+1));
      draw(button, value, false);
      button.onclick = () => {
        if (!isPlaying() || button.dataset.counted) return;
        if (sequential && index !== count) {status.textContent='앞 칸부터 차례로 세어 봐!';buttons[count].classList.add('hint');return;}
        button.classList.remove('hint');
        button.dataset.counted = 'true'; button.classList.add('counted');
        draw(button, value, true, count+1); count++;
        status.textContent = count + ' / ' + values.length;
        Park.tone([392 * Math.pow(1.122, count)]);
        if (voiceNumber) {const n=voiceNumber(value,count);if(n!==undefined)Park.narrate([numberLine(n)]);}
        if (count === values.length) onComplete();
      };
      return button;
    });
    items.append(...buttons); group.append(items,status);
    return group;
  }

  // A board survives the next-question button until every pair in its group is matched.
  function memory(base, kind) {
    let groups = [], matched = new Set(), selected = [], timer, preview = false, locked = false, redraw;
    const prompt = '카드 두 장을 뒤집어서 짝꿍을 찾아 줘.';
    const say = q => q.voiceGroup === 'english' && Park.narrate([[q.voice,q.word,'english']]);
    const dispose = () => {clearTimeout(timer); selected=[]; locked=false; preview=false; redraw=undefined;};
    function begin(deck) {
      dispose(); matched=new Set();
      groups=[deck.slice(0,2),deck.slice(2,5)].map(group=>Park.shuffled(group.flatMap(q=>[{q,side:0},{q,side:1}])));
    }
    function paintCard(button, card, opened) {
      button.replaceChildren();
      if (!opened) {button.textContent='?';return;}
      const q=card.q;
      if (kind==='shadow') {button.innerHTML=BattleArt.icon(q.id,card.side===1);return;}
      if (kind==='letters') {button.textContent=q.word;return;}
      if (card.side===0) {
        button.textContent=Park.rememberedSound() && !preview && !matched.has(q.id) ? '🔊' : q.word+' · '+q.meaning;
      } else button.textContent=q.icon;
    }
    const activity={...base, begin, dispose, promptLines:()=>[['memory-match',prompt,'battle']],
      refreshPrompt:()=>redraw?.(), reveal:()=>{}, revealHint:()=>{},
      show(q, ctx) {
      const {board, el, round, complete, feedback, isPlaying}=ctx;
        // Content validation calls show outside the actual game to check data. Build a small preview there.
      const cards=groups[round<2?0:1] || [{q,side:0},{q,side:1}];
        const grid=el('div','interaction-memory');grid.style.setProperty('--memory-columns',cards.length===4?'2':'3');
        const header=el('p','interaction-status',round<2?'첫 번째 카드판 · 2쌍':'두 번째 카드판 · 3쌍');
        const previewButton=el('button','small interaction-preview','👀 모두 보기');previewButton.type='button';
        const resetButton=el('button','small interaction-preview','다시 고르기');resetButton.id='memoryReset';resetButton.type='button';resetButton.onclick=()=>{if(!isPlaying())return;clearTimeout(timer);selected=[];locked=false;preview=false;redraw();};
        const buttons=cards.map((card,index)=>{
          const b=el('button','interaction-card');b.type='button';b.dataset.pair=card.q.id;b.dataset.side=card.side;b.dataset.cardIndex=index;
          b.onclick=()=>{
            if (!isPlaying() || locked || matched.has(card.q.id)) return;
            if (selected.includes(index)) {if(kind!=='shadow')say(card.q);return;}
            selected.push(index); if(kind==='letters'||(kind==='animals'&&card.side===0))say(card.q);
            redraw();
            if(selected.length<2)return;
            const a=cards[selected[0]], other=cards[selected[1]];
            if(a.q.id===other.q.id&&a.side!==other.side){
              matched.add(a.q.id); selected=[];redraw(); complete(a.q);
            } else {
              locked=true;feedback.textContent='괜찮아! 기억하고 다시 찾아 봐.';
              timer=setTimeout(()=>{selected=[];locked=false;redraw?.();},700);
            }
          };
          return b;
        });
        redraw=()=>{
          for(let i=0;i<cards.length;i++){
            const card=cards[i],b=buttons[i],done=matched.has(card.q.id),opened=done||preview||selected.includes(i);
            b.classList.toggle('open',opened);b.classList.toggle('matched',done);
            b.disabled=done||locked;
            const name=kind==='animals'&&card.side===0&&Park.rememberedSound()&&!preview&&!done?'영어 음성':card.q.label;
            b.setAttribute('aria-label',opened?name+(done?' 짝 찾음':' 카드'):(i+1)+'번째 카드');
            paintCard(b,card,opened);
          }
          previewButton.disabled=locked;
        };
        previewButton.onclick=()=>{if(locked||!isPlaying())return;selected=[];preview=true;locked=true;redraw();timer=setTimeout(()=>{preview=false;locked=false;redraw?.();},2800);};
        grid.append(...buttons);const controls=el('div','interaction-arrows');controls.append(previewButton,resetButton);board.append(header,grid,controls);redraw();
      },
    };
    if (base.addSettings) {
      activity.addSettings=dialog=>{base.addSettings(dialog);dialog.querySelector('#englishChoiceCount').closest('label').style.display='none';};
    }
    // A memory board has no fixed target to reveal in advance.
    const source=base.deck;
    activity.deck=()=>source().map(q=>({...q,prompt,voice:q.voice||'memory-match',answer:q.id}));
    return activity;
  }

  // A grid is an actual set of neighboring cells. A move changes position only if accepted.
  function grid(ctx, {cells,columns,start,accept,onMove,description,onFinish,onWrong,showTrail=false,preventRevisit=false,keyboard=false,wrongMessage='다음에 갈 곳을 살펴봐!'}) {
    const {board,el,isPlaying,feedback,hero}=ctx;
    const map=el('div','interaction-grid');map.style.setProperty('--grid-columns',columns);
    let position=start, mistakes=0, finished=false;
    const visited = new Set([start]);
    const buttons=cells.map((cell,index)=>{
      const b=el('button','interaction-cell');b.type='button';b.dataset.cell=index;
      b.onclick=()=>move(index);return b;
    });
    const directions=[[-columns,'↑','위','ArrowUp'],[-1,'←','왼쪽','ArrowLeft'],[1,'→','오른쪽','ArrowRight'],[columns,'↓','아래','ArrowDown']];
    const arrows=el('div','interaction-arrows');
    const arrowButtons=directions.map(([delta,label,name,key])=>{const b=el('button','small',label);b.type='button';b.onclick=()=>move(position+delta);if(keyboard){b.setAttribute('aria-label',name+'으로 이동');b.dataset.direction=key;}return b;});
    const adjacent=index=>index>=0&&index<cells.length&&Math.abs(index%columns-position%columns)+Math.abs(Math.floor(index/columns)-Math.floor(position/columns))===1;
    const canMove=index=>adjacent(index)&&!cells[index].blocked&&(!preventRevisit||!visited.has(index));
    function draw(){
      buttons.forEach((b,i)=>{b.textContent=cells[i].text||'·';if(cells[i].art)b.innerHTML=cells[i].art;b.setAttribute('aria-label',cells[i].label||'길 '+(i+1));b.classList.toggle('current',i===position);b.classList.toggle('blocked',!!cells[i].blocked);b.classList.toggle('goal',!!cells[i].goal);b.classList.remove('hint');b.disabled=finished||!canMove(i);
        if(i===position){const img=el('img','interaction-player');img.src=hero.image;img.alt=hero.name;b.append(img);}
        if(showTrail){b.classList.toggle('visited',visited.has(i));b.setAttribute('aria-current',i===position?'true':'false');b.setAttribute('aria-label',(cells[i].label||'길 '+(i+1))+(i===position?' · 현재 위치':visited.has(i)?' · 지나온 길':''));}
      });
      arrowButtons.forEach((b,i)=>{b.classList.remove('hint');b.disabled=finished||!canMove(position+directions[i][0]);});
      map.dataset.position=position;
    }
    function move(index){
      if(finished||!isPlaying()||!canMove(index))return;
      const result=accept(index,position);
      if(!result){mistakes++;feedback.textContent=wrongMessage;onWrong?.(mistakes);if(mistakes>=2){buttons.forEach((b,i)=>{if(canMove(i)&&description(i,position))b.classList.add('hint');});if(showTrail)arrowButtons.forEach((b,i)=>{const target=position+directions[i][0];if(!b.disabled&&description(target,position))b.classList.add('hint');});}return;}
      position=index;visited.add(index);mistakes=0;const done=onMove(index);finished=done===true;draw();if(finished)onFinish();
    }
    map.append(...buttons);arrows.append(...arrowButtons);board.append(map,arrows);draw();
    const keydown = event => {
      const direction = directions.find(([, , , key]) => key === event.key);
      if (!direction || !map.isConnected || !isPlaying() || event.target.closest?.('input,select,textarea,dialog')) return;
      event.preventDefault();
      if (!event.repeat) move(position+direction[0]);
    };
    if (keyboard) document.addEventListener('keydown',keydown);
    return {get position(){return position;},dispose(){if(keyboard)document.removeEventListener('keydown',keydown);}};
  }
  return {countGroup,memory,grid,numberLine};
})();
