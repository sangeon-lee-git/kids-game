'use strict';
const toolPrompts = [
  "비를 안 맞으려면 무엇이 필요할까?",
  "어두운 동굴을 어떻게 밝힐까?",
  "종이를 점선대로 자르려면?",
  "시든 꽃에 물을 주려면?",
  "더러운 손을 거품으로 씻으려면?",
  "젖은 손을 닦으려면?",
  "모종을 심을 구멍을 파려면?",
  "흩어진 낙엽을 쓸어 모으려면?",
  "쓸어 모은 먼지를 담으려면?",
  "바닥에 쏟은 물을 닦으려면?",
  "수돗물을 가득 받아 나르려면?",
  "헝클어진 머리를 빗으려면?",
  "이를 구석구석 닦으려면?",
  "칫솔에 무엇을 짜야 할까?",
  "물을 따라 마시려면?",
  "따뜻한 수프를 떠먹으려면?",
  "수프를 한 그릇 담으려면?",
  "나비를 여러 색으로 칠하려면?",
  "찢어진 상자를 길게 붙이려면?",
  "종이 하트에 무엇을 발라 붙일까?",
  "공책에 글씨를 쓰려면?",
  "틀린 연필 글씨를 지우려면?",
  "물감을 묻혀 그림을 그리려면?",
  "보물 상자의 자물쇠를 열려면?",
  "물웅덩이에서 발이 안 젖으려면?",
  "작은 무당벌레를 크게 보려면?",
  "잠들기 전에 이야기를 읽으려면?",
  "종이 별을 오려 내려면?",
  "화분 속 튤립에 물을 주려면?",
  "바닥의 부스러기를 쓸어 모으려면?",
  "밤길을 환하게 비추려면?",
  "인형의 머리카락을 빗으려면?"
];

const toolNames = [
  '우산','손전등','가위','물뿌리개','비누','수건','모종삽','빗자루',
  '쓰레받기','밀대 걸레','양동이','빗','칫솔','치약','컵','숟가락',
  '그릇','크레용','테이프','풀','연필','지우개','붓','열쇠',
  '정원','도겸','깃발','바위','곰돌이','장화','돋보기','동화책'
];
const taskTools = [...Array.from({length:24},(_,i)=>i),29,30,31,2,3,7,1,11];
const pairs = [[6,3],[7,8],[4,5],[13,12],[21,20],[27,19],[24,0],[16,15],[30,23],[10,9]];
const families = [[0,29,1,30],[3,6,10],[7,8,9,10,5],[4,5,11,12,13],[14,15,16],[2,18,19,20,21,17,22],[23,30,31]];
const levels = {
  easy: {width:3,count:3,rocks:[0]},
  normal: {width:4,count:4,rocks:[1,2]},
  challenge: {width:5,count:5,rocks:[3,4,5]}
};
function difficulty() {
  const value = Park.read('tools.level');
  return Object.hasOwn(levels,value) ? value : 'normal';
}
function neighbors(i,w) {
  return [i-w,i-1,i+1,i+w].filter(j=>j>=0 && j<w*w &&
    Math.abs(i%w-j%w)+Math.abs(Math.floor(i/w)-Math.floor(j/w))===1);
}
// All tools and the flag must be reachable without passing through any other item.
function connected(layout) {
  const {start,goal,spots,blocks,width} = layout;
  const closed = new Set([...blocks,...spots,goal]);
  const open = new Set([start]);
  for (const cell of open) for (const j of neighbors(cell,width)) if (!closed.has(j)) open.add(j);
  return open.size===width*width-closed.size &&
    [...spots,goal].every(i=>neighbors(i,width).some(j=>open.has(j)));
}
function layoutFor(level, attempts=160) {
  if(level==='easy') return {width:3,start:4,goal:6,blocks:[],spots:Park.shuffled([0,2,8])};
  const {width,count,rocks} = levels[level];
  const n = Park.shuffled(rocks)[0];
  const indices = Array.from({length:width*width},(_,i)=>i);
  for(let attempt=0;attempt<attempts;attempt++) {
    const [start,goal,...rest] = Park.shuffled(indices);
    const layout = {width,start,goal,spots:rest.slice(0,count),blocks:rest.slice(count,count+n)};
    if (connected(layout)) return layout;
  }
  // Keep a central corridor even for a degenerate random source.
  return width===4 ? {width,start:5,goal:12,spots:[0,3,11,15],blocks:[1]}
    : {width,start:12,goal:20,spots:[0,2,4,14,24],blocks:[10,11,15]};
}
function optionsFor(tasks,level) {
  const required = tasks.map(i=>taskTools[i]);
  const distractors = Park.shuffled([...new Set(taskTools)]).filter(n=>!required.includes(n));
  const related = distractors.filter(n=>families.some(f=>f.includes(n)&&required.some(t=>f.includes(t))));
  const pool = level==='easy' ? distractors : [...new Set([...related.slice(0,2),...distractors])];
  return Park.shuffled([...required,...pool.slice(0,levels[level].count-required.length)]);
}
function sprite(id, kind='item') {
  const index = id%16;
  return '<span aria-hidden="true" class="patch '+kind+' sheet-'+Math.floor(id/16)+'" style="background-position:'+
    (index%4)*100/3+'% '+Math.floor(index/4)*100/3+'%"></span>';
}
let activeGrid;
const activity = {
  dispose() {activeGrid?.dispose();activeGrid=null;},
  addSettings(dialog) {
    const label=document.createElement('label');
    label.innerHTML='난이도<select id="toolLevel"><option value="easy">쉬움 · 3×3</option><option value="normal">보통 · 4×4</option><option value="challenge">도전 · 5×5 두 가지 도구</option></select>';
    dialog.querySelector('#motionSelect').closest('label').before(label);
  },
  openSettings(dialog) {dialog.querySelector('#toolLevel').value=difficulty();},
  applySettings(dialog) {Park.write('tools.level',dialog.querySelector('#toolLevel').value);},
  roundLabel: (_,round)=>(round+1)+' / 5',
  deck() {
    const level=difficulty();
    const pool=level==='challenge'?pairs:toolPrompts.map((_,i)=>[i]);
    // Avoid repeating the same answer in a five-question round.
    const seen=new Set();
    return Park.shuffled(pool).filter(([first])=>{
      if(seen.has(taskTools[first]))return false;
      seen.add(taskTools[first]);return true;
    }).map(tasks=>({
      id:'task-'+tasks.join('-'),tasks,level,step:0,
      label:tasks.map(i=>toolNames[taskTools[i]]).join(' → '),
      answer:tasks.map(i=>taskTools[i]),prompt:toolPrompts[tasks[0]],voice:'tool-walk'
    }));
  },
  promptLines(q) {
    const index=q.tasks[q.step];
    return [['task-'+index,toolPrompts[index],'tools'],['tool-walk','알맞은 도구를 찾아서 필요한 곳까지 가져가 보자.','battle']];
  },
  show(q,ctx) {
    const {board,el,win,feedback,question}=ctx;
    const {width,start,goal,spots,blocks}=layoutFor(q.level);
    const items=optionsFor(q.tasks,q.level);
    const cells=Array.from({length:width*width},(_,i)=>({text:' ',label:'길 '+(i+1)}));
    blocks.forEach(i=>cells[i]={art:sprite(27),blocked:true,label:'지나갈 수 없는 바위'});
    spots.forEach((i,j)=>cells[i]={art:sprite(items[j]),tool:items[j],label:toolNames[items[j]]});
    cells[goal]={art:sprite(26),label:'도구를 전달할 깃발',goal:true};
    const scene=el('div','scene-card');
    const hint=el('div','instruction');
    board.append(scene,hint);
    const preview=el('div','up-next');
    if(q.tasks.length===2){
      preview.setAttribute('role','img');
      preview.setAttribute('aria-label','두 번째 상황 · '+toolPrompts[q.tasks[1]]);
      preview.innerHTML=sprite(q.tasks[1],'situation');
      board.append(preview);
    }
    board.dataset.goalCell=goal;
    board.dataset.width=width;
    board.dataset.level=q.level;
    let carried=false;
    const target=()=>spots[items.indexOf(q.answer[q.step])];
    function illustrate() {
      const index=q.tasks[q.step];
      scene.innerHTML=sprite(index,'situation');
      scene.setAttribute('aria-label',toolPrompts[index]);
      scene.setAttribute('role','img');
      board.dataset.toolCell=target();
      board.dataset.wrongCells=spots.filter(i=>i!==target() && cells[i].tool!==undefined).join(',');
      board.dataset.step=q.step;
      question(toolPrompts[index],'tool-walk');
      document.getElementById('listen').textContent=toolPrompts[index];
      const prefix=q.tasks.length===2?(q.step+1)+'/2 · ':'';
      hint.textContent=prefix+'필요한 도구를 찾아요';
      feedback.textContent=hint.textContent;
    }
    illustrate();
    activeGrid=Interaction.grid(ctx,{
      cells,columns:width,start,keyboard:true,
      playerArt:()=>sprite(Park.hero==='dogyeom'?25:24,'walker')+(carried?sprite(q.answer[q.step],'held'):''),
      accept:i=>i===goal?carried:cells[i].tool===undefined||(!carried && i===target()),
      description:i=>i===(carried?goal:target()),
      onWrong(){
        hint.textContent=carried?'깃발까지 가져가요':'필요한 도구를 먼저 찾아요';
        feedback.textContent=hint.textContent;
      },
      onMove(i){
        if(i===goal) {
          carried=false;
          board.classList.remove('carrying');
          if(q.step+1===q.tasks.length) return true;
          const previous=q.tasks[q.step];
          q.step++;
          preview.remove();
          illustrate();
          scene.insertAdjacentHTML('beforeend',sprite(previous,'resolved first-result'));
          Park.tone([530,790]);
          Park.narrate(activity.promptLines(q));
        } else if(i===target() && !carried) {
          carried=true;
          cells[i]={text:' ',label:'길'};
          board.classList.add('carrying');

          hint.textContent=toolNames[q.answer[q.step]]+' 찾았어요! 깃발로 가요';
          feedback.textContent=hint.textContent;
          Park.tone([570,760]);
        }
        return false;
      },
      onFinish(){
        scene.innerHTML=sprite(q.tasks[q.step],'resolved');
        scene.setAttribute('aria-label',q.label+' 전달 완료');
        hint.textContent='도와줘서 고마워!';
        win();
      }
    });
  }
};
