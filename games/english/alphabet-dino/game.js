'use strict';
const activity=Interaction.memory(EnglishActivity.create('letters'),'letters');
activity.heroImage = id => '../../../shared/storybook/' + id + '.png';
activity.setup = ({main,story}) => {
  const header=main.querySelector('header');
  header.insertBefore(main.querySelector('.intro'),header.querySelector('.header-actions'));
  main.querySelector('.battle-question').after(story.root);
  main.querySelector('#settings').setAttribute('aria-label','보호자 설정');
};
activity.storyArt = () => `<div class="dino-hatch-scene" aria-hidden="true">
  <img class="dino-hatch-hero dino-hatch-jeongwon" src="../../../shared/storybook/jeongwon.png" alt="">
  <div class="dino-egg-wrap"><span class="dino-baby scene-part" data-reveal="5">🦕</span><svg class="dino-egg" viewBox="0 0 120 130" focusable="false" aria-hidden="true">
    <path class="dino-shell" d="M60 8C37 8 20 39 18 75c-2 28 15 43 42 43s44-15 42-43C100 39 83 8 60 8Z"/>
    <circle class="dino-spot" cx="39" cy="48" r="5"/><circle class="dino-spot" cx="77" cy="34" r="4"/><circle class="dino-spot" cx="82" cy="75" r="6"/><circle class="dino-spot" cx="43" cy="88" r="4"/>
    <g class="scene-part dino-spark" data-reveal="1"><path d="M60 2v-6M12 56l-6-3M109 51l7-3" stroke="#e4ae3d" stroke-width="4" stroke-linecap="round"/></g>
    <g class="scene-part" data-reveal="2"><path class="dino-crack dino-crack-small" d="m53 25 7 10-6 7 9 9"/></g>
    <g class="scene-part" data-reveal="3"><path class="dino-crack dino-crack-large" d="m59 11 2 15-9 7 8 9-7 10 9 8"/></g>
    <g class="scene-part" data-reveal="4"><circle cx="51" cy="73" r="3" fill="#573d2c"/><circle cx="69" cy="73" r="3" fill="#573d2c"/><path d="M54 82q6 6 12 0" fill="none" stroke="#573d2c" stroke-width="3" stroke-linecap="round"/></g>
  </svg><span class="dino-nest"></span></div>
  <img class="dino-hatch-hero dino-hatch-dogyeom" src="../../../shared/storybook/dogyeom.png" alt="">
</div>`;
activity.roundLabel = (completed,round) => {
  const pairs=completed===5?6:round===5?5:completed;
  return '알 '+completed+'/5'+(activity.memorySize()===6?' · 짝 '+pairs+'/6':'');
};
