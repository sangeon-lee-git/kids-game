const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { createServer, ROOT } = require('./serve.cjs');
const { answer } = require('./test-games.cjs');
const { catalog } = require('./lib/browser-games.cjs');
const games = catalog.games.map(game => [game.area, game.id]);
(async () => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}/kids-game/`;
  const browser = await chromium.launch();
  const folder = path.join(ROOT, '.tmp/screenshots');
  fs.mkdirSync(folder, { recursive: true });
  try {
    const page = await browser.newPage({ serviceWorkers: 'block', reducedMotion: 'reduce' });
    await page.addInitScript(() => localStorage.setItem('kids-park.sound', 'off'));
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: width < 700 ? 844 : 900 });
      for (const [area,id] of games) {
        await page.goto(base + `games/${area}/${id}/?hero=dogyeom`);
        await page.waitForFunction(() => !ParkCountdown.showing);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `overflow ${id} ${width}`);
        const boxes = await page.locator('#choices button, #answers button, #memoryGrid button, .interaction-card, .interaction-count-item, .interaction-cell').evaluateAll(buttons => buttons.map(b => ({ width: b.offsetWidth, height: b.offsetHeight })));
        assert.ok(boxes.every(box => box.width >= 44 && box.height >= 44), `small targets ${id} ${width}`);
        if ([390,1280].includes(width)) await page.screenshot({ path: path.join(folder, `${id}-${width}.png`), fullPage: true });
      }
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    for (const width of [390,1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(base + 'games/numbers/more-less/?hero=dogyeom');
      await page.waitForSelector('body[data-phase="playing"]');
      await require('./lib/browser-games.cjs').interactionRound(page,require('./lib/browser-games.cjs').findGame('more-less'));
      await page.waitForTimeout(370);
      const illustration = await page.locator('.story-art').boundingBox();
      assert.ok(illustration.width > 250 && illustration.x >= 0 && illustration.x + illustration.width <= width, 'story fits viewport');
      assert.equal(await page.locator('.story-reward').getAttribute('data-stage'), '1');
      await page.screenshot({ path: path.join(folder, `attack-${width}.png`), fullPage: true });
    }
    console.log(`Layout checks passed: ${games.length} games at 320, 390, 768 and 1280px; animated story placement at two sizes.`);
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
