'use strict';
const activity=Interaction.memory(EnglishActivity.create('animals',[
  ['Dog','🐶','강아지'],['Cat','🐱','고양이'],['Rabbit','🐰','토끼'],['Duck','🦆','오리'],['Bear','🐻','곰'],['Lion','🦁','사자'],['Elephant','🐘','코끼리'],['Monkey','🐵','원숭이'],
  ['Cow','🐄','소'],
  ['Pig','🐷','돼지'],
  ['Horse','🐴','말'],
  ['Sheep','🐑','양'],
  ['Goat','🐐','염소'],
  ['Chicken','🐔','닭'],
  ['Frog','🐸','개구리'],
  ['Fish','🐠','물고기'],
  ['Turtle','🐢','거북이'],
  ['Panda','🐼','판다'],
  ['Tiger','🐯','호랑이'],
  ['Giraffe','🦒','기린'],
  ['Zebra','🦓','얼룩말'],
  ['Fox','🦊','여우'],
  ['Wolf','🐺','늑대'],
  ['Deer','🦌','사슴'],
  ['Owl','🦉','부엉이'],
  ['Penguin','🐧','펭귄'],
  ['Seal','🦭','물범'],
  ['Whale','🐳','고래'],
  ['Dolphin','🐬','돌고래'],
  ['Kangaroo','🦘','캥거루'],
]),'animals');

activity.setup = ({main, settings}) => {
  const header = main.querySelector('header');
  if (CSS.supports('object-view-box', 'inset(0)')) {
    header.querySelector('.park-home img').src = 'tiles.png';
  }
  header.insertBefore(main.querySelector('.intro'), header.querySelector('.header-actions'));
  settings.querySelector('p').textContent = '영어 소리와 동물 그림을 한 장씩 짝지어 주세요. 소리를 끄면 영어와 한글 뜻이 보여요.';
};
activity.roundLabel = (completed, round) => {
  const size = activity.memorySize();
  return (completed === 5 ? size : round === 5 ? 5 : completed) + ' / ' + size;
};
const detail = q => ({id:q.id, label:q.word});
activity.storyDetail = (q, deck) => deck.length === 6 && q === deck[5] ? deck.slice(4).map(detail) : detail(q);
activity.penultimate = (root,q) => {
  const friend = root.querySelector('[data-detail-key="4"]');
  friend.dataset.item = q.id;
  friend.querySelector('[data-detail-label]').textContent = q.word;
  friend.classList.add('revealed');
};
activity.storyArt = () => '<div class="gate" aria-hidden="true"><i></i><i></i></div>' +
  Array.from({length:6}, (_, i) =>
    '<div class="zoo-friend scene-part" style="--index:' + i + '" data-reveal="' + Math.min(i+1,5) + '" data-detail-key="' + i + '">' +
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
