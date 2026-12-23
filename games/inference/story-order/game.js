'use strict';
const activity={
  deck:()=>Park.shuffled([
    ['balloon','🎈','아직 작은 풍선','풍선에 바람 불기','풍선이 부풀어'],['seed','🌰','씨앗을 심기','씨앗에 물 주기','싹이 나'],['rain','☁️','구름이 모여','비가 내려','땅이 젖어'],['ice','🧊','얼음 꺼내기','따뜻한 곳에 놓기','얼음이 녹아'],['shirt','👕💧','옷이 젖어','햇볕에 널기','옷이 말라'],
  ].map(([id,icon,first,middle,label])=>({id,label,icon,first,middle,answer:['first','middle','last'],prompt:'이야기를 차례대로 이어 보자!',voice:'story-'+id}))),
  promptLines:(q,line)=>[['order-scenes','그림 세 장을 처음부터 마지막까지 순서대로 골라 봐.','battle'],line],
  show(q,{board,el,choices,win,feedback}){
    const options=[{key:'first',label:q.first,art:'<span class="story-order-emoji" aria-hidden="true">'+q.icon+'</span>'},{key:'middle',label:q.middle,art:BattleArt.scene(q.id+'-before')},{key:'last',label:q.label,art:BattleArt.scene(q.id+'-after')}];
    const flow=el('div','story-order-flow');
    const cells=q.answer.map((_,index)=>{
      const cell=el('div','story-order-slot word-slot empty');
      cell.dataset.step=String(index+1);
      cell.setAttribute('aria-label',['첫째 장면','둘째 장면','마지막 장면'][index]+' 비어 있음');
      cell.append(el('span','story-order-step',['첫째','둘째','마지막'][index]),el('span','story-order-placeholder','?'));
      return cell;
    });
    cells.forEach((cell,index)=>{flow.append(cell);if(index<cells.length-1)flow.append(el('span','story-order-arrow','→'));});
    board.append(flow);
    function step(i){const answer=q.answer[i];const remaining=options.filter((_,index)=>index>=i);feedback.textContent=['첫 장면을 골라 봐!','그 다음 장면은?','마지막 장면을 찾아 줘!'][i];
      // A different scene is a distractor at the last step, never an already placed card.
      const shown=remaining.length===1?[...remaining,{key:'other',label:'빈 컵',art:BattleArt.scene('cup-empty')}]:remaining;
      cells.forEach((cell,index)=>cell.classList.toggle('current',index===i));
      choices(shown,answer,option=>{cells[i].className='story-order-slot word-slot filled';cells[i].replaceChildren(el('span','story-order-step',['첫째','둘째','마지막'][i]),el('span','story-order-picture'));cells[i].querySelector('.story-order-picture').innerHTML=option.art;cells[i].append(el('span','story-order-label',option.label));cells[i].setAttribute('aria-label',['첫째 장면','둘째 장면','마지막 장면'][i]+': '+option.label);if(i===2)win();else step(i+1);});}
    step(0);
  },
};
