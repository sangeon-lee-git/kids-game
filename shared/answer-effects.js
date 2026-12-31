'use strict';

// Element to celebrate, retry cue, motif, timbre, success and retry envelopes.
const AnswerEffects = (() => {
  const themes = {
    blocks: ['.letter-goal', '.word-slot.empty', 'block', 'triangle', [460,740], [300]],
    'word-pieces': ['.word-slots', '.word-slot.empty', 'underline', 'triangle', [540,810], [340]],
    battle: ['#arena', '#arena', 'pixel'],
    pairs: ['', '', 'heart', 'triangle', [620,930], [390,310]],
    'more-less': ['.compare-count-panel', '.compare-count-panel', 'star', 'sine', [820,1230], [630,510]],
    'star-combine': ['.star-group', '.star-group', 'merge', 'sine', [610,915], [380]],
    count: ['.count-star', '.count-star', 'star', 'sine', [580,730,870], [285]],
    train: ['.train-wagon-filled', '.train-wagon-empty:not(.train-wagon-filled)', 'steam', 'sine', [780,875], [260,235]],
    shadows: ['', '', 'spark', 'triangle', [385,770], [350,280]],
    'story-order': ['.page-right', '.book', 'page', 'triangle', [340,510], [270]],
    pattern: ['.interaction-cell.current', '.interaction-cell.current', 'petal', 'sine', [470,705], [310,260]],
    detective: ['.clue-icons', '.clue-tile', 'paw', 'sine', [980,1470], [368]],
    tools: ['.scene-card', '.scene-card', 'block', 'triangle', [395,790], [245]],
    'picture-pieces': ['.puzzle-grid', '.active-target', 'spark', 'triangle', [525,700], [330]],
    basket: ['.basket-caption', '.sample-row', 'merge', 'sine', [450,900], [295]],
    trail: ['.path-cell:has(img)', '.path-cell:has(img)', 'foot', 'triangle', [340,440], [220]],
    'alphabet-dino': ['', '', 'shell', 'triangle', [735,980], [375,320]],
    'animal-listen': ['', '', 'paw', 'sine', [560,840], [320,250]],
    'rainbow-colors': ['.english-target', '.english-target', 'rainbow', 'sine', [690,1035], [440]],
    'word-flight': ['.english-target', '.english-target', 'flight', 'triangle', [480,720], [255]]
  };
  const marks = {
    block:'◆', heart:'♥', star:'★', merge:'★', steam:'○', spark:'✦', page:'▱',
    petal:'✿', paw:'🐾', foot:'👣', shell:'✧', pixel:'✦', flight:'✈'
  };
  let timer, layer;
  function clear() {
    clearTimeout(timer);
    layer?.remove();
    layer = null;
  }
  function show(correct, cards) {
    clear();
    const id = document.body.dataset.game;
    const [hit, retry, motif, type, good, bad] = themes[id] || ['#board','#board','spark','sine',[660,880],[330]];
    // Forest combat already has frame-synchronised sound.
    if (type) Park.tone(correct ? good : bad, { type, effect: motif, correct });
    let targets = cards || [...document.querySelectorAll(correct ? hit : retry)];
    if (correct && id === 'blocks' && document.querySelector('.assembly .empty')) {
      targets = [[...document.querySelectorAll('.assembly .filled')].at(-1)];
    }
    if (correct && id === 'story-order' && !targets[0]?.classList.contains('complete')) targets = [document.querySelector('.page-left')];
    if (!correct && id === 'shadows' && targets[0]?.dataset.side !== '0') targets = [...targets].reverse();
    if (correct && id === 'more-less') targets = [targets[document.getElementById('board').dataset.correctKey === 'left' ? 0 : 1]];
    if (!correct && ['blocks','word-pieces','train'].includes(id)) targets = targets.slice(0,1);
    if (!targets[0]) targets = [document.getElementById('board') || document.body];
    layer = document.createElement('div');
    layer.className = 'answer-effects';
    layer.dataset.result = correct ? 'correct' : 'retry';
    layer.dataset.motif = motif;
    layer.setAttribute('aria-hidden', 'true');
    const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches || Park.read('battle.motion') === 'gentle';
    layer.classList.toggle('still', quiet);
    for (const [index, target] of targets.entries()) {
      const rect = target.getBoundingClientRect();
      const frame = document.createElement('div');
      if (!correct && motif === 'page') {
        rect.x += rect.width * .44;
        rect.y += rect.height * .38;
        rect.width *= .12;
        rect.height *= .2;
      }
      frame.className = 'answer-frame';
      Object.assign(frame.style, {left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});
      if (!index || cards) {
        const badge = document.createElement('b');
        // Zoo cards already carry their own painted check.
        badge.textContent = !correct ? '↻' : id === 'animal-listen' ? '🐾' : '✓';
        frame.append(badge);
      }
      if (correct && !quiet && marks[motif]) {
        const count = motif === 'flight' ? 1 : targets.length > 2 ? 2 : 5;
        for (let i=0; i<count; i++) {
          const p = document.createElement('i');
          p.textContent = marks[motif];
          p.style.setProperty('--spread', (i-(count-1)/2)*17+'px');
          p.style.left = (i+1)*100/(count+1)+'%';
          frame.append(p);
        }
      }
      layer.append(frame);
    }
    document.body.append(layer);
    timer = setTimeout(clear, 720);
  }
  for (const event of ['pagehide','park:leave','resize','scroll']) window.addEventListener(event, clear);
  document.addEventListener('click', e => {
    if (e.target.closest('#next,#again,#settings,#apply,#memoryRetry,#memoryReset,#memoryHint,#home')) clear();
  }, true);
  return {show, clear};
})();
