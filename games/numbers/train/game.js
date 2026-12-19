'use strict';

const trainAsset = name => 'assets/' + name + '.png';
const trainEngine = () => trainAsset('engine-' + Park.hero);
const wagonColors = ['gold','sage','coral'];

const activity = {
  deck: () => Park.shuffled([[1,3],[2,4],[3,5],[1,4],[2,5]].map(([start,end])=>({
    id:start+'-'+end,start,end,answer:String(end),label:start+'…'+end,
    prompt:'기차 칸을 차례로 세고 마지막 숫자를 찾아 줘.',voice:'count-train',
  }))),
  completionLines: q => [['count-'+q.end,['','하나','둘','셋','넷','다섯'][q.end],'park']],
  heroImage: id => '../../../shared/storybook/' + id + '.png',
  setup({main,story}) {
    const header = main.querySelector('header');
    header.insertBefore(main.querySelector('.intro'),header.querySelector('.header-actions'));
    main.querySelector('.lesson').after(story.root);
  },
  storyArt() {
    return `<div class="train-journey-scene" aria-hidden="true"><img class="train-journey-backdrop" src="assets/journey.jpg" alt=""><div class="train-journey-marker" data-reveal="0"><img class="train-journey-car" src="${trainAsset('wagon-gold')}" alt=""><img class="train-journey-engine" src="${trainEngine()}" alt=""></div></div>`;
  },
  show(q,ctx) {
    const {board,el,choices,win,feedback,hero} = ctx;
    const items = Array.from({length:q.end-q.start+1},(_,i)=>q.start+i);
    const prompt = el('p','train-answer-prompt','다음 숫자는 무엇일까?');
    prompt.hidden = true;
    let last;
    feedback.textContent = '왼쪽부터 기차 칸을 눌러 보자!';

    const train = Interaction.countGroup(items,ctx,{
      label:'기차 칸',sequential:true,voiceNumber:n=>n===q.end?undefined:n,
      draw(button,n,counted) {
        const final = n===q.end;
        const car = el('img','train-wagon-art');
        car.src = trainAsset('wagon-'+(final?'cream':wagonColors[(n-q.start)%wagonColors.length]));
        car.alt = '';car.draggable = false;
        const number = el('span','train-wagon-number',final?'?':counted?String(n):'…');
        button.classList.add('train-wagon');
        button.classList.toggle('train-wagon-empty',final);
        button.replaceChildren(car,number);
        button.setAttribute('aria-label',final?'마지막 빈 기차 칸':counted?'기차 칸 숫자 '+n:'기차 칸 '+(n-q.start+1)+' · 세기');
        if(final)last=button;
      },
      onComplete() {
        prompt.hidden = false;
        feedback.textContent = '기차표에서 알맞은 숫자를 찾아 줘!';
        const other = Park.shuffled([1,2,3,4,5].filter(n=>n!==q.end)).slice(0,2);
        choices([q.end,...other].map(n=>({key:String(n),label:String(n)})),q.answer,()=>{
          last.querySelector('.train-wagon-number').textContent = q.end;
          last.setAttribute('aria-label','마지막 기차 칸 숫자 '+q.end);
          last.classList.remove('train-wagon-empty');
          last.classList.add('train-wagon-filled');
          prompt.textContent = '기차 칸을 모두 채웠어!';
          win();
        });
      },
    });
    train.classList.add('train-count');
    const engine = el('img','train-engine');
    engine.src = trainEngine();engine.alt = hero.name+'와 '+hero.pet+' 인형이 탄 기관차';engine.draggable=false;
    train.querySelector('.interaction-count-items').prepend(engine);
    train.querySelector('.interaction-status').setAttribute('role','status');
    board.append(train,prompt);
  },
  review(q,el) {
    const ticket = el('div','learned-item train-review');
    ticket.setAttribute('aria-label',q.start+'부터 '+q.end+'까지');
    ticket.textContent = Array.from({length:q.end-q.start+1},(_,i)=>q.start+i).join(' · ');
    return ticket;
  },
};
