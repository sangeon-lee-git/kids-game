'use strict';
const activity=Interaction.memory(EnglishActivity.create('animals',[
  ['Dog','🐶','강아지'],['Cat','🐱','고양이'],['Rabbit','🐰','토끼'],['Duck','🦆','오리'],['Bear','🐻','곰'],['Lion','🦁','사자'],['Elephant','🐘','코끼리'],['Monkey','🐵','원숭이'],
]),'animals');

activity.setup = ({main, settings}) => {
  const header = main.querySelector('header');
  if (CSS.supports('object-view-box', 'inset(0)')) {
    header.querySelector('.park-home img').src = 'tiles.png';
  }
  header.insertBefore(main.querySelector('.intro'), header.querySelector('.header-actions'));
  settings.querySelector('p').textContent = '영어 소리와 동물 그림을 한 장씩 짝지어 주세요. 소리를 끄면 영어와 한글 뜻이 보여요.';
};
activity.roundLabel = completed => completed + ' / 5';
activity.storyDetail = q => ({id:q.id, label:q.word});
activity.storyArt = () => '<div class="gate" aria-hidden="true"><i></i><i></i></div>' +
  Array.from({length:5}, (_, i) =>
    '<div class="zoo-friend scene-part" data-reveal="' + (i+1) + '" data-detail-key="' + i + '">' +
      '<span data-detail-label="' + i + '"></span></div>'
  ).join('');

const showMemory = activity.show;
activity.show = (q, ctx) => {
  showMemory(q, ctx);
  ctx.question?.('짝꿍을 찾아줘!', 'memory-match', 'battle');
};
const reviewAnimal = activity.review;
activity.review = (q, el) => {
  const button = reviewAnimal(q, el);
  button.dataset.item = q.id;
  button.setAttribute('aria-label', q.word + ' · ' + q.meaning + ' 다시 듣기');
  return button;
};
