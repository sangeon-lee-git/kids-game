const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { createServer } = require('./serve.cjs');
const { readCatalog, gameDirectory } = require('./lib/catalog.cjs');
const { ready } = require('./lib/browser-games.cjs');

(async () => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port + '/kids-game/';
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce', serviceWorkers: 'block', viewport: { width: 1024, height: 768 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      window.calls = [];
      HTMLMediaElement.prototype.play = function () {
        if (Park.audioMode() === 'learning' && /\/(hangul|english|park\/count-)\b/.test(this.src)) {
          if (!this.src.includes('/f1/')) throw Error(this.src);
        }
        calls.push(this.src.split('/').slice(-2).join('/').split('.')[0]);
        queueMicrotask(() => this.onended?.());
        return Promise.resolve();
      };
      speechSynthesis.speak = u => { calls.push(u.text); queueMicrotask(() => u.onend?.()); };
    });
    const games = readCatalog().games;
    for (const game of games) {
      await page.goto(base + gameDirectory(game) + '/');
      await ready(page);
      assert.equal(await page.evaluate(() => Park.audioMode()), 'learning');
      const lines = await page.evaluate(() => calls);
      console.log(game.id, lines);
      if (game.area === 'hangul' && game.id !== 'pairs') {
        assert.ok(lines.length >= 1 && lines.length <= 2);
        assert.ok(lines.every(v => /^hangul\/[0-9-]+$/.test(v)));
      } else if (game.area === 'english') {
        assert.ok(lines.every(v => v.startsWith('english/')));
      } else assert.deepEqual(lines, []);
      if (game.id === 'detective') {
        await page.click('#listen');
        assert.ok(await page.evaluate(() => calls.includes('park/clues')));
      }
      if (game.engine !== 'lesson') {
        await page.click('#settings', { timeout: 4000 });
        assert.equal(await page.inputValue('#audioMode'), 'learning');
        await page.selectOption('#audioMode', 'effects');
        assert.ok(await page.isDisabled('#voicePreview'));
        await page.click('#apply', { timeout: 4000 });
        await ready(page);
        assert.equal(await page.evaluate(() => Park.audioMode()), 'effects');
        await page.evaluate(() => document.getElementById('listen')?.click());
        assert.deepEqual(await page.evaluate(() => calls), lines);
        if (game.id === 'rainbow-colors') assert.match(await page.textContent('.english-target'), / · /);
        await page.evaluate(() => localStorage.removeItem('kids-park.audioMode'));
      }
    }
    await page.goto(base);
    for (const mode of ['full', 'effects', 'mute', 'learning']) {
      await page.evaluate(() => document.getElementById('voiceOpen').click());
      await page.selectOption('#audioMode', mode);
      await page.click('#voiceSave');
      await page.reload();
      assert.equal(await page.evaluate(() => Park.audioMode()), mode);
      const lines = await page.evaluate(() => {
        Park.narrate([['retry',''], ['count-3',''], ['dog','','english']]);
        return new Promise(resolve => setTimeout(() => resolve(calls), 10));
      });
      const terms = ['park/count-3', 'english/dog'];
      assert.deepEqual(lines, mode === 'full' ? ['park/retry', ...terms] : mode === 'learning' ? terms : []);
      if (mode === 'mute') {
        await page.evaluate(() => document.getElementById('sound').click());
        assert.equal(await page.evaluate(() => Park.audioMode()), 'effects');
      }
    }
    assert.deepEqual(errors, []);
    console.log('Audio policy checks passed:', games.length);
  } finally {
    await browser.close();
    server.close();
  }
})();
