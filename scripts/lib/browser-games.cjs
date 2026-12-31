const assert = require('node:assert/strict');
const path = require('node:path');
const { ROOT, readCatalog, gameDirectory } = require('./catalog.cjs');
const catalog = readCatalog();
function findGame(id) {
  const game = catalog.games.find(game => game.id === id);
  assert.ok(game, `Unregistered browser test game: ${id}`);
  return game;
}
const resultSelector = game => game.engine === 'battle' ? '#battleResult[open]' : game.engine === 'lesson' ? '#victory' : '#result:not([hidden])';
async function ready(page) { await page.waitForFunction(() => !ParkCountdown.showing); }
async function battleAnswer(page, game) {
  game ||= findGame(await page.locator('body').getAttribute('data-game'));
  return page.evaluate(driver => {
    const id = document.getElementById('board').dataset.question;
    const q = (activity.currentDeck ?? activity.deck()).find(question => question.id === id);
    if (driver === 'battle-compare') {
      const buttons = [...document.querySelectorAll('#choices button')];
      const quantities = buttons.map(button => Number(button.getAttribute('aria-label').match(/\d+/)[0]));
      const desired = q.goal === 'more' ? Math.max(...quantities) : Math.min(...quantities);
      return buttons[quantities.indexOf(desired)].dataset.key;
    }
    if (driver === 'battle-steps') return q.answer[document.querySelectorAll('.word-slot.filled').length];
    return String(q.answer);
  }, game.test.driver);
}

async function interactionRound(page, game, partial = async () => {}) {
  await page.waitForSelector('body[data-phase="playing"]');
  const click = async selector => { await page.locator(selector).click(); if (!(await page.locator('#next').isVisible())) await partial(); };
  const choice = async key => { await click('#choices button[data-key="'+key+'"]'); };
  const question = () => page.evaluate(() => (activity.currentDeck ?? activity.deck()).find(q=>q.id===document.getElementById('board').dataset.question));
  if (game.interaction==='count-choice') {
    const buttons=page.locator('.interaction-count-item');
    for(let i=0;i<await buttons.count();i++){await buttons.nth(i).click();await partial();}
    if(game.id==='train'){
      const answers=(await page.locator('#board').getAttribute('data-train-answers')).split(',');
      const filled=await page.locator('.train-wagon-filled').count();
      for(const key of answers.slice(filled))await choice(key);
    } else {
      const key=game.id==='more-less'?await page.locator('#board').getAttribute('data-correct-key'):(await question()).answer;
      await choice(key);
    }
  } else if (game.interaction==='ordered-choice') {
    const q=await question();
    const filled=await page.locator('.word-slot.filled').count();
    for(const key of q.answer.slice(filled)) await choice(key);
  } else if (game.interaction==='memory-pairs') {
    const preview=page.locator('#memoryPreview');if(await preview.count()&&await preview.textContent()==='준비됐어요')await preview.click();
    const cards=page.locator('.interaction-card:not(.matched)');
    const double = await page.locator('.interaction-card').count() === 12 && await cards.count() === 4;
    const pair=await cards.first().getAttribute('data-pair');
    const indices=await cards.evaluateAll((buttons,pair)=>buttons.filter(b=>b.dataset.pair===pair).map(b=>b.dataset.cardIndex),pair);
    for(const index of indices)await click('.interaction-card[data-card-index="'+index+'"]');
    if(double) await interactionRound(page,game);
  } else if (game.interaction==='grid-navigation') {
    const map=page.locator('.interaction-grid');
    if(game.id==='pattern'){
      const path=(await page.locator('#board').getAttribute('data-route')).split(',');const i=path.indexOf(await map.getAttribute('data-position'));
      for(const cell of path.slice(i+1))await click('.interaction-cell[data-cell="'+cell+'"]');
    }else{
      for(let delivery=0;delivery<2;delivery++){
        const route=await page.evaluate(toolPath,true);
        for(const cell of route) await click('.interaction-cell[data-cell="'+cell+'"]');
        if(await page.locator('#next').isVisible())break;
      }
    }
  } else throw Error('Unknown interaction '+game.id);
  await page.waitForSelector('body[data-phase="between"]');
}

async function completeGame(page, game, root = ROOT) {
  await ready(page);
  if (game.test.driver === 'custom') {
    await require(path.join(root, gameDirectory(game), game.test.file)).complete(page, game);
  } else if (game.test.driver === 'interaction') {
    for(let round=0;round<5;round++){await interactionRound(page,game);await page.click('#next');}
  } else if (game.engine === 'battle') {
    for (let round = 0; round < 5; round++) {
      await page.waitForSelector('body[data-phase="playing"]');
      let steps = 0;
      while (await page.locator('body').getAttribute('data-phase') === 'playing') {
        assert.ok(++steps <= 20, `${game.id}: answer driver made no progress`);
        const key = await battleAnswer(page, game);
        await page.locator('#choices button').evaluateAll((buttons, key) => {
          const button = buttons.find(button => button.dataset.key === key);
          if (!button) throw new Error('Answer driver could not find choice ' + key);
          button.click();
        }, key);
      }
      await page.waitForSelector('body[data-phase="between"]');
      await page.click('#next');
    }
  } else if (game.test.driver === 'hangul-battle') {
    for (let round = 0; round < 5; round++) {
      await page.evaluate(() => [...document.querySelectorAll('#choices button')].find(button => button.textContent === deck[index].s).click());
      await page.waitForSelector('#next');
      await page.click('#next');
    }
  } else if (game.test.driver === 'hangul-pairs') {
    const pairs = await page.evaluate(() => [...new Set(memoryCards.map(card => card.pair))]);
    for (const pair of pairs) {
      const indices = await page.evaluate(pair => memoryCards.map((card, index) => card.pair === pair ? index : -1).filter(index => index >= 0), pair);
      for (const index of indices) await page.locator('#memoryGrid button').nth(index).click();
    }
  } else if (game.test.driver === 'lesson') {
    for (let round = 0; round < 5; round++) {
      let steps = 0;
      while (!(await page.locator('#next').isVisible())) {
        assert.ok(++steps <= 20, `${game.id}: answer driver made no progress`);
        await page.evaluate(() => [...document.querySelectorAll('#answers button')].find(button => button.dataset.key === String(hintKey)).click());
      }
      await page.click('#next');
    }
  } else throw new Error(`${game.id}: unimplemented test driver ${game.test.driver}`);
  await page.waitForSelector(resultSelector(game));
  assert.equal(await page.evaluate(id => localStorage.getItem('kids-park.clear.' + id), game.id), '1', `${game.id}: completion stamp`);
}
// Independent shortest path over the rendered grid, including obstacle tiles.
function toolPath(correct) {
  const board = document.getElementById('board');
  const w = Number(board.dataset.width);
  const start = Number(board.querySelector('.interaction-grid').dataset.position);
  const goal = Number(board.dataset.goalCell);
  const target = Number(board.dataset.toolCell);
  const wrong = board.dataset.wrongCells.split(',').map(Number);
  const rocks = [...board.querySelectorAll('.blocked')].map(b=>Number(b.dataset.cell));
  function route(from,to,avoid) {
    const queue = [[from]], seen = new Set([from,...avoid]);
    for(const path of queue) {
      const end=path.at(-1);
      if(end===to)return path.slice(1);
      for(let i=0;i<w*w;i++) {
        if(seen.has(i)||Math.abs(i%w-end%w)+Math.abs(Math.floor(i/w)-Math.floor(end/w))!==1)continue;
        seen.add(i);queue.push([...path,i]);
      }
    }
    throw Error('No path to '+to);
  }
  if(!correct)return route(start,wrong[0],[...rocks,...wrong.slice(1),goal,target]);
  return [...route(start,target,[...rocks,...wrong,goal]),...route(target,goal,[...rocks,...wrong])];
}
module.exports = { toolPath, catalog, findGame, resultSelector, ready, battleAnswer, completeGame, interactionRound };
