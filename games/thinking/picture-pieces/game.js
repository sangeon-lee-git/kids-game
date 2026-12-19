'use strict';
const activity={
  deck:()=>Park.shuffled([['rainbow','무지개',3],['butterfly','나비',0],['flower','꽃',2],['car','자동차',1],['house','집',3]].map(([id,label,missing])=>({id,label,answer:[String(missing),String((missing+2)%4)],prompt:label+'의 두 조각을 찾아 줘!',voice:'puzzle'}))),
  show(q,{board,el,choices,win,feedback}){
    const grid=el('div','puzzle-grid');grid.setAttribute('aria-label',q.label+' 그림');const cells=[];
    for(let i=0;i<4;i++){const cell=el('div','puzzle-cell');if(q.answer.includes(String(i))){cell.classList.add('empty');cell.textContent='?';}else cell.innerHTML=BattleArt.puzzle(q.id,i);cells.push(cell);grid.append(cell);}board.append(grid);
    function step(i){const key=q.answer[i];const cell=cells[Number(key)];cell.classList.add('active-target');feedback.textContent='테두리 안에 들어갈 조각을 찾아 줘!';const others=Park.shuffled(['0','1','2','3'].filter(n=>n!==key&&n!==q.answer[i-1])).slice(0,2);
      choices([key,...others].map((crop,index)=>({key:crop,label:'조각 '+(index+1),art:BattleArt.puzzle(q.id,Number(crop))})),key,()=>{cell.classList.remove('empty','active-target');cell.classList.add('word-slot','filled');cell.style.cssText='width:auto;height:auto;padding:0;border:0;background:none';cell.innerHTML=BattleArt.puzzle(q.id,Number(key));if(i===0)step(1);else{grid.setAttribute('aria-label','완성한 '+q.label+' 그림');win();}});}
    step(0);
  },
};
