'use strict';
const blockWords = [
  ["ga","가방"],
  ["na","나비"],
  ["mo","모자"],
  ["gu","구두"],
  ["to","토끼"],
  ["bu","부엉이"],
  ["da","다리"],
  ["ma","마차"],
  ["ba","바나나"],
  ["sa","사과"],
  ["ja","자동차"],
  ["ha","하마"],
  ["gi","기차"],
  ["ri","리본"],
  ["si","시계"],
  ["pi","피아노"],
  ["geo","거미"],
  ["beo","버스"],
  ["neo","너구리"],
  ["yeo","여우"],
  ["yo","요요"],
  ["yu","유리"],
  ["geu","그네"],
  ["ya","야구"],
  ["guk","국수"],
  ["mok","목도리"],
  ["san","산타"],
  ["yeon","연필"],
  ["dal","달팽이"],
  ["mul","물고기"],
  ["gam","감자"],
  ["jam","잠자리"],
  ["bap","밥솥"],
  ["keop","컵케이크"],
  ["gong","공룡"],
  ["yang","양말"]
];
const consonantNames = {
  'ㄱ':'기역','ㄴ':'니은','ㄷ':'디귿','ㄹ':'리을','ㅁ':'미음','ㅂ':'비읍','ㅅ':'시옷',
  'ㅇ':'이응','ㅈ':'지읒','ㅊ':'치읓','ㅋ':'키읔','ㅌ':'티읕','ㅍ':'피읖','ㅎ':'히읗',
};
const vowelNames = {'ㅏ':'아','ㅑ':'야','ㅓ':'어','ㅕ':'여','ㅗ':'오','ㅛ':'요','ㅜ':'우','ㅠ':'유','ㅡ':'으','ㅣ':'이'};
const initials='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const vowels='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const finals=' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
function parts(letter) {
  const offset=letter.charCodeAt(0)-0xac00;
  const result=[initials[Math.floor(offset/588)],vowels[Math.floor(offset/28)%21]];
  if(offset%28) result.push(finals[offset%28]);
  return result;
}
function compose([c,v,f=' ']) {
  return String.fromCharCode(0xac00+initials.indexOf(c)*588+vowels.indexOf(v)*28+finals.indexOf(f));
}
const bank=blockWords.map(([id,word],index)=>{
  const label=word[0],answer=parts(label);
  const level=['easy','normal','challenge'][Math.floor(index/12)];
  const art=['bag','butterfly','cap','shoes','rabbit','owl'][index];
  return {id,level,label,answer,word,key:label,art,original:Boolean(art),learningText:word+'. '+label,
    voice:'blocks-'+id,voiceText:SoheeLines['battle/blocks-'+id],prompt:word+'의 첫 글자 ‘'+label+'’'+(answer.length===3?'을':'를')+' 만들자!'};
});

// Select all five together so a quota never forces a repeated letter.
function selectLetters(level,recent){
  const pool=Park.shuffled(bank.filter(x=>x.level===level))
    .sort((a,b)=>recent.lastIndexOf(a.key)-recent.lastIndexOf(b.key));
  const chosen=[];
  function pick(available){
    if(chosen.length===5){
      const sounds=chosen.map(q=>q.answer[1]);
      if(level==='easy')return chosen.filter(q=>q.original).length===3 && sounds.some(v=>v!=='ㅏ');
      if(level==='normal')return new Set(sounds).size>=3 && sounds.filter(v=>'ㅕㅛㅠㅑ'.includes(v)).length===2;
      return true;
    }
    for(const q of available){
      if(chosen.includes(q))continue;
      if(level==='challenge' && chosen.some(x=>x.answer[2]===q.answer[2]))continue;
      if(chosen.length>=2 && [0,1].some(i=>chosen.slice(-2).every(x=>x.answer[i]===q.answer[i])))continue;
      chosen.push(q);
      if(pick(available))return true;
      chosen.pop();
    }
    return false;
  }
  for(let n=5;n>=0;n--){
    const blocked=n?recent.slice(-n):[];
    if(pick(pool.filter(x=>!blocked.includes(x.key))))return chosen;
  }
  throw Error('글자 조합 부족');
}
function candidates(q,i) {
  const key=q.answer[i];
  const pool=i===2 ? [...'ㄱㄴㄹㅁㅂㅇ'] : i===1 && q.level!=='easy' ? Object.keys(vowelNames)
    : [...new Set(bank.filter(x=>x.level===q.level).map(x=>x.answer[i]))];
  const similar={'ㅕ':'ㅓㅑ','ㅓ':'ㅏㅕ','ㅑ':'ㅏㅕ','ㅗ':'ㅜㅛ','ㅛ':'ㅗㅠ','ㅠ':'ㅜㅛ','ㅜ':'ㅗㅠ',
    'ㅣ':'ㅡㅏ','ㅡ':'ㅣㅜ','ㅏ':'ㅓㅑ','ㄹ':'ㄴㅁ','ㄴ':'ㄱㄹ','ㅁ':'ㅂㅇ','ㅂ':'ㅁㄹ','ㅇ':'ㅁㄱ','ㄱ':'ㄴㄹ'};
  const others=Park.shuffled(pool.filter(x=>x!==key));
  const rank=x=>Number(similar[key]?.includes(x));
  others.sort((a,b)=>(rank(a)-rank(b))*(q.level==='easy'?1:-1));
  return [key,...others.slice(0,2)];
}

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

  ...toyLevels('blocks',['쉬움 · 기본 글자','보통 · 다양한 모음','도전 · 받침']),
  deck(){
    return selectLetters(this.level(),this.recent().map(row=>row.key))
      .map(q=>({...q,options:q.answer.map((_,i)=>candidates(q,i))}));
  },
  revealHint(q,board,attempt){
    const pos=board.querySelectorAll('.filled').length;
    board.querySelector('.assembly').classList.add('trace');
    if(attempt>=2){
      board.querySelector('.parts').hidden=false;
      board.querySelector('.letter-goal').hidden=true;
    }
    const vertical='ㅏㅑㅓㅕㅣ'.includes(q.answer[1]);
    return [vertical?'왼쪽 첫 자음을 봐!':'위쪽 첫 자음을 봐!',vertical?'오른쪽 모양을 봐!':'자음 아래 모양을 봐!','맨 아래 받침을 봐!'][pos];
  },
  show(q,{board,el,choices,picture,win,feedback}){
    const name=el('div','workshop-word');
    const art=picture('',q.word,'word-art '+(q.art||'new-art'));
    if(!q.art)art.style.backgroundImage='url(words/'+q.id+'.webp)';
    name.append(art,el('b','',q.label),el('span','',q.word.slice(1)));
    if(q.word.length>3)name.classList.add('long');
    board.append(name);
    const row=el('div','assembly'+(q.answer.length===3?' final':''));
    const cells=q.answer.map((_,index)=>{
      const cell=el('span','word-slot empty','?');
      if(index)row.append(el('span','operator','+'));
      row.append(cell);
      return cell;
    });
    const goal=el('span','letter-goal',q.label);
    const guide=el('span','parts '+('ㅏㅑㅓㅕㅣ'.includes(q.answer[1])?'side':'stack'));
    const pieces=q.answer.map(x=>el('span','',x));
    guide.append(...pieces);
    row.append(el('span','operator','→'),goal,guide);
    board.append(row);
    function step(i){
      const names=i===1?vowelNames:consonantNames;
      guide.hidden=true;
      goal.hidden=false;
      row.classList.remove('trace');
      cells[i].classList.add('active');
      pieces.forEach((p,j)=>p.classList.toggle('current',j===i));
      feedback.textContent=['첫 자음을 골라 줘!','모음을 골라 줘!',compose(q.answer.slice(0,2))+' 아래 받침을 골라 줘!'][i];
      choices(q.options[i].map(key=>({key,label:key,caption:names[key]})),q.answer[i],()=>{
        cells[i].textContent=q.answer[i];
        cells[i].className='word-slot filled';
        row.classList.remove('trace');
        guide.hidden=true;
        goal.hidden=false;
        if(i+1<q.answer.length)step(i+1);
        else win();
      });
    }
    step(0);
  }
};
