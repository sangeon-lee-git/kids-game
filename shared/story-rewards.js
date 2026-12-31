'use strict';
const StoryRewards = (() => {
  let serial = 0;
  const svg = (content, id) => `<svg viewBox="0 0 600 220" aria-hidden="true" focusable="false"><defs><linearGradient id="${id}-sky" x2="0" y2="1"><stop stop-color="#b9e9fa"/><stop offset="1" stop-color="#fff6d8"/></linearGradient><linearGradient id="${id}-metal" x2="0" y2="1"><stop stop-color="#ffce66"/><stop offset="1" stop-color="#f08b44"/></linearGradient></defs><rect width="600" height="220" rx="24" fill="url(#${id}-sky)"/>${content}</svg>`;
  const cloud = (x, y, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})" fill="#fff" opacity=".8"><ellipse cx="0" cy="0" rx="35" ry="12"/><circle cx="-12" cy="-8" r="16"/><circle cx="10" cy="-12" r="20"/></g>`;
  const tree = (x, y, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M0 0v55" stroke="#85604a" stroke-width="10"/><circle cy="-6" r="25" fill="#59a878"/><circle cx="-19" cy="6" r="19" fill="#77bb86"/><circle cx="18" cy="4" r="20" fill="#42946e"/></g>`;
  const house = (x, y, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})"><rect x="-38" y="-30" width="76" height="64" rx="6" fill="#ffe9b0" stroke="#9a7559" stroke-width="3"/><path d="M-48-28 0-66 48-28Z" fill="#ed927c" stroke="#b26b5e" stroke-width="3"/><rect x="-10" y="2" width="20" height="32" rx="10" fill="#79aca1"/><rect x="-28" y="-18" width="15" height="15" rx="3" fill="#83cbe0"/><rect x="13" y="-18" width="15" height="15" rx="3" fill="#83cbe0"/></g>`;
  const flower = (x, y, color = '#e78baa') => `<g transform="translate(${x} ${y})"><path d="M0 0v15" stroke="#5a956c" stroke-width="3"/><path d="M0 9q-12-8-10 0M0 12q12-8 10 0" stroke="#5a956c" fill="none" stroke-width="3"/><circle r="8" fill="${color}"/><circle r="3" fill="#ffe39b"/></g>`;
  const rabbit = (x, y, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})"><ellipse cx="-9" cy="-29" rx="7" ry="22" fill="#fff9ee" stroke="#b8a393" stroke-width="2"/><ellipse cx="9" cy="-29" rx="7" ry="22" fill="#fff9ee" stroke="#b8a393" stroke-width="2"/><ellipse cy="25" rx="23" ry="28" fill="#fff9ee" stroke="#b8a393" stroke-width="2"/><circle r="24" fill="#fff9ee" stroke="#b8a393" stroke-width="2"/><g fill="#5b5353"><circle cx="-8" cy="-2" r="2.5"/><circle cx="8" cy="-2" r="2.5"/></g><path d="m-5 9 5 4 5-4" fill="none" stroke="#b88285" stroke-width="2"/><circle cx="-15" cy="6" r="4" fill="#f5b4b2"/><circle cx="15" cy="6" r="4" fill="#f5b4b2"/></g>`;
  const portrait = hero => `<image href="${hero.image}" x="-27" y="-52" width="54" height="76" preserveAspectRatio="xMidYMid meet"/>`;
  function robot(id) {
    return svg(`${cloud(90, 45)}${cloud(500, 55, .8)}<path d="M0 190Q140 150 300 190T600 185V220H0Z" fill="#d0e4b1"/><ellipse cx="300" cy="203" rx="100" ry="10" fill="#9ea77f" opacity=".25"/>
      <g class="robot-form" stroke="#5d6073" stroke-width="4" stroke-linejoin="round">
        <g class="robot-leg left"><rect x="267" y="134" width="26" height="54" rx="9" fill="#78a9bf"/><rect x="254" y="183" width="40" height="16" rx="7" fill="#526b87"/></g>
        <g class="robot-leg right"><rect x="307" y="134" width="26" height="54" rx="9" fill="#78a9bf"/><rect x="306" y="183" width="40" height="16" rx="7" fill="#526b87"/></g>
        <g class="robot-arm left"><rect x="222" y="84" width="27" height="62" rx="12" fill="url(#${id}-metal)"/><circle cx="235" cy="150" r="13" fill="#78a9bf"/></g>
        <g class="robot-arm right"><rect x="351" y="84" width="27" height="62" rx="12" fill="url(#${id}-metal)"/><circle cx="365" cy="150" r="13" fill="#78a9bf"/></g>
        <g class="robot-body"><rect x="248" y="78" width="104" height="70" rx="18" fill="url(#${id}-metal)"/><path d="M265 78 276 54H324L337 78" fill="#a9dfed"/><rect x="262" y="91" width="76" height="28" rx="8" fill="#77b9cf"/><path d="M273 98h20m9 0h24" stroke="#e7fbff" stroke-width="4"/><rect x="281" y="127" width="38" height="9" rx="4" fill="#ffe7a9" stroke="none"/></g>
        <g class="robot-wheel left"><circle cx="253" cy="145" r="18" fill="#536174"/><circle cx="253" cy="145" r="7" fill="#d5e5eb" stroke-width="2"/></g>
        <g class="robot-wheel right"><circle cx="347" cy="145" r="18" fill="#536174"/><circle cx="347" cy="145" r="7" fill="#d5e5eb" stroke-width="2"/></g>
        <g class="robot-face"><rect x="275" y="21" width="50" height="48" rx="15" fill="#ffe4a3"/><path d="M300 21V12"/><circle cx="300" cy="9" r="4" fill="#f28f76"/><circle cx="289" cy="42" r="4" fill="#506482" stroke="none"/><circle cx="311" cy="42" r="4" fill="#506482" stroke="none"/><path d="M290 54q10 9 20 0" fill="none" stroke-width="3"/></g>
      </g><g class="finish-spark" fill="#f4b25c"><path d="m190 55 4 10 10 4-10 4-4 10-4-10-10-4 10-4ZM410 90l4 10 10 4-10 4-4 10-4-10-10-4 10-4Z"/></g>`, id);
  }
  function puzzle(id) {
    const paths = ['M22 16H578V66H375q-15 25-30 0H200q-15-25-30 0H22Z', 'M22 66H170q15-25 30 0H345q15 25 30 0H578V115H400q-15 25-30 0H200q-15-25-30 0H22Z', 'M22 115H170q15-25 30 0H300V204H22Z', 'M300 115H370q15 25 30 0H578V204H420V165q-25-15 0-30H300Z', 'M300 135H420q-25 15 0 30V204H300Z'];
    const landscape = `<rect width="600" height="220" fill="#bce6f4"/>${cloud(90, 45)}${cloud(360, 35, .6)}<circle cx="510" cy="42" r="22" fill="#ffdc82"/><path d="M0 134Q130 50 300 131Q450 57 600 120V220H0" fill="#9ed295"/><path d="M0 173Q200 101 600 169V220H0" fill="#76b98a"/>${house(175, 166, .8)}${tree(485, 130, .9)}<path d="M315 220Q330 174 385 149" fill="none" stroke="#f4dfa5" stroke-width="25"/>${flower(353, 186)}${flower(380, 176, '#f7ca78')}${flower(322, 201, '#c2a6da')}`;
    return svg(`<defs>${paths.map((d, i) => `<clipPath id="${id}-piece-${i}"><path d="${d}"/></clipPath>`).join('')}</defs><rect x="14" y="8" width="572" height="204" rx="16" fill="#f5e8ca" stroke="#b8a781" stroke-width="3"/>${paths.map((d, i) => `<path class="puzzle-outline" d="${d}" fill="#e0d9c9" stroke="#a99f8a" stroke-width="2" stroke-dasharray="4 5"/><g class="puzzle-piece piece-${i + 1}" clip-path="url(#${id}-piece-${i})">${landscape}</g>`).join('')}<g class="butterfly finish-spark" transform="translate(400 78)"><ellipse cx="-9" cy="-5" rx="12" ry="16" fill="#dc9fc8"/><ellipse cx="9" cy="-5" rx="12" ry="16" fill="#f2ad8c"/><path d="M0-15V15" stroke="#78687b" stroke-width="4"/></g>`, id);
  }
  function journey(id, hero, rescue) {
    const landscape = `${cloud(80, 37, .7)}${cloud(340, 33, .75)}<circle cx="538" cy="38" r="21" fill="#ffe49c"/><path d="M0 140Q150 75 270 144Q400 70 600 130V220H0Z" fill="#bbd69c"/>${tree(240, 106, .65)}${tree(285, 115, .8)}${house(533, 129, .8)}${flower(117, 143)}${flower(152, 138, '#f4bc6a')}${flower(176, 152, '#c2a0ce')}`;
    const track = rescue ? `<path d="M40 184Q140 150 300 182T555 180" fill="none" stroke="#f5dfaf" stroke-width="25"/><path d="M145 160v51" stroke="#9bd6e4" stroke-width="43"/>${[150, 175, 198].map(x => `<ellipse cx="${x}" cy="183" rx="11" ry="7" fill="#a2aaa2"/>`).join('')}` : '<path d="M25 185H575" stroke="#c29f77" stroke-width="20" stroke-dasharray="5 9"/><path d="M25 176H575M25 194H575" stroke="#8b7f75" stroke-width="3"/><path d="M352 162Q392 75 432 162" fill="none" stroke="#e9a2a2" stroke-width="13"/><path d="M354 168Q392 90 430 168" fill="none" stroke="#f8d887" stroke-width="8"/>';
    const actor = rescue ? `<g class="traveller">${portrait(hero)}<g class="rescued-friend">${rabbit(42, -9, .6)}</g></g><g class="waiting-friend">${rabbit(147, 148, .6)}</g><g class="story-fog" fill="#faffff" opacity=".8"><ellipse cx="190" cy="104" rx="125" ry="35"/><ellipse cx="350" cy="120" rx="140" ry="36"/></g>` : `<g class="traveller"><rect x="-40" y="-50" width="54" height="45" rx="10" fill="#eaa06d" stroke="#8d685b" stroke-width="3"/><rect x="-38" y="-79" width="48" height="34" rx="8" fill="#79b2bd" stroke="#607e89" stroke-width="3"/><image href="${hero.image}" x="-36" y="-75" width="44" height="40" preserveAspectRatio="xMidYMid meet"/><path d="M-44-80H15" stroke="#f6ca77" stroke-width="9" stroke-linecap="round"/><rect x="12" y="-43" width="41" height="38" rx="8" fill="#eaa06d" stroke="#8d685b" stroke-width="3"/><path d="M35-45V-62" stroke="#607e89" stroke-width="12"/><circle cx="-25" cy="-4" r="11" fill="#526a7c"/><circle cx="27" cy="-4" r="11" fill="#526a7c"/><circle cx="-25" cy="-4" r="4" fill="#e3e5d9"/><circle cx="27" cy="-4" r="4" fill="#e3e5d9"/></g><g class="finish-spark">${rabbit(570, 158, .6)}</g>`;
    return svg(landscape + (rescue ? '' : house(38, 127, .5) + '<text x="38" y="107" text-anchor="middle" font-size="12" fill="#655240">역</text>') + track + actor, id);
  }
  function create(kind, hero, { total = 5, renderArt } = {}) {
    if (!Number.isInteger(total) || total < 1 || total > 5) throw new Error('Invalid story total');
    const theme = StoryRewardThemes[kind];
    if (!theme) throw new Error('Unknown story reward: ' + kind);
    theme.lines.forEach((line, i) => { if (SoheeLines[`story/${kind}-${i}`] !== line) throw new Error('Story narration mismatch: ' + kind + '-' + i); });
    const root = document.createElement('section');
    root.className = 'story-reward story-' + kind;
    root.setAttribute('aria-label', theme.title);
    const id = 'story-' + ++serial;
    root.innerHTML = `<div class="story-top"><strong>${theme.title}</strong><span class="story-count"></span></div><div class="story-art">${renderArt ? renderArt(hero) : StoryScenes.has(kind) ? StoryScenes.render(kind, hero, total) : kind === 'robot' ? robot(id) : kind === 'puzzle' ? puzzle(id) : journey(id, hero, kind === 'rescue')}</div><ol class="story-steps">${theme.icons.slice(0,total).map(icon => `<li aria-hidden="true">${icon}</li>`).join('')}</ol><p class="story-caption" role="status"></p>`;
    let completed = -1;
    let details = [];
    function update(value, detail) {
      if (!Number.isInteger(value) || value < 0 || value > total) throw new Error('Invalid story stage');
      if (value === 0) details = [];
      if (detail && value > 0) details[value - 1] = detail;
      completed = value;
      const n = Math.floor(value * 5 / total);
      root.dataset.completed = String(value);
      root.dataset.total = String(total);
      root.dataset.stage = String(n);
      root.classList.toggle('gentle', Park.read('battle.motion') === 'gentle');
      root.style.setProperty('--travel', (n === 0 ? 65 : [65, 105, 175, 285, 395, 505][n]) + 'px');
      root.style.setProperty('--mist', String(Math.max(0, (4 - n) / 5)));
      root.querySelector('.story-count').textContent = value + ' / ' + total;
      root.querySelector('.story-caption').textContent = theme.lines[n];
      [...root.querySelector('.story-steps').children].forEach((item, i) => item.classList.toggle('done', i < value));
      StoryScenes.update(root,n,value,details.flat());
    }
    function voice(value = completed) { const n = Math.floor(value * 5 / total); return [kind + '-' + n, theme.lines[n], 'story']; }
    function result() {
      const final = create(kind, hero, { total, renderArt });
      for (let n = 1; n <= total; n++) final.update(n, details[n - 1]);
      final.root.classList.add('story-finale');
      return final.root;
    }
    update(0);
    return { root, update, voice, result, theme };
  }
  return { create };
})();
