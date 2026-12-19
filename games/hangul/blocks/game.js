'use strict';
const consonantNames={'ㄱ':'기역','ㄴ':'니은','ㅁ':'미음','ㅌ':'티읕','ㅂ':'비읍'};
const vowelNames={'ㅏ':'아','ㅗ':'오','ㅜ':'우'};
const activity={
  deck:()=>Park.shuffled([['ga','가','ㄱ','ㅏ','가방','bag'],['na','나','ㄴ','ㅏ','나비','butterfly'],['mo','모','ㅁ','ㅗ','모자','cap'],['gu','구','ㄱ','ㅜ','구두','shoes'],['to','토','ㅌ','ㅗ','토끼','rabbit'],['bu','부','ㅂ','ㅜ','부엉이','owl']].map(([id,label,c,v,word,art])=>({id,label,word,art,answer:[c,v],prompt:word+'의 첫 글자 ‘'+label+'’를 만들자!',voice:'blocks-'+id}))),
  show(q,{board,el,choices,picture,win,feedback}){
    board.append(picture(BattleArt.icon(q.art),q.word));const row=el('div','assembly');
    const cells=q.answer.map(()=>el('span','word-slot empty','?'));
    row.append(cells[0],el('span','operator','+'),cells[1],el('span','operator','→'),el('span','letter-goal',q.label));board.append(row);
    function step(i){const names=i?vowelNames:consonantNames;const answer=q.answer[i];const options=[answer,...Park.shuffled(Object.keys(names).filter(x=>x!==answer)).slice(0,2)];feedback.textContent=i?'모음을 골라 글자를 완성해!':'먼저 자음을 골라 줘!';choices(options.map(key=>({key,label:key,caption:names[key]})),answer,()=>{cells[i].textContent=answer;cells[i].className='word-slot filled';if(i===0)step(1);else win();});}
    step(0);
  },
};
