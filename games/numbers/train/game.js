'use strict';

const trainAsset = name => 'assets/' + name + '.png';
const trainEngine = () => trainAsset('engine-' + Park.hero);
const wagonColors = ['gold','sage','coral'];

const trainStages = [
  { min:1, max:10, step:1, lengths:[3,4], voice:'train-fill-gap' },
  { min:6, max:20, step:1, lengths:[3,4], voice:'train-fill-gap' },
  { min:1, max:20, step:1, lengths:[4], voice:'train-fill-two' },
  { min:1, max:20, step:-1, lengths:[3,4], voice:'train-count-backward' },
  { min:1, max:20, step:2, lengths:[3,4], voice:'train-count-by-two' },
];

function trainBlankPositions(stage, length) {
  if(stage===2)return [[0,2],[1,3],[0,3],[1,2]];
  const first=stage===0?1:0;
  return Array.from({length:length-first},(_,i)=>[first+i]);
}

function trainQuestionPool(stage) {
  const {min,max,step,lengths,voice} = trainStages[stage];
  const questions = [];
  for(const length of lengths)for(let start=min;start<=max;start++) {
    const items = Array.from({length},(_,i)=>start+i*step);
    if(items.some(n=>n<min||n>max))continue;
    for(const blanks of trainBlankPositions(stage,length)) {
      const answers = blanks.map(i=>String(items[i]));
      if((stage===1||stage===2)&&!blanks.some(i=>items[i]>=10))continue;
      const key = stage<2&&blanks[0]===length-1?'count-train':voice;
      questions.push({
        id:stage+'-'+items.join('-')+'-blank-'+blanks.join('-'),stage,step,items,blanks,
        answer:answers.length===1?answers[0]:answers,label:items.join(' · '),
        voice:key,prompt:SoheeLines['battle/'+key],
      });
    }
  }
  return questions;
}

function trainTicketValues(answer) {
  return [answer,...[answer-1,answer+1,answer-2,answer+2].filter(n=>n>=1&&n<=20).slice(0,2)];
}

const activity = {
  deck: () => trainStages.map((_,stage)=>Park.shuffled(trainQuestionPool(stage))[0]),
  completionLines: q => [Interaction.numberLine(q.items[q.blanks.at(-1)])],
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
    const {items,blanks} = q;
    const missing = new Set(blanks);
    const wagons = [];
    const prompt = el('p','train-answer-prompt','빈칸에 어떤 숫자가 들어갈까?');
    prompt.hidden = true;
    let nextBlank = 0;
    feedback.textContent = '왼쪽부터 기차 칸을 눌러 보자!';

    function showTickets() {
      const index = blanks[nextBlank];
      const value = items[index];
      const wagon = wagons[index];
      wagon.classList.add('train-wagon-target');
      prompt.textContent = blanks.length===1?'빈칸에 어떤 숫자가 들어갈까?':(nextBlank===0?'첫 번째 빈칸을 채워 봐!':'두 번째 빈칸을 채워 봐!');
      choices(trainTicketValues(value).map(n=>({key:String(n),label:String(n)})),String(value),()=>{
        const number = wagon.querySelector('.train-wagon-number');
        number.textContent = String(value);
        number.dataset.digits = String(value).length;
        wagon.setAttribute('aria-label','기차 칸 숫자 '+value+' · 채웠어요');
        wagon.classList.remove('train-wagon-empty','train-wagon-target');
        wagon.classList.add('train-wagon-filled');
        nextBlank++;
        if(nextBlank===blanks.length){
          prompt.textContent='기차 칸을 모두 채웠어!';
          win();
          return;
        }
        Park.narrate([Interaction.numberLine(value)]);
        feedback.textContent='좋아! 다음 빈칸도 채워 보자!';
        showTickets();
      });
    }

    const train = Interaction.countGroup(items,ctx,{
      label:'기차 칸',sequential:true,voiceNumber:n=>missing.has(items.indexOf(n))?undefined:n,
      draw(button,n,counted) {
        const index = items.indexOf(n);
        const blank = missing.has(index);
        const car = el('img','train-wagon-art');
        car.src = trainAsset('wagon-'+(blank?'cream':wagonColors[index%wagonColors.length]));
        car.alt = '';car.draggable = false;
        const number = el('span','train-wagon-number',blank?'?':counted?String(n):'…');
        number.dataset.digits = number.textContent.length;
        button.classList.add('train-wagon');
        button.classList.toggle('train-wagon-empty',blank);
        button.replaceChildren(car,number);
        button.setAttribute('aria-label',blank?'기차 칸 '+(index+1)+' · 빈칸':counted?'기차 칸 숫자 '+n:'기차 칸 '+(index+1)+' · 세기');
        wagons[index]=button;
      },
      onComplete() {
        prompt.hidden = false;
        feedback.textContent = '기차표에서 알맞은 숫자를 찾아 줘!';
        showTickets();
      },
    });
    train.classList.add('train-count');
    const engine = el('img','train-engine');
    engine.src = trainEngine();engine.alt = hero.name+'와 '+hero.pet+' 인형이 탄 기관차';engine.draggable=false;
    train.querySelector('.interaction-count-items').prepend(engine);
    train.querySelector('.interaction-status').setAttribute('role','status');
    board.dataset.trainStage=String(q.stage);
    board.dataset.trainItems=items.join(',');
    board.dataset.trainBlanks=blanks.join(',');
    board.dataset.trainAnswers=blanks.map(i=>items[i]).join(',');
    board.append(train,prompt);
  },
  review(q,el) {
    const ticket = el('div','learned-item train-review');
    ticket.setAttribute('aria-label',q.items.join(', '));
    ticket.textContent = q.items.join(' · ');
    return ticket;
  },
};
