const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createServer, ROOT } = require('./serve.cjs');
const { catalog, battleAnswer, resultSelector, interactionRound } = require('./lib/browser-games.cjs');
const games = catalog.games.filter(game => game.reward && ['battle','lesson'].includes(game.engine));
const artState = page => page.locator('.story-reward:not(.story-finale) .story-art').evaluate(node => [...node.querySelectorAll('g, [data-reveal]')].map(part => [getComputedStyle(part).opacity, getComputedStyle(part).transform]));
async function ready(page, game) {
  await page.waitForFunction(() => !ParkCountdown.showing);
  if (game.engine === 'battle') await page.waitForSelector('body[data-phase="playing"]');
  else await page.waitForSelector('#answers button');
}
async function answer(page, game) {
  return game.engine === 'battle' ? battleAnswer(page, game) : page.evaluate(() => String(hintKey));
}
async function clickKey(page, game, key, duplicate = false) {
  await page.locator(game.engine === 'battle' ? '#choices button' : '#answers button').evaluateAll((buttons, { key, duplicate }) => {
    const button = buttons.find(b => b.dataset.key === key);
    button.click();
    if (duplicate) button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  }, { key, duplicate });
}
(async () => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}/kids-game/`;
  const browser = await chromium.launch();
  const shots = path.join(ROOT, '.tmp/screenshots'); fs.mkdirSync(shots, { recursive: true });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    await context.addInitScript(() => localStorage.setItem('kids-park.sound', 'off'));
    const page = await context.newPage();
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
    for (const hero of ['jeongwon', 'dogyeom']) for (const game of games) {
      await page.goto(base + `games/${game.area}/${game.id}/?hero=${hero}`); await ready(page, game);
      const stage = page.locator('.story-reward:not(.story-finale)');
      assert.equal(await stage.getAttribute('data-stage'), '0');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      if (game.engine === 'battle') assert.equal(await page.locator('#arena').isVisible(), false);
      await page.evaluate(() => { window.storySpoken = []; const narrate = Park.narrate; Park.narrate = (lines, options) => { window.storySpoken.push(...lines); narrate(lines, options); }; });
      for (let round = 0; round < 5; round++) {
        const before = await artState(page);
        let moves=0;
        if(game.test.driver==='interaction') {
          await interactionRound(page, game, async()=>{moves++;assert.equal(await stage.getAttribute('data-stage'),String(round),'partial interaction preserves stage');});
        } else {
        const correct = await answer(page, game);
        if (round === 0) {
          const choice = game.engine === 'battle' ? '#choices button' : '#answers button';
          const attempts = await page.evaluate(()=>activity.hintAfter ?? 2);
          for (let wrong = 0; wrong < attempts; wrong++) {
            const key = await page.locator(choice).evaluateAll((buttons, answer) => buttons.find(b => b.dataset.key !== answer).dataset.key, correct);
            await clickKey(page, game, key); await ready(page, game);
            assert.equal(await stage.getAttribute('data-stage'), '0');
          }
          assert.equal(await page.locator(choice + '.hint').getAttribute('data-key'), correct);
          assert.deepEqual(await artState(page), before, 'wrong answers preserve the scene');
        }
        while (!(await page.locator('#next').isVisible())) {
          assert.ok(++moves <= 5);
          await clickKey(page, game, await answer(page, game), game.id !== 'trail');
          if (!(await page.locator('#next').isVisible())) assert.equal(await stage.getAttribute('data-stage'), String(round), 'intermediate path moves do not finish a story stage');
        }
        }
        assert.equal(await stage.getAttribute('data-stage'), String(round + 1));
        assert.ok(await page.evaluate(key => window.storySpoken.some(line => line[0] === key && line[2] === 'story'), game.reward + '-' + (round + 1)), 'correct scene narration');
        assert.notDeepEqual(await artState(page), before, 'each answer visibly changes the illustration');
        assert.equal(await stage.locator('.story-steps .done').count(), round + 1);
        if (game.id === 'trail') assert.ok(moves >= 2, 'a complete path takes several moves');
        if (hero === 'jeongwon') {
          await page.evaluate(() => scrollTo(0, 0));
          await page.screenshot({ path: path.join(shots, `story-${game.reward}-${round + 1}.png`), fullPage: true });
        }
        await page.locator('#next').evaluate(button => { button.click(); button.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
      }
      await page.waitForSelector(resultSelector(game));
      const result = page.locator(resultSelector(game));
      assert.equal(await result.locator('.story-finale[data-stage="5"]').count(), 1);
      assert.equal(await result.locator('.result-stars,.victory-stars').count(), 0);
      if (['count', 'detective', 'basket'].includes(game.id)) {
        assert.equal(await result.locator('.story-learned li').count(), 5);
      }
      assert.equal(await page.evaluate(id => Park.read('clear.' + id), game.id), '1');
      assert.ok(!(await result.textContent()).includes('별 다섯'));
      assert.equal(await page.evaluate(() => window.storySpoken.some(line => ['right', 'win'].includes(line[0]))), false, 'no star reward narration');
      if (hero === 'jeongwon') await page.screenshot({ path: path.join(shots, `story-${game.reward}-final.png`), fullPage: true });
      await page.click('#again'); await ready(page, game);
      assert.equal(await stage.getAttribute('data-stage'), '0');
      assert.equal(await page.locator('.story-finale').count(), 0);
      const spoken = await page.evaluate(kind => {
        const calls = [], old = Park.narrate;
        Park.narrate = lines => calls.push(...lines);
        document.getElementById('listen').click();
        Park.narrate = old;
        return calls;
      }, game.reward);
      assert.ok(spoken.length > 0);
      assert.ok(spoken.every(line => line[0] !== 'win' && line[0] !== 'right'));
      for (const width of [320, 768, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, game.id + ' overflow ' + width);
      }
      await page.setViewportSize({ width: 390, height: 844 });
      await page.click('header .park-home'); await page.waitForURL(base + 'index.html#' + game.area);
      console.log('STORY PASS', hero, game.id);
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const robot = games.find(game => game.reward === 'robot');
    await page.goto(base + 'games/hangul/blocks/'); await ready(page, robot);
    await interactionRound(page, robot);
    assert.equal(await page.locator('#next').isEnabled(), true, 'animation never blocks next');
    await page.click('#settings'); await page.selectOption('#motionSelect', 'gentle'); await page.click('#apply'); await ready(page, robot);
    assert.equal(await page.locator('.story-reward').getAttribute('data-stage'), '0');
    const parts = page.locator('.workshop .robot-body');
    assert.equal(await page.locator('.workshop .robot-body.revealed').count(), 1);
    assert.deepEqual(await parts.evaluateAll(nodes => nodes.map(node => getComputedStyle(node).transitionDuration)), Array(6).fill('0s'));
    assert.deepEqual(errors, []);
    await context.close();
    console.log('Story rewards passed: both heroes, five visual stages, mistakes, hints, duplicate clicks, path substeps, finale, restart, narration, home, reduced motion and responsive layouts.');
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
