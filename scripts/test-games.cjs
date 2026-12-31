const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createServer, ROOT } = require('./serve.cjs');
const { catalog, battleAnswer, interactionRound, findGame } = require('./lib/browser-games.cjs');
const { areaCount } = require('./lib/catalog.cjs');
const games = catalog.games.filter(game => game.engine === 'battle' && game.test.driver !== 'custom').map(game => [game.area, game.id]);
const output = path.join(ROOT, '.tmp/screenshots');
fs.mkdirSync(output, { recursive: true });
let checks = 0;
const check = (value, message) => { assert.ok(value, message); checks++; };
const playing = page => page.waitForSelector('body[data-phase="playing"]');
const answer = battleAnswer;
async function wrongUntilHint(page, correct) {
  const before = await page.locator('#rivalMeter').getAttribute('aria-valuenow');
  const q = await page.locator('#board').getAttribute('data-question');
  const attempts = await page.evaluate(()=>activity.hintAfter ?? 2);
  for (let i = 0; i < attempts; i++) {
    const key = await page.locator('#choices button').evaluateAll((buttons, correct) => buttons.find(b => b.dataset.key !== correct).dataset.key, correct);
    await page.locator('#choices button').evaluateAll((buttons, key) => buttons.find(b => b.dataset.key === key).click(), key);
    await playing(page);
  }
  check(await page.locator('#rivalMeter').getAttribute('aria-valuenow') === before, 'wrong answers preserve energy');
  check(await page.locator('#board').getAttribute('data-question') === q, 'wrong answers preserve question');
  check(await page.locator('#choices .hint').getAttribute('data-key') === correct, 'hint names the correct choice');
}
async function clickAnswer(page, key) {
  await page.locator('#choices button').evaluateAll((buttons, key) => {
    const b = buttons.find(b => b.dataset.key === key);
    b.click(); b.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  }, key);
}
async function complete(page, id, mistakes = true) {
  const game=findGame(id);if(game.test.driver==='interaction'){for(let i=0;i<5;i++){await interactionRound(page,game);await page.click('#next');}return;}
  for (let round = 0; round < 5; round++) {
    await playing(page);
    let key = await answer(page);
    if (round === 0 && mistakes) await wrongUntilHint(page, key);
    await clickAnswer(page, key);
    if (catalog.games.find(game => game.id === id).test.driver === 'battle-steps') {
      check(await page.locator('#rivalMeter').getAttribute('aria-valuenow') === String((5 - round) * 20), 'first letter never completes the word');
      check(await page.locator('.word-slot.filled').count() === 1, 'one letter fills one slot');
      key = await answer(page);
      if (round === 0 && mistakes) await wrongUntilHint(page, key);
      await clickAnswer(page, key);
    }
    check(await page.locator('.story-reward:not(.story-finale)').getAttribute('data-stage') === String(round + 1), 'each complete answer advances the story once');
    await page.waitForSelector('body[data-phase="between"]');
    check(await page.locator('#rivalMeter').getAttribute('aria-valuenow') === String((4 - round) * 20), 'one completed question per correct answer');
    await page.click('#next');
  }
  await page.waitForSelector('#battleResult[open]');
  check(await page.locator('#learned .learned-item').count() === 5, 'five learned results');
  check(await page.evaluate(id => localStorage.getItem('kids-park.clear.' + id), id) === '1', 'completion stamp saved');
}
if (require.main === module) (async () => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}/kids-game/`;
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    await context.addInitScript(() => localStorage.setItem('kids-park.sound', 'off'));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
    for (const hero of ['jeongwon', 'dogyeom']) for (const [area, id] of games) {
      await page.goto(base + `games/${area}/${id}/?hero=${hero}`);
      await playing(page);
      check(await page.locator('#heroName').textContent() === (hero === 'jeongwon' ? '정원이' : '도겸이'), 'selected hero');
      check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'mobile has no horizontal overflow: ' + id);
      if (hero === 'jeongwon') await page.screenshot({ path: path.join(output, id + '-mobile.png'), fullPage: true });
      if (id === 'star-combine') {
        const star = page.locator('.count-star button').first();
        await star.click(); await star.click();
        check(await page.locator('.count-star.counted').count() === 1, 'stars count once');
        check(await page.locator('#rivalMeter').getAttribute('aria-valuenow') === '100', 'counting alone does not finish a question');
      }
      await complete(page, id);
      check((await page.locator('.result-hero').getAttribute('src')).includes(hero), 'result hero');
      await page.click('#again');
      await playing(page);
      check(await page.locator('#rivalMeter').getAttribute('aria-valuenow') === '100', 'restart resets energy');
      check(await page.locator('#choices .hint').count() === 0, 'restart resets hint');
      await page.click('header .park-home');
      check(new URL(page.url()).hash === '#' + area, 'return to same area');
      check(await page.locator('.ticket').count() === areaCount(catalog, area), 'registered games per area');
      check((await page.locator('#badgeCount').textContent()).includes('/ ' + catalog.games.length), 'registered total stamps');
      console.log('PASS', hero, id);
    }
    await page.setViewportSize({ width: 1280, height: 900 });
    for (const [area, id] of games) {
      await page.goto(base + `games/${area}/${id}/?hero=dogyeom`);
      await playing(page);
      check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'desktop has no overflow');
      await page.screenshot({ path: path.join(output, id + '-desktop.png'), fullPage: true });
    }
    await page.click('#settings');
    await page.selectOption('#audioMode', 'full');
    await page.selectOption('#voiceSelect', 'vivian');
    await page.selectOption('#motionSelect', 'gentle');
    await page.click('#apply');
    await playing(page);
    check(await page.evaluate(() => localStorage.getItem('kids-park.voice')) === 'vivian', 'voice setting saved');
    check(await page.locator('#arena').evaluate(e => e.classList.contains('gentle')), 'gentle setting applied');
    check(await page.locator('#hero').evaluate(e => getComputedStyle(e).animationName) === 'none', 'gentle animation stopped');
    check(errors.length === 0, 'no browser errors: ' + errors.join('\n'));
    await context.close();

    const action = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
    await action.addInitScript(() => localStorage.setItem('kids-park.sound', 'off'));
    const actionPage = await action.newPage();
    await actionPage.goto(base + 'games/numbers/more-less/?hero=jeongwon');
    await playing(actionPage);
    await interactionRound(actionPage,findGame('more-less'));
    check(await actionPage.locator('.story-reward').getAttribute('data-stage') === '1', 'full motion advances the balloon');
    await actionPage.screenshot({ path: path.join(output, 'attack-desktop.png') });
    await actionPage.click('#settings');
    await actionPage.click('#apply');
    await playing(actionPage);
    check(await actionPage.locator('#rivalMeter').getAttribute('aria-valuenow') === '100', 'settings during story transition clears old timers');
    await complete(actionPage, 'more-less', true);
    await action.close();
    console.log(`Gameplay checks passed: ${checks}. Screenshots: ${output}`);
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
module.exports = { answer, complete };
