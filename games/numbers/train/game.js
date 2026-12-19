'use strict';
const activity={
  deck:()=>Park.shuffled([[1,3],[2,4],[3,5],[1,4],[2,5]].map(([start,end])=>({id:start+'-'+end,start,end,answer:String(end),label:start+'…'+end,prompt:'기차 칸을 차례로 세고 마지막 숫자를 찾아 줘.',voice:'count-train'}))),
  completionLines:q=>[['count-'+q.end,['','하나','둘','셋','넷','다섯'][q.end],'park']],
  show(q,ctx){const {board,el,choices,win}=ctx;board.append(el('span','train-icon','🚂'));
    const items=Array.from({length:q.end-q.start+1},(_,i)=>q.start+i);let last;
    board.append(Interaction.countGroup(items,ctx,{label:'기차 칸',sequential:true,voiceNumber:(n,count)=>n===q.end?undefined:n,draw(button,n,counted){button.textContent=n===q.end?'?':counted?n:'▣';if(n===q.end)last=button;},onComplete(){
      const other=Park.shuffled([1,2,3,4,5].filter(n=>n!==q.end)).slice(0,2);
      choices([q.end,...other].map(n=>({key:String(n),label:String(n)})),q.answer,()=>{last.textContent=q.end;win();});
    }}));
  },
};
