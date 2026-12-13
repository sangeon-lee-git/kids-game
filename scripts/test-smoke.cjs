const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, areaCount } = require('./lib/catalog.cjs');
const { catalog, completeGame, resultSelector } = require('./lib/browser-games.cjs');
const { createServer } = require('./serve.cjs');
(async () => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}/kids-game/`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
  await page.addInitScript(() => localStorage.setItem('kids-park.sound', 'off'));
  try {
    await page.goto(base);
    const heroes = await page.evaluate(() => Object.keys(Park.characters));
    for (const hero of heroes) for (const game of catalog.games) {
      await page.goto(base + 'index.html#' + game.area);
      await page.evaluate(id => localStorage.removeItem('kids-park.clear.' + id), game.id);
      await page.locator(`.ticket[data-game="${game.id}"]`).click();
      await page.locator('.hero-choice.' + hero).click();
      await page.waitForSelector('body[data-game="' + game.id + '"]');
      assert.equal(await page.evaluate(() => Park.hero), hero);
      await completeGame(page, game);
      await page.locator(resultSelector(game) + ' .park-home').click();
      await page.waitForURL(base + 'index.html#' + game.area);
      assert.equal(await page.locator('.ticket').count(), areaCount(catalog, game.area));
      assert.ok((await page.locator('#badgeCount').textContent()).includes('/ ' + catalog.games.length));
      console.log('SMOKE PASS', hero, game.id);
    }
    assert.deepEqual(errors, []);
    console.log(`Smoke passed: ${catalog.games.length} registered games × ${heroes.length} heroes; completion, stamps and home return.`);
  } catch (error) {
    const folder = path.join(ROOT, '.tmp/screenshots');
    fs.mkdirSync(folder, { recursive: true });
    await page.screenshot({ path: path.join(folder, 'smoke-failure.png'), fullPage: true }).catch(() => {});
    throw error;
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
