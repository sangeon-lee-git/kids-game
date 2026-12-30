'use strict';
// Each row contains a stable id, title and four successive states.
const stories = [
  ["balloon","풍선","작은 풍선","바람 불기","커진 풍선","선물에 매달린 풍선"],
  ["seed","씨앗","씨앗 심기","물 주기","새싹","꽃"],
  ["rain","비","구름 모임","비 내림","빗물이 고인 웅덩이","웅덩이에 비친 갠 하늘"],
  ["ice","얼음","각얼음 꺼내기","햇볕에 놓기","반쯤 녹음","물만 남음"],
  ["shirt","빨래","젖은 옷","널기","햇볕에 마른 옷","마른 옷 개기"],
  ["wash","손씻기","흙 묻은 손","비누 거품","헹굼","깨끗한 손 닦기"],
  ["gift","선물","빈 선물 상자","인형 넣기","뚜껑 닫기","리본 묶기"],
  ["mail","편지","빈 봉투","편지 넣기","봉인","우체통에 넣기"],
  ["pencil","연필","짧아진 연필심","연필깎이에 넣기","깎인 부스러기","뾰족해진 심"],
  ["basket","수건","빈 빨래 바구니","구겨진 수건 넣기","바구니 가득 수건 쌓기","가득 찬 바구니 들기"],
  ["chick","병아리","알","금 간 알","부리 보임","병아리"],
  ["frog","개구리","알 덩이","올챙이","다리 난 올챙이","개구리"],
  ["butterfly","나비","잎 위 알","애벌레","번데기","나비"],
  ["apple","사과","사과꽃","작은 풋사과","큰 풋사과","빨간 사과"],
  ["snow","눈","눈 내리기 시작","얇게 덮인 벤치","두껍게 쌓인 눈","눈 위 새 발자국"],
  ["juice","주스","빈 컵","주스 붓기","가득 찬 컵","빨대를 꽂아 마시기"],
  ["banana","바나나","바나나 한 송이","하나 떼기","껍질 벗기기","한입 먹기"],
  ["sandwich","샌드위치","식빵","잼 바르기","빵 덮기","반으로 나눈 샌드위치"],
  ["cookie","쿠키","동그란 반죽","납작하게 밀기","별 모양 찍기","구운 별 쿠키"],
  ["tray","얼음틀","빈 얼음 틀","물 붓기","냉동실에 넣기","얼음 꺼내기"],
  ["drawing","그림","흰 종이","연필 밑그림","색칠","액자에 넣기"],
  ["clay","찰흙","점토 덩이","둥글게 굴리기","가운데 누르기","완성한 그릇"],
  ["beads","팔찌","빈 실","빨간 구슬 하나","옆에 노란 구슬 추가","끝을 묶은 팔찌"],
  ["house","집짓기","빈 바닥","긴 블록","기둥 추가","지붕 얹기"],
  ["paper","종이꽃","빈 종이","풀 바르기","꽃잎 붙이기","가운데 꽃술 붙인 꽃"],
  ["snowman","눈사람","작은 눈덩이","큰 눈덩이","머리 올리기","얼굴을 단 눈사람"],
  ["boat","종이배","물가의 종이배","다리 왼쪽의 배","다리 아래 통과","다리 오른쪽에 도착"],
  ["race","달리기","출발선의 달리기 선수","달리기","결승선 통과","메달 받기"],
  ["goal","축구","공 앞에 선 아이","발로 차기","골대 안으로 들어감","그물에 걸린 공"],
  ["tank","어항","빈 어항","모래 깔기","물 채우기","물고기가 헤엄치는 어항"],
];
const openingClues = {
  balloon:'바람을 넣기 전에는?',seed:'아직 싹이 나지 않았어.',rain:'비가 오기 전 하늘을 봐.',
  ice:'얼음을 어디서 꺼낼까?',shirt:'옷을 널기 전이야.',wash:'비누를 쓰기 전이야.',
  gift:'인형을 넣기 전이야.',mail:'편지가 어디에 들어갈까?',pencil:'왜 연필을 깎을까?',
  basket:'수건이 아직 없어.',chick:'알이 깨지기 전이야.',frog:'올챙이는 어디에서 나올까?',
  butterfly:'애벌레가 나오기 전이야.',apple:'열매가 맺히기 전이야.',snow:'눈이 쌓이기 전이야.',
  juice:'주스를 따르기 전이야.',banana:'한 개를 떼기 전이야.',sandwich:'잼을 바르기 전이야.',
  cookie:'반죽을 밀기 전이야.',tray:'물을 붓기 전이야.',drawing:'그리기 전 종이를 봐.',
  clay:'아직 둥글게 빚지 않았어.',beads:'구슬을 끼우기 전이야.',house:'블록을 놓기 전이야.',
  paper:'풀을 바르기 전이야.',snowman:'가장 작은 눈덩이를 찾아봐.',boat:'배를 물에 놓기 전이야.',
  race:'달리기 전 자세를 봐.',goal:'공을 차기 전이야.',tank:'모래를 넣기 전이야.',
};
const groups = ['기존','생활','자연','주방','만들기','놀이'];
const topics = stories.map(([id,title,...states],i)=>({id,title,states,group:groups[Math.floor(i/5)]}));
// Avoid alternate endings that would also make sense, e.g. ice and a tray of ice.
const unrelated = [
  ['chick','frog','race','goal','beads','clay','mail','pencil','sandwich','tank'],
  ['frog','apple','snow','juice','banana','cookie','clay','snowman','goal','tank'],
  ['shirt','pencil','mail','basket','sandwich','cookie','beads','house','race','goal'],
  ['rain','shirt','mail','pencil','basket','frog','snow','snowman','boat','goal'],
  ['rain','ice','shirt','frog','snow','juice','banana','sandwich','race','goal'],
  ['shirt','gift','mail','pencil','apple','banana','sandwich','cookie','beads','clay'],
];
function orderQuestion(topic,level,extra) {
  const {id,title}=topic;
  const frames=level==='easy' ? [0,1,['balloon','seed','rain'].includes(id)?2:3] : [0,1,2,3];
  const voice={easy:'order-scenes',normal:'order-four',challenge:'order-five'}[level];
  return {id,key:id,topic,frames,extra,level,label:title,voice,
    voiceText:SoheeLines['battle/'+voice],prompt:title+' 이야기, 처음은?',
    answer:frames.map(frame=>id+'-'+frame)};
}
function scene(topic,index) {
  return {key:topic.id+'-'+index,label:topic.states[index],hideLabel:true,
    art:'<span class="illustration strip" aria-hidden="true" style="background-image:url(stories/'+
      topic.id+'.webp);background-position:'+index*100/3+'% 50%"></span>'};
}
const activity={
  ...toyLevels('story-order',['쉬움 · 세 장','보통 · 네 장','도전 · 다섯 장 중 네 장']),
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

  deck(){
    const history = this.recent().map(row=>row.key);
    const pool = Park.shuffled(topics).sort((a,b)=>history.lastIndexOf(a.id)-history.lastIndexOf(b.id));
    const selected=[];
    for(const topic of pool){
      if(selected.filter(t=>t.group===topic.group).length<2) selected.push(topic);
      if(selected.length===5) break;
    }
    const used=new Set(selected.map(t=>t.id));
    return selected.map(topic=>{
      // Ten alternatives leave a free choice after excluding four other topics and four prior cards.
      const ids=unrelated[groups.indexOf(topic.group)];
      const extraId=Park.shuffled(ids).find(id=>!used.has(id));
      used.add(extraId);
      return orderQuestion(topic,this.level(),topics.find(t=>t.id===extraId));
    });
  },
  revealHint(q,board,attempt){
    const book=board.querySelector('.book');
    const i=board.querySelectorAll('.filled').length;
    book.classList.add(i?'trace':'topic-hint');
    if(attempt===1) return i?'책에 놓은 그림을 살펴봐!':q.label+' 이야기를 찾아봐!';
    book.classList.add('zoom');
    return i ? '“'+q.topic.states[q.frames[i-1]]+'” 다음은?' : openingClues[q.id];
  },
  show(q,{board,el,choices,win,feedback,hero,question}){
    const book=el('div','book');
    const left=el('div','page-left');
    const right=el('div','page-right');
    const guide=el('img','guide');
    guide.src=hero.image;
    guide.alt=hero.name;
    left.append(guide);
    book.append(left,right);
    if(q.id==='boat')book.append(el('span','direction','종이배는 오른쪽으로 →'));
    board.append(book);
    function step(i){
      const last=i===q.frames.length-1;
      if(i){
        const voice=last?'order-end':'order-next';
        question(last?'마지막은 무엇일까?':'그다음은 무엇일까?',voice,'battle',SoheeLines['battle/'+voice]);
        Park.narrate([[voice,SoheeLines['battle/'+voice],'battle']]);
      }
      book.className='book';
      feedback.textContent=q.level==='challenge' && !i ? '이야기에 맞는 네 장만 골라 봐!':'';
      const shown=q.frames.slice(i).map(index=>scene(q.topic,index));
      if(last || q.level==='challenge') shown.push(scene(q.extra,3));
      choices(shown,q.answer[i],option=>{
        const placed=el('span','word-slot filled',option.label);
        placed.hidden=true;
        board.append(placed);
        book.className='book';
        const page=last?right:left;
        page.innerHTML=option.art;
        page.setAttribute('aria-label',option.label);
        if(last){
          right.classList.add('complete');
          win();
        }else step(i+1);
      });
    }
    step(0);
  }
};
