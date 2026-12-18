const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { createServer } = require('./serve.cjs');
const { findGame, completeGame, ready } = require('./lib/browser-games.cjs');

(async () => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}/kids-game/`;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 800 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    await page.addInitScript(() => localStorage.setItem('kids-park.sound', 'off'));
    const visit = async id => {
      await page.goto(base + `games/english/${id}/`);
      await ready(page);
    };
    await page.goto(base + 'index.html#english');
    await page.waitForSelector('.ticket');
    assert.equal(await page.locator('.area').count(), 5);
    assert.equal(await page.locator('.ticket').count(), 4);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await visit('alphabet-dino');
    for (const range of ['ABCDE', 'FGHIJ', 'KLMNO', 'PQRST', 'UVWXYZ']) {
      await page.click('#settings');
      await page.selectOption('#englishLetterRange', range);
      await page.selectOption('#englishChoiceCount', '2');
      await page.click('#apply');
      await ready(page);
      assert.equal(await page.locator('#choices button').count(), 2);
      assert.ok(await page.evaluate(range => activity.deck().every(q => range.includes(q.word)), range));
    }
    await completeGame(page, findGame('alphabet-dino'));
    assert.equal(await page.locator('.english-review').count(), 5);
    await visit('animal-listen');
    assert.match(await page.locator('.english-target small').textContent(), / · /);
    await page.evaluate(() => { window.spoken = []; Park.narrate = lines => window.spoken.push(...lines); });
    await page.click('#sound');
    assert.equal(await page.locator('.english-target small').count(), 0, 'listening hides the answer');
    await page.click('#listen');
    assert.ok(await page.evaluate(() => spoken.some(line => line[2] === 'english')));
    await page.click('#sound');
    assert.ok(await page.locator('.english-target small').isVisible());
    await completeGame(page, findGame('animal-listen'));
    const labels = await page.locator('#battleResult .story-finale [data-detail-label]').allTextContents();
    for (const label of labels) assert.ok(await page.locator('.english-review').filter({hasText:label}).count());
    await visit('rainbow-colors');
    assert.ok(await page.locator('.english-target .english-swatch').isVisible());
    await completeGame(page, findGame('rainbow-colors'));
    assert.equal(await page.locator('.english-review .english-swatch').count(), 5);
    await visit('word-flight');
    await page.evaluate(() => { window.spoken = []; Park.narrate = lines => window.spoken.push(...lines); });
    await page.locator('#choiceAudio button').first().click();
    assert.equal(await page.locator('.story-reward').getAttribute('data-stage'), '0');
    assert.ok(await page.evaluate(() => spoken.some(line => line[2] === 'english')));
    await completeGame(page, findGame('word-flight'));
    const home = await page.locator('#battleResult .park-home').boundingBox();
    assert.ok(home && home.y + home.height <= 800, 'result home button remains visible on the small screen');
    await page.locator('.english-review').first().click();
    assert.ok(await page.evaluate(() => spoken.at(-1)[2] === 'english'));
    await page.locator('#battleResult .park-home').click();
    await page.waitForURL(base + 'index.html#english');
    // The native voice path uses the language of each narration line.
    const device = await browser.newPage({ serviceWorkers: 'block' });
    await device.goto(base);
    const routed = await device.evaluate(() => {
      const result = [];
      Object.defineProperty(window, 'speechSynthesis', { value: {
        cancel() {}, getVoices: () => [{lang:'ko-KR',name:'Korean'}, {lang:'en-US',name:'English'}],
        speak(utterance) { result.push(utterance.lang); utterance.onend(); },
      }});
      window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
      Park.narrate([['dog','Dog','english'], ['retry','다시 해 보자.']], {voice:'device', preview:true});
      return result;
    });
    assert.deepEqual(routed, ['en-US','ko-KR']);
    console.log('English checks passed: fifth area, alphabet ranges and settings, listening, mute, color matching, word audio, learned results and language routing.');
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode=1; });
