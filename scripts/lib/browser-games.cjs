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
    const q = activity.deck().find(question => question.id === id);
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
async function completeGame(page, game, root = ROOT) {
  await ready(page);
  if (game.test.driver === 'custom') {
    await require(path.join(root, gameDirectory(game), game.test.file)).complete(page, game);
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
module.exports = { catalog, findGame, resultSelector, ready, battleAnswer, completeGame };
