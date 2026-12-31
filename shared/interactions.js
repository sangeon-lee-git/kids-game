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
    const prompt = kind==='letters' ? '카드 두 장을 뒤집어 알파벳 짝을 찾아 줘.' : '카드 두 장을 뒤집어서 짝꿍을 찾아 줘.';
    let errors = 0, seen, history, unavailable;
    // A preview counts as seeing the cards on this board, never the next one.
    function remember(q) {
      if (!base.memoryKey || seen.has(q.id)) return;
      seen.add(q.id);
      Park.write(base.memoryKey(), JSON.stringify([[...seen], ...history.slice(0,1)]));
    }
    const say = q => q.voiceGroup === 'english' && Park.narrate([[q.voice,q.word,'english']], {
      onUnavailable() { unavailable.add(q.id); redraw?.(); }
    });
    const dispose = () => {clearTimeout(timer); selected=[]; locked=false; preview=false; redraw=undefined;};
    function begin(deck) {
      dispose(); matched=new Set();
      errors=0; seen=new Set(); unavailable=new Set(); history=base.history?.() || [];
      const split = base.splitBoard?.() ?? true;
      const boards = split ? [deck.slice(0,2), deck.slice(2,5)] : [deck];
      groups = boards.map((group,i) => {
        const cards = group.flatMap(q=>[{q,side:0},{q,side:1}]);
        if (!base.memoryKey) return Park.shuffled(cards);
        // On fixed letter ranges the same letters recur. Move both cards
        // away from their previous slots whenever possible.
        const last = (Park.read(base.memoryKey()+'.board'+i) || '').split(',');
        const overlaps = layout => layout.reduce((n,c,j)=>n+Number(c.q.id===last[j]),0);
        let best = Park.shuffled(cards);
        for (let attempt=0;attempt<24 && overlaps(best);attempt++) {
          const next = Park.shuffled(cards);
          if(overlaps(next)<overlaps(best))best=next;
        }
        return best;
      });
    }
    function letterHint(a,b) {
      const lower=base.letterDifficulty()==='challenge';
      if(errors===1)return lower?'큰 글자 하나와 작은 글자 하나를 찾아 봐!':'같은 모양 두 장을 찾아 봐!';
      const letters=[a.q.word,b.q.word].sort().join('');
      const hint={BD:'b는 왼쪽, d는 오른쪽에 긴 줄이 있어!',PQ:'p는 왼쪽, q는 오른쪽 줄이 내려가!',IL:'I와 l의 위아래를 살펴봐!',MN:'가운데에 꺾이는 곳이 몇 개일까?',CG:'G 안쪽의 짧은 줄을 살펴봐!',EF:'E 아래쪽의 줄을 살펴봐!',OQ:'Q 아래쪽의 꼬리를 살펴봐!'};
      if(hint[letters] && (lower || !['BD','PQ','IL'].includes(letters)))return hint[letters];
      if(Park.speechEnabled())Park.narrate([a,b].map(c=>[c.q.voice,c.q.word,'english']));
      return '열린 두 글자를 비교해 봐!';
    }
    function paintCard(button, card, opened) {
      button.replaceChildren();
      if (!opened) {
        button.classList.remove('audio-only');
        if(kind==='letters')button.innerHTML='<svg class="memory-egg-mark" viewBox="0 0 64 72" aria-hidden="true"><path d="M32 5C20 5 10 24 10 43c0 15 9 23 22 23s22-8 22-23C54 24 44 5 32 5Z" fill="#fff0cb" stroke="#9b805a" stroke-width="3"/><circle cx="23" cy="27" r="3" fill="#c9815d"/><circle cx="39" cy="20" r="2.5" fill="#c9815d"/><circle cx="41" cy="43" r="4" fill="#c9815d"/><circle cx="24" cy="50" r="2.5" fill="#c9815d"/></svg>';
        else button.textContent='?';
        return;
      }
      const q=card.q;
      if (kind==='shadow') {button.innerHTML=BattleArt.icon(q.id,card.side===1);return;}
      if (kind==='letters') {button.textContent=base.letterDifficulty?.()==='challenge'&&card.side===1?q.word.toLowerCase():q.word;return;}
      if (card.side===0) {
        const listening = !unavailable?.has(q.id) && errors < 2 && Park.speechEnabled() && !preview && !matched.has(q.id);
        button.classList.toggle('audio-only', listening);
        if (listening) button.textContent = '🔊';
        else {
          const meaning = document.createElement('span');
          meaning.textContent = q.meaning;
          const word = document.createElement('span');
          word.textContent = q.word;
          button.append(word, ' · ', meaning);
        }
      } else button.textContent=q.icon;
    }
    const activity={...base, begin, dispose, promptLines:()=>[['memory-match',prompt,'battle']],
      refreshPrompt:()=>redraw?.(), reveal:()=>{}, revealHint:()=>{},
      show(q, ctx) {
        const {board, el, round, complete, feedback, isPlaying}=ctx;
        const boardIndex=groups.length===1 || round<2?0:1;
        // Validation may call show without beginning a game.
        const cards=groups[boardIndex] || [{q,side:0},{q,side:1}];
        if (base.memoryKey && groups[boardIndex] && (round===0 || (boardIndex===1 && round===2))) {
          Park.write(base.memoryKey()+'.board'+boardIndex, cards.map(c=>c.q.id).join(','));
        }
        const title=document.getElementById('question');
        title?.classList.remove('memory-note');
        const grid=el('div','interaction-memory');grid.style.setProperty('--memory-columns',({4:'2',6:'3',10:'5',12:'4'})[cards.length] || '2');
        if(cards.length>=10)grid.classList.add('large-board',cards.length===12?'six-pairs':'five-pairs');
        const note = text => {
          feedback.textContent=text;
          if (!base.memoryKey) return;
          if(title){title.textContent=text;title.classList.add('memory-note');}
        };
        const header=el('p','interaction-status',groups.length===1 ? cards.length/2+'쌍' : round<2?'첫 카드판 · 2쌍':'다음 카드판 · 3쌍');
        const previewLabel = kind === 'animals' ? '모두 보기' : '👀 모두 보기';
        const previewButton=el('button','small interaction-preview',previewLabel);previewButton.id='memoryPreview';previewButton.type='button';
        const resetButton=el('button','small interaction-preview','선택 지우기');resetButton.id='memoryReset';resetButton.type='button';resetButton.hidden=true;resetButton.onclick=()=>{if(!isPlaying())return;clearTimeout(timer);selected=[];locked=false;preview=false;retryButton.hidden=true;redraw();};
        const retryButton=el('button','small interaction-preview','다시 볼게요');retryButton.id='memoryRetry';retryButton.type='button';retryButton.hidden=true;retryButton.onclick=()=>{if(!isPlaying())return;clearTimeout(timer);selected=[];locked=false;retryButton.hidden=true;feedback.textContent='천천히 다시 찾아 보자!';redraw();};
        const easyPreview=base.previewFirst?.() && (round===0 || round===2);
        preview=easyPreview;locked=easyPreview;previewButton.textContent=easyPreview?'준비됐어요':previewLabel;
        const buttons=cards.map((card,index)=>{
          const b=el('button','interaction-card');b.type='button';b.dataset.pair=card.q.id;b.dataset.side=card.side;b.dataset.cardIndex=index;
          b.onclick=()=>{
            if (!isPlaying() || locked || matched.has(card.q.id)) return;
            if (selected.includes(index)) {if(kind==='letters'||(kind==='animals'&&card.side===0))say(card.q);return;}
            remember(card.q); selected.push(index); if(kind==='letters'||(kind==='animals'&&card.side===0))say(card.q);
            redraw();
            if(selected.length<2)return;
            const a=cards[selected[0]], other=cards[selected[1]];
            if(a.q.id===other.q.id&&a.side!==other.side){
              const pair = selected.map(i => buttons[i]);
              errors=0; matched.add(a.q.id); selected=[];redraw(); complete(a.q, pair);
            } else {
              AnswerEffects.show(false, selected.map(i => buttons[i]));
              locked=true; errors++;
              note(kind==='letters' ? letterHint(a,other) : kind==='animals' ? (errors===1?'소리와 그림을 하나씩 찾아 봐!':'이름과 그림을 비교해 봐!') : '괜찮아! 두 카드를 살펴보고 다시 찾아 봐.');
              redraw();retryButton.hidden=false;
            }
          };
          return b;
        });
        redraw=()=>{
          for(let i=0;i<cards.length;i++){
            const card=cards[i],b=buttons[i],done=matched.has(card.q.id),opened=done||preview||selected.includes(i);
            b.classList.toggle('compare',kind==='letters' && selected.length===2 && errors>=2 && selected.includes(i));
            b.classList.toggle('open',opened);b.classList.toggle('matched',done);
            if (preview) remember(card.q);
            b.classList.toggle('pair-hint',!!base.memoryKey && errors>=3 && !opened && selected.length===1 && cards[selected[0]].q.id===card.q.id);
            b.disabled=done||locked;
            paintCard(b,card,opened);
            let name=card.q.label;
            if (b.classList.contains('audio-only')) name='영어 음성';
            if (kind==='letters') name=(base.letterDifficulty()==='challenge' && card.side===1?'소문자 ':'대문자 ')+card.q.word;
            b.setAttribute('aria-label',opened?name+(done?' 짝 찾음':' 카드'):(i+1)+'번째 카드 · 뒤집기');
          }
          previewButton.disabled=locked&&!preview;
          resetButton.hidden=locked||selected.length===0;
        };
        previewButton.onclick=()=>{
          if(!isPlaying())return;
          if(preview){preview=false;locked=false;previewButton.textContent=previewLabel;feedback.textContent='두 카드를 차례로 열어 짝을 찾아 봐!';redraw();return;}
          if(locked)return;
          selected=[];preview=true;locked=true;previewButton.textContent=easyPreview?'준비됐어요':'확인했어요';redraw();
        };
        feedback.textContent=easyPreview?'카드 위치를 살펴보고 준비됐어요를 눌러 봐!':'두 카드를 차례로 열어 짝을 찾아 봐!';
        grid.append(...buttons);const controls=el('div','interaction-arrows');controls.append(previewButton,resetButton,retryButton);board.append(header,grid,controls);redraw();
      },
    };
    if (base.addSettings) {
      activity.addSettings=dialog=>{base.addSettings(dialog);dialog.querySelector('#englishChoiceCount').closest('label').style.display='none';};
    }
    // A memory board has no fixed target to reveal in advance.
    const source=base.deck;
    activity.deck=()=>source().map(q=>({...q,
      prompt:kind==='letters'&&base.letterDifficulty?.()==='challenge'?'큰 글자와 짝인 작은 글자를 찾아 줘!':kind==='letters'?'같은 대문자 두 장을 찾아 줘!':prompt,
      voice:q.voice||'memory-match',answer:q.id}));
    return activity;
  }

  // A grid is an actual set of neighboring cells. A move changes position only if accepted.
  function grid(ctx, {cells,columns,start,accept,onMove,description,onFinish,onWrong,playerArt,showTrail=false,preventRevisit=false,keyboard=false,wrongMessage='다음에 갈 곳을 살펴봐!'}) {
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
        if(i===position && playerArt) b.insertAdjacentHTML('beforeend',playerArt());
        else if(i===position){const img=el('img','interaction-player');img.src=hero.image;img.alt=hero.name;b.append(img);}
        if(showTrail){b.classList.toggle('visited',visited.has(i));b.setAttribute('aria-current',i===position?'true':'false');b.setAttribute('aria-label',(cells[i].label||'길 '+(i+1))+(i===position?' · 현재 위치':visited.has(i)?' · 지나온 길':''));}
      });
      arrowButtons.forEach((b,i)=>{b.classList.remove('hint');b.disabled=finished||!canMove(position+directions[i][0]);});
      map.dataset.position=position;
    }
    function move(index){
      if(finished||!isPlaying()||!canMove(index))return;
      const result=accept(index,position);
      if(!result){AnswerEffects.show(false);mistakes++;feedback.textContent=wrongMessage;onWrong?.(mistakes);if(mistakes>=2){buttons.forEach((b,i)=>{if(canMove(i)&&description(i,position))b.classList.add('hint');});if(showTrail)arrowButtons.forEach((b,i)=>{const target=position+directions[i][0];if(!b.disabled&&description(target,position))b.classList.add('hint');});}return;}
      position=index;visited.add(index);mistakes=0;const done=onMove(index);finished=done===true;draw();if(finished)onFinish();else if(showTrail)AnswerEffects.show(true);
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

// A new deck is only a proposal. Record questions when the player actually sees them.
function toyLevels(id, descriptions) {
  const levels = ['easy','normal','challenge'];
  const key = id + '.level';
  const level = () => levels.includes(Park.read(key)) ? Park.read(key) : 'normal';
  const historyKey = () => id + '.recent.' + level();
  function recent() {
    try {
      const data = JSON.parse(Park.read(historyKey()));
      if (Array.isArray(data)) return data.filter(row => typeof row?.key === 'string').slice(-10);
    } catch {}
    return [];
  }
  return {
    level, recent, hintAfter: 3,
    addSettings(dialog) {
      const label = document.createElement('label');
      label.textContent = '난이도';
      const select = document.createElement('select');
      select.id = 'toyLevel';
      levels.forEach((value,i) => select.add(new Option(descriptions[i],value)));
      label.append(select);
      dialog.querySelector('p').before(label);
      dialog.querySelector('p').textContent = '틀려도 괜찮아요. 두 번까지 단서를 주고 세 번째에 정답을 표시해요.';
    },
    openSettings(dialog) { dialog.querySelector('#toyLevel').value = level(); },
    applySettings(dialog) { Park.write(key,dialog.querySelector('#toyLevel').value); },
    begin(deck) { this.currentDeck = deck; },
    shown(q) {
      Park.write(historyKey(),JSON.stringify([...recent().slice(-9),{key:q.key, layout:q.layout}]));
    },
  };
}
