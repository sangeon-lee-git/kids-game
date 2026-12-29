const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {createServer} = require('./serve.cjs');
const {catalog, ready} = require('./lib/browser-games.cjs');
const {gameDirectory} = require('./lib/catalog.cjs');

async function answer({id,engine,interaction, correct}) {
  const all = selector => [...document.querySelectorAll(selector)];
  const pick = (buttons, test) => buttons.find(b => Boolean(test(b)) === correct).click();
  if (id === 'battle') return pick(all('#choices button'), b => b.textContent === deck[index].s);
  if (id === 'pairs') {
    const cards = all('#memoryGrid button');
    cards[0].click();
    const n = memoryCards.findIndex((card,i) => i && (card.pair === memoryCards[0].pair) === correct);
    return all('#memoryGrid button')[n].click();
  }
  if (engine === 'lesson') return pick(all('#answers button'), b => b.dataset.key === String(hintKey));
  const board = document.getElementById('board');
  if (interaction === 'memory-pairs') {
    const preview = document.getElementById('memoryPreview');
    if (preview.textContent === '준비됐어요') preview.click();
    const [first,...rest] = all('.interaction-card');
    first.click();
    return pick(rest, b => b.dataset.pair === first.dataset.pair);
  }
  if (id === 'pattern') {
    const path = board.dataset.route.split(',');
    const grid = document.querySelector('.interaction-grid');
    for (let i = path.indexOf(grid.dataset.position) + 1; i < path.length; i++) {
      const buttons = all('.interaction-cell:not(:disabled)');
      const next = buttons.find(b => b.dataset.cell === path[i]);
      const wrong = buttons.find(b => b.querySelector('img').src !== next.querySelector('img').src);
      if (correct || wrong) return (correct ? next : wrong).click();
      next.click();
    }
    throw Error('Expected a branching path');
  }
  if (id === 'tools') {
    const dest = Number(correct ? board.dataset.toolCell : board.dataset.wrongCells.split(',')[0]);
    const step = i => all('.interaction-cell')[i].click();
    step(4); step(dest < 3 ? 1 : 5); step(dest);
    if (correct) { step(dest < 3 ? 1 : 5); step(4); step(7); step(6); }
    return;
  }
  all('.interaction-count-item').forEach(b => b.click());
  const q = activity.deck().find(item => item.id === board.dataset.question);
  const key = board.dataset.trainAnswers?.split(',')[0] ?? board.dataset.correctKey ??
    (Array.isArray(q.answer) ? q.answer[0] : q.answer);
  pick(all('#choices button'), b => b.dataset.key === String(key));
}

(async () => {
  const server = createServer();
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const browser = await chromium.launch();
  const errors = [];
  try {
    const page = await browser.newPage({viewport:{width:1024,height:768},serviceWorkers:'block'});
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(4000);
    for (const game of catalog.games) {
      if (process.argv.length > 2 && !process.argv.slice(2).includes(game.id)) continue;
      console.log(game.id);
      await page.goto('http://127.0.0.1:'+server.address().port+'/kids-game/'+gameDirectory(game)+'/');
      await ready(page);
      for (const correct of [false,true]) {
        await page.evaluate(answer, {...game, correct});
        const frame = page.locator('.answer-effects[data-result="'+(correct?'correct':'retry')+'"] .answer-frame').first();
        await frame.waitFor({state:'visible'});
        assert.equal(await frame.evaluate(el => getComputedStyle(el).pointerEvents),'none');
        assert.equal(await frame.locator('b').textContent(), !correct ? '↻' : game.id === 'animal-listen' ? '🐾' : '✓');
        if (!correct) {
          await page.evaluate(() => document.getElementById('memoryRetry')?.click());
          if (game.id==='pairs') await page.waitForFunction(()=>!memoryLock);
          if (game.engine==='battle') await page.waitForSelector('body[data-phase="playing"]');
        }
      }
      await page.waitForSelector('.answer-effects',{state:'detached'});
      assert.deepEqual(errors, []);
    }
  } finally { await browser.close(); server.close(); }
})();
