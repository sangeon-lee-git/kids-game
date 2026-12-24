'use strict';
const activity={
  heroImage:id=>'../../../shared/storybook/'+id+'.png',
  setup:({main})=>{
    const header=main.querySelector('header');
    header.insertBefore(main.querySelector('.intro'),header.querySelector('.header-actions'));
    main.querySelector('#settings').setAttribute('aria-label','보호자 설정');
  },
  roundLabel:(_,round)=>'이야기 '+(round+1)+'/5',
  storyArt:()=>'<div class="garden" aria-hidden="true">'+
    ['seed','water','sprout','flower','butterfly'].map((id,i)=>
      '<span class="frame"><span class="scene-part '+id+'" data-reveal="'+(i+1)+'">'+
      (i===3 ? BattleArt.icon('flower') : '')+'</span></span>').join('')+'</div>',
  deck:()=>Park.shuffled([
    ['balloon','🎈','아직 작은 풍선','풍선에 바람 불기','풍선이 부풀어'],['seed','🌰','씨앗을 심기','씨앗에 물 주기','싹이 나'],['rain','☁️','구름이 모여','비가 내려','땅이 젖어'],['ice','🧊','얼음 꺼내기','따뜻한 곳에 놓기','얼음이 녹아'],['shirt','👕💧','옷이 젖어','햇볕에 널기','옷이 말라'],
  ].map(([id,icon,first,middle,label])=>({id,label,icon,first,middle,answer:['first','middle','last'],prompt:'첫 장면은 무엇일까요?',voice:'story-'+id}))),
  promptLines:(q,line)=>[['order-scenes','그림 세 장을 처음부터 마지막까지 순서대로 골라 봐.','battle'],line],
  show(q,{board,el,choices,win,feedback,hero}){
    const art = id => '<span class="illustration '+id+'" aria-hidden="true"></span>';
    const first = {
      seed:art('seed'),
      balloon:BattleArt.icon('balloon'),
      shirt:BattleArt.scene('shirt-before'),
      ice:BattleArt.scene('ice-before'),
      rain:BattleArt.scene('rain-before')
    };
    const options = [
      {key:'first',label:q.first,art:'<span class="beginning">'+first[q.id]+'</span>'},
      {key:'middle',label:q.middle,art:q.id==='seed'?art('water'):BattleArt.scene(q.id+'-before')},
      {key:'last',label:q.label,art:q.id==='seed'?art('sprout'):BattleArt.scene(q.id+'-after')}
    ];
    const book=el('div','book');
    const left=el('div','page-left');
    const right=el('div','page-right');
    const guide=el('img','guide');
    guide.src=hero.image;
    guide.alt=hero.name;
    left.append(guide);
    book.append(left,right);
    board.append(book);
    const prompt=document.getElementById('question');
    function step(i){
      prompt.textContent=['첫 장면은 무엇일까요?','다음에 일어날 장면은?','마지막 장면은 무엇일까요?'][i];
      feedback.textContent='';
      const shown=options.slice(i);
      if(i===2) shown.push({key:'other',label:'접힌 우산',art:art('umbrella')});
      choices(shown,q.answer[i],option=>{
        const placed=el('span','word-slot filled',option.label);
        placed.hidden=true;
        board.append(placed);
        if(i===2){
          right.innerHTML=option.art;
          right.classList.add('complete');
          win();
          return;
        }
        left.innerHTML=option.art;
        left.classList.toggle('watering',i===1 && q.id==='seed');
        left.setAttribute('aria-label',option.label);
        step(i+1);
      });
    }
    step(0);
  }
};
