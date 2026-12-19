'use strict';
const activity={
  deck:()=>Park.shuffled([['🌷','🌻'],['🍓','🍀'],['🍄','🌼'],['🌷','🦋'],['🦋','🍀']].map(([a,b],i)=>{const repeat=i<3?[a,b]:[a,a,b];return {id:String(i),a,b,repeat,answer:'goal',label:Array.from({length:5},(_,n)=>repeat[n%repeat.length]).join(' '),prompt:'꽃의 반복 규칙을 따라 한 칸씩 걸어가 보자.',voice:'flower-walk'};})),
  show(q,ctx){const {board,el,win,feedback}=ctx;const mirror=Number(q.id)%2===1;const transform=i=>mirror?Math.floor(i/4)*4+3-i%4:i;const path=[0,1,2,3,7].map(transform);const sequence=path.map((_,i)=>q.repeat[i%q.repeat.length]);const cells=Array.from({length:12},(_,i)=>({text:'🌿',label:'숲 '+(i+1),blocked:true}));
    path.forEach((index,i)=>{cells[index]={text:sequence[i],label:sequence[i]};});
    cells[path.at(-1)].goal=true;cells[path.at(-1)].label+=' · 목적지';
    // Include a real incorrect branch at the second step.
    cells[transform(5)]={text:sequence[2]===q.a?q.b:q.a,label:'다른 꽃'};
    board.append(el('p','interaction-status',q.repeat.join(' → ')+' → …'));
    let step=0;
    board.dataset.route=path.join(',');
    Interaction.grid(ctx,{cells,columns:4,start:path[0],accept:index=>index===path[step+1],description:index=>index===path[step+1],onMove(){step++;feedback.textContent='꽃길을 이어 가요!';return step===path.length-1;},onFinish:win});
  },
};
