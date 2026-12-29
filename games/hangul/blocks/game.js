'use strict';
const consonantNames={'ㄱ':'기역','ㄴ':'니은','ㅁ':'미음','ㅌ':'티읕','ㅂ':'비읍'};
const vowelNames={'ㅏ':'아','ㅗ':'오','ㅜ':'우'};
const activity={
  heroImage:id=>'../../../shared/storybook/'+id+'.png',
  setup({main,story}){
    main.querySelector('.header-actions').before(main.querySelector('.intro'));
    main.querySelector('.battle-question').after(story.root);
  },
  storyArt:()=>'<div class="workshop" aria-hidden="true">'+
    Array.from({length:6},(_,i)=>
      `<div class="robot-body scene-part" data-reveal="${i}" style="background-position:${i%3*50}% ${i<3?0:100}%"></div>`
    ).join('')+'</div>',
  deck:()=>Park.shuffled([['ga','가','ㄱ','ㅏ','가방','bag'],['na','나','ㄴ','ㅏ','나비','butterfly'],['mo','모','ㅁ','ㅗ','모자','cap'],['gu','구','ㄱ','ㅜ','구두','shoes'],['to','토','ㅌ','ㅗ','토끼','rabbit'],['bu','부','ㅂ','ㅜ','부엉이','owl']].map(([id,label,c,v,word,art])=>({id,label,word,art,learningText:word+'. '+label,answer:[c,v],prompt:word+'의 첫 글자 ‘'+label+'’를 만들자!',voice:'blocks-'+id}))),
  show(q,{board,el,choices,picture,win,feedback}){
    const name=el('div','workshop-word');
    name.append(picture('',q.word,'word-art '+q.art),el('b','',q.label),el('span','',q.word.slice(1)));
    board.append(name);
    const row=el('div','assembly');
    const cells=q.answer.map(()=>el('span','word-slot empty','?'));
    row.append(cells[0],el('span','operator','+'),cells[1],el('span','operator','→'),el('span','letter-goal',q.label));board.append(row);
    function step(i){const names=i?vowelNames:consonantNames;const answer=q.answer[i];const options=[answer,...Park.shuffled(Object.keys(names).filter(x=>x!==answer)).slice(0,2)];feedback.textContent=i?'모음을 골라 글자를 완성해!':'먼저 자음을 골라 줘!';choices(options.map(key=>({key,label:key,caption:names[key]})),answer,()=>{cells[i].textContent=answer;cells[i].className='word-slot filled';if(i===0)step(1);else win();});}
    step(0);
  },
};
