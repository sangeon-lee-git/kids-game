'use strict';
const activity = {
  deck: () => Park.shuffled([[2,4,'more'],[3,1,'less'],[5,4,'more'],[2,3,'less'],[1,5,'more']].map(([a,b,goal],id)=>{const [left,right]=Park.shuffled([a,b]);return {id:String(id),left,right,goal,answer:(goal==='more'?left>right:left<right)?'left':'right',label:Math.min(a,b)+' < '+Math.max(a,b),prompt:'별을 모두 세고 더 '+(goal==='more'?'많은':'적은')+' 쪽을 찾아 줘!',voice:goal};})),
  promptLines: (q,line)=>[['count-compare','별을 하나씩 모두 세고, 어느 쪽이 더 많은지 또는 적은지 골라 봐.','battle'],line],
  show(q,ctx) {
    const {board,el,choices,win}=ctx;
    const {left,right,answer}=q;
    let done=0;
    const showChoices=()=>{if(++done!==2)return;choices([{key:'left',label:'왼쪽',caption:left+'개'},{key:'right',label:'오른쪽',caption:right+'개'}],answer,win,{shuffle:false});};
    board.append(el('p','compare-rule',q.goal==='more'?'더 많아!':'더 적어!'));
    const groups=el('div','compare-count-groups');
    for(const [label,n] of [['왼쪽 별',left],['오른쪽 별',right]]) {
      const panel=el('div','compare-count-panel');
      panel.append(el('p','interaction-status',label),Interaction.countGroup(Array.from({length:n},(_,i)=>i),ctx,{label,voiceNumber:(_,count)=>count,draw(button,value,counted,number){button.innerHTML=BattleArt.icon('star');if(counted)button.append(el('small','',number));},onComplete:showChoices}));
      groups.append(panel);
    }
    board.append(groups);
    // The browser driver can derive the visible quantities from the actual board.
    board.dataset.correctKey=answer;
  },
};
