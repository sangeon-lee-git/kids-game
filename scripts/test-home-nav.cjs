const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { createServer, ROOT } = require('./serve.cjs');
const { answer } = require('./test-games.cjs');
const { readCatalog, areaCount } = require('./lib/catalog.cjs');
const catalog = readCatalog();

(async () => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}/kids-game/`;
  const browser = await chromium.launch();
  const screenshots = path.join(ROOT, '.tmp/screenshots');
  fs.mkdirSync(screenshots, { recursive: true });
  try {
    const page = await browser.newPage({ serviceWorkers: 'block', reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      localStorage.setItem('kids-park.sound', 'off');
      localStorage.setItem('kids-park.voice', 'vivian');
      localStorage.setItem('kids-park.clear.blocks', '1');
    });
    await page.goto(base);
    const ids = process.argv.slice(2);
    const games = await page.evaluate(ids => Park.games.filter(g => !ids.length || ids.includes(g.id)).map(({ id, area }) => ({ id, area })), ids);
    if (ids.length) assert.equal(games.length, ids.length);
    async function returned(area) {
      await page.waitForURL(base + 'index.html#' + area);
      await page.waitForSelector('.ticket');
      assert.equal(await page.locator('.ticket').count(), areaCount(catalog, area));
      assert.deepEqual(await page.evaluate(() => ['sound', 'voice', 'clear.blocks'].map(key => localStorage.getItem('kids-park.' + key))), ['off', 'vivian', '1']);
    }
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      for (const { id, area } of games) {
        await page.goto(base + `games/${area}/${id}/?hero=dogyeom`);
        await page.waitForFunction(() => !ParkCountdown.showing);
        const home = page.locator('header .park-home');
        assert.equal(await home.count(), 1);
        assert.equal(await home.getAttribute('href'), base + 'index.html#' + area);
        const geometry = await home.evaluate(link => {
          const rect = link.getBoundingClientRect();
          const header = link.closest('header').getBoundingClientRect();
          const other = link.nextElementSibling?.getBoundingClientRect();
          const image = link.querySelector('img');
          return { width: rect.width, height: rect.height, x: rect.x, y: rect.y,
            inside: rect.top >= header.top && rect.bottom <= header.bottom,
            overlap: other && rect.right > other.left && rect.left < other.right && rect.bottom > other.top && rect.top < other.bottom,
            image: image.complete && image.naturalWidth > 0,
            overflow: document.documentElement.scrollWidth > innerWidth };
        });
        assert.ok(geometry.width >= 64 && geometry.height >= 64, `${id}: target size`);
        assert.ok(geometry.inside && !geometry.overlap && !geometry.overflow && geometry.image, `${id}/${width}: ${JSON.stringify(geometry)}`);
        assert.ok(geometry.x < width / 2, `${id}: left side`);
        await home.focus();
        assert.equal(await home.evaluate(el => getComputedStyle(el).outlineStyle), 'solid');
        if (['battle', 'blocks', 'count'].includes(id)) await page.screenshot({ path: path.join(screenshots, `home-${id}-${width}.png`), fullPage: true });
        if (width === 320) {
          // Illustrated headers can paint the house directly on the link's background.
          const icon = home.locator('img');
          if (await icon.isVisible()) await icon.click();
          else await home.click();
        }
        else await page.keyboard.press('Enter');
        await returned(area);
      }
    }
    // Start-screen cancel must remain available before gameplay begins.
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width: 320, height: 900 });
    for (const { id, area } of games) {
      await page.goto(base + `games/${area}/${id}/`);
      const cancel = page.locator('.scene-curtain[open] .park-home');
      await cancel.waitFor();
      const box = await cancel.boundingBox();
      assert.ok(box.x < 80 && box.width >= 64 && box.height >= 64);
      if (id === 'blocks') await page.screenshot({ path: path.join(screenshots, 'home-countdown.png') });
      await cancel.locator('span').click();
      await returned(area);
    }
    // Exit during a story transition, including by pressing the button's outer padding.
    await page.goto(base + 'games/hangul/blocks/');
    await page.waitForSelector('body[data-phase="playing"]');
    let stoppedBeforeNavigation = false;
    let audioClosed = false;
    await page.exposeFunction('reportAudioClosed', () => { audioClosed = true; });
    await page.route(base + 'index.html', async route => {
      stoppedBeforeNavigation = audioClosed;
      await route.continue();
    });
    await page.evaluate(() => {
      const originalClose = AudioContext.prototype.close;
      AudioContext.prototype.close = function () {
        window.reportAudioClosed();
        return originalClose.call(this);
      };
      Park.write('sound', 'on');
      Park.tone([523, 659, 784, 1046]);
      Park.write('sound', 'off');
    });
    await require('./lib/browser-games.cjs').interactionRound(page, require('./lib/browser-games.cjs').findGame('blocks'));
    assert.equal(await page.locator('body').getAttribute('data-phase'), 'between');
    const home = page.locator('header .park-home');
    const box = await home.boundingBox();
    await page.mouse.move(box.x + 10, box.y + 10);
    await page.mouse.down();
    assert.notEqual(await home.evaluate(el => getComputedStyle(el).transform), 'none');
    await page.screenshot({ path: path.join(screenshots, 'home-pressed.png') });
    await page.mouse.up();
    await returned('hangul');
    assert.ok(stoppedBeforeNavigation, 'scheduled effects stop before waiting for the lobby response');
    assert.deepEqual(errors, []);
    console.log(`Home navigation passed: ${games.length} headers at 320/1280px and countdown exits; picture/text/keyboard/edge activation, story transition exit and saved preferences.`);
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
