'use strict';
const activity={
  deck:()=>Park.shuffled([
    ['balloon','🎈','아직 작은 풍선','풍선에 바람 불기','풍선이 부풀어'],['seed','🌰','씨앗을 심기','씨앗에 물 주기','싹이 나'],['rain','☁️','구름이 모여','비가 내려','땅이 젖어'],['ice','🧊','얼음 꺼내기','따뜻한 곳에 놓기','얼음이 녹아'],['shirt','👕💧','옷이 젖어','햇볕에 널기','옷이 말라'],
  ].map(([id,icon,first,middle,label])=>({id,label,icon,first,middle,answer:['first','middle','last'],prompt:'이야기를 차례대로 이어 보자!',voice:'story-'+id}))),
  promptLines:(q,line)=>[['order-scenes','그림 세 장을 처음부터 마지막까지 순서대로 골라 봐.','battle'],line],
  show(q,{board,el,choices,win,feedback}){
    const firstArt='<span class="interaction-scene-emoji">'+q.icon+'</span>';
    const options=[{key:'first',label:q.first,art:firstArt},{key:'middle',label:q.middle,art:BattleArt.scene(q.id+'-before')},{key:'last',label:q.label,art:BattleArt.scene(q.id+'-after')}];
    const flow=el('div','interaction-flow');const cells=q.answer.map(()=>el('div','scene-card word-slot empty','?'));flow.append(...cells);board.append(flow);
    function step(i){const answer=q.answer[i];const remaining=options.filter((_,index)=>index>=i);feedback.textContent=['첫 장면을 골라 봐!','그 다음 장면은?','마지막 장면을 찾아 줘!'][i];
      // A different scene is a distractor at the last step, never an already placed card.
      const shown=remaining.length===1?[...remaining,{key:'other',label:'빈 컵',art:BattleArt.scene('cup-empty')}]:remaining;
      choices(shown,answer,option=>{cells[i].className='scene-card word-slot filled';cells[i].innerHTML=option.art;cells[i].append(el('small','',option.label));if(i===2)win();else step(i+1);});}
    step(0);
  },
};
