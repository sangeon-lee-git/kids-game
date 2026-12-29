'use strict';
const activity = {
  roundLabel: (completed, round) => (round + 1) + ' / 5',
  deck: () => Park.shuffled([[1, 1], [1, 2], [2, 2], [2, 3], [3, 1]].map(([a, b]) => ({
    id: '' + a + b, a, b, answer: a + b, label: a + ' + ' + b + ' = ' + (a + b),
    prompt: '별 ' + a + '개와 ' + b + '개를 합치면?', voice: 'combine-' + a + b,
  }))),
  show(q, { board, el, choices, isPlaying, win }) {
    const groups = el('div', 'combine-board');
    const sum = el('span', 'sum', '?');
    const rocket = el('div','rocket');
    const battery = el('span','charge');
    for (let i=0; i<5; i++) battery.append(el('i'));
    rocket.append(battery);
    const stage = document.querySelector('main .story-reward');
    function charge() {
      const level = Number(stage.dataset.stage);
      rocket.setAttribute('role','img');
      rocket.setAttribute('aria-label','로켓 에너지 ' + level + ' / 5');
      [...battery.children].forEach((part,i) => part.classList.toggle('lit',i<level));
      if (level === 5) rocket.classList.add('launch');
    }
    charge();
    let counted = 0;
    for (const [i, n] of [q.a, q.b].entries()) {
      if (i) groups.append(el('span', 'combine-plus', '+'));
      const group = el('div', 'star-group');
      group.style.setProperty('--stars', n);
      group.setAttribute('aria-label', (i + 1) + '번째 무리, 별 ' + n + '개');
      for (let j = 0; j < n; j++) {
        const tile = el('span', 'count-star');
        const button = el('button');
        button.type = 'button';
        button.append(el('span','clay-star'));
        button.setAttribute('aria-label', (i + 1) + '번째 무리의 ' + (j + 1) + '번째 별 세기');
        let wasCounted = false;
        button.onclick = () => {
          if (wasCounted || !isPlaying()) return;
          wasCounted = true;
          counted++;
          Park.narrate([Interaction.numberLine(counted)]);
          tile.classList.add('counted');
          button.append(el('small', '', counted));
          button.setAttribute('aria-label', '센 별 ' + counted);
          Park.tone([392 + counted * 70]);
        };
        tile.append(button);
        group.append(tile);
      }
      groups.append(group);
    }
    board.append(groups, sum, rocket);
    const other = Park.shuffled([1, 2, 3, 4, 5].filter(n => n !== q.answer)).slice(0, 2);
    choices([q.answer, ...other].map(n => ({ key: n, label: String(n) })), q.answer, () => {
      // Fly copies into the sum, leaving both quantities available to count.
      const dock = sum.getBoundingClientRect();
      groups.querySelectorAll('.count-star').forEach((star, index) => {
        const rect = star.getBoundingClientRect();
        const spark = el('span', 'clay-star spark-copy');
        spark.style.setProperty('--dx', (dock.x + dock.width/2 - rect.x - rect.width/2) + 'px');
        spark.style.setProperty('--dy', (dock.y + dock.height/2 - rect.y - rect.height/2) + 'px');
        spark.style.animationDelay = (index * 65) + 'ms';
        star.append(spark);
      });
      groups.classList.add('combined');
      sum.textContent = q.answer;
      win();
      charge();
    });
  },
};
