const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { createServer, ROOT } = require('./serve.cjs');
const { answer } = require('./test-games.cjs');
const games = [['hangul','blocks'],['hangul','word-pieces'],['numbers','more-less'],['numbers','star-combine'],['inference','shadows'],['inference','story-order'],['thinking','tools'],['thinking','picture-pieces']];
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
        await page.waitForSelector('body[data-phase="playing"]');
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `overflow ${id} ${width}`);
        const boxes = await page.locator('#choices button').evaluateAll(buttons => buttons.map(b => ({ width: b.offsetWidth, height: b.offsetHeight })));
        assert.ok(boxes.every(box => box.width >= 44 && box.height >= 44), `small targets ${id} ${width}`);
        if ([390,1280].includes(width)) await page.screenshot({ path: path.join(folder, `${id}-${width}.png`), fullPage: true });
      }
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    for (const width of [390,1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(base + 'games/hangul/blocks/?hero=dogyeom');
      await page.waitForSelector('body[data-phase="playing"]');
      const key = await answer(page);
      await page.locator('#choices button').evaluateAll((buttons,key) => buttons.find(b => b.dataset.key === key).click(), key);
      await page.waitForTimeout(370);
      const contact = await page.evaluate(() => {
        const hero = document.getElementById('hero').getBoundingClientRect();
        const rival = document.getElementById('rival').getBoundingClientRect();
        const effect = document.getElementById('impact').getBoundingClientRect();
        return { gap: rival.left - hero.right, effectY: effect.top + effect.height / 2, rivalY: rival.top + rival.height / 2 };
      });
      assert.ok(Math.abs(contact.effectY - contact.rivalY) < 80, 'impact follows character height');
      assert.ok(contact.gap < 80 && contact.gap > -220, 'rush stays near rival');
      await page.screenshot({ path: path.join(folder, `attack-${width}.png`), fullPage: true });
    }
    console.log('Layout checks passed: eight games at 320, 390, 768 and 1280px; attack placement at two sizes.');
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
