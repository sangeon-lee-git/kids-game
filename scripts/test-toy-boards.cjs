const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { createServer } = require('./serve.cjs');
const { ready, interactionRound, findGame } = require('./lib/browser-games.cjs');

(async () => {
  const server = createServer();
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ serviceWorkers:'block' });
    page.setDefaultTimeout(5500);
    const errors = [];
    page.on('response', res => {if (res.status() >= 400) errors.push(res.url());});
    page.on('pageerror', err => errors.push(err.message));
    await page.addInitScript(() => {
      window.spoken = [];
      const original = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        window.spoken.push(this.src);
        return original.call(this);
      };
    });
    const base = 'http://127.0.0.1:' + server.address().port + '/kids-game/';
    for (const [width,height,hero] of [[1024,768,'jeongwon'],[390,844,'dogyeom']]) {
      await page.setViewportSize({width,height});
      await page.emulateMedia({reducedMotion:width===390?'reduce':'no-preference'});
      for (const id of ['picture-pieces','star-combine']) {
        const game = findGame(id);
        await page.goto(base+'games/'+game.area+'/'+id+'/?hero='+hero);
        await ready(page);
        await page.click('#settings');
        await page.click('#settingsClose');
        for (let round=0; round<5; round++) {
          await page.waitForSelector('body[data-phase=playing]');
          const q = await page.evaluate(() => (activity.currentDeck ?? activity.deck()).find(x=>x.id===document.getElementById('board').dataset.question));
          const box = await page.locator('header .park-home').boundingBox();
          assert.ok(box.width >= 64 && box.height >= 64);
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          if (id==='picture-pieces') {
            assert.equal(await page.locator('.puzzle-cell.empty').count(),2);
            assert.equal(await page.locator('.active-target').count(),1);
            const size = await page.locator('.choice .paint').first().boundingBox();
            assert.ok(Math.abs(size.width/size.height-1)<.10);
            await interactionRound(page, game);
            assert.equal(await page.locator('.complete .paint').count(),4);
            assert.equal(await page.locator('.dot.done').count(),round+1);
          } else {
            const stars = page.locator('.count-star button');
            assert.equal(await stars.count(),q.answer);
            await stars.first().click();
            await stars.first().click();
            assert.equal(await page.locator('.counted').count(),1);
            assert.ok(await page.evaluate(()=>spoken.some(src=>src.includes('/f1/park/count-1.ogg'))));
            assert.equal(await page.locator('.charge .lit').count(),round);
            await page.click('#choices button[data-key="'+q.answer+'"]');
            assert.equal(await page.textContent('.sum'),String(q.answer));
            assert.equal(await page.locator('.charge .lit').count(),round+1);
            assert.equal(await page.locator('.launch').count(),Number(round===4));
            if (round===4) {
              const animation = await page.locator('.rocket').evaluate(el=>getComputedStyle(el).animationName);
              assert.equal(animation,width===390?'none':'launch');
            }
          }
          await page.click('#next');
        }
        await page.waitForSelector('#battleResult[open]');
        await page.click('#again');
        await ready(page);
        assert.equal(await page.locator('.dot.done,.charge .lit').count(),0);
        await page.click('header .park-home img');
        await page.waitForURL(base+'index.html#'+game.area);
        console.log('PASS',id,width,hero);
      }
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); server.close(); }
})();