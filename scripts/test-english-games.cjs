const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { createServer } = require('./serve.cjs');
const { findGame, completeGame, interactionRound, ready } = require('./lib/browser-games.cjs');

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
    assert.equal(await page.locator('#memoryPreview').textContent(),'준비됐어요');
    assert.equal(await page.locator('.interaction-card.open').count(),4);
    assert.match(await page.locator('#question').textContent(),/같은 대문자/);
    await page.locator('#memoryPreview').click();
    assert.equal(await page.locator('.interaction-card.open').count(),0);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    for (const range of ['ABCDE', 'FGHIJ', 'KLMNO', 'PQRST', 'UVWXYZ']) {
      await page.click('#settings');
      await page.selectOption('#englishLetterRange', range);
      await page.click('#apply');
      await ready(page);
      assert.equal(await page.locator('.interaction-card').count(), 4);
      assert.ok(await page.evaluate(range => activity.deck().every(q => range.includes(q.word)), range));
    }
    await page.click('#settings');
    await page.selectOption('#englishLetterLevel','standard');
    await page.click('#apply');
    await ready(page);
    assert.match(await page.locator('#question').textContent(),/같은 대문자/);
    assert.equal(await page.locator('.interaction-card.open').count(),0);
    await page.click('#settings');
    await page.selectOption('#englishLetterLevel','challenge');
    await page.click('#apply');
    await ready(page);
    assert.match(await page.locator('#question').textContent(),/작은 글자/);
    const firstCard=page.locator('.interaction-card').first();
    const pair=await firstCard.getAttribute('data-pair');
    const upper=await page.evaluate(id=>activity.deck().find(q=>q.id===id).word,pair);
    const firstSide=await firstCard.getAttribute('data-side');
    await firstCard.click();assert.equal(await firstCard.textContent(),firstSide==='0'?upper:upper.toLowerCase());
    const secondCard=page.locator(`.interaction-card[data-pair="${pair}"]:not([data-side="${firstSide}"])`);
    await secondCard.click();assert.equal(await secondCard.textContent(),firstSide==='0'?upper.toLowerCase():upper);
    assert.equal(await page.locator('.interaction-card.matched').count(),2);
    await page.click('#next');
    for(let round=1;round<5;round++){await interactionRound(page,findGame('alphabet-dino'));await page.click('#next');}
    await page.waitForSelector('#battleResult[open]');
    assert.equal(await page.locator('.english-review').count(), 6);
    assert.match(await page.locator('.english-review').first().textContent(),/[A-Z] · [a-z]/);
    await visit('animal-listen');
    await page.evaluate(() => { window.spoken = []; Park.narrate = lines => window.spoken.push(...lines); });
    await page.click('#sound');
    const audioCard=page.locator('.interaction-card[data-side="0"]').first();
    await audioCard.click();assert.equal(await audioCard.textContent(),'🔊');
    await audioCard.click();assert.ok(await page.evaluate(()=>spoken.some(line=>line[2]==='english')));
    await page.click('#sound');assert.match(await audioCard.textContent(),/ · /);
    await page.click('#memoryReset');
    await completeGame(page, findGame('animal-listen'));
    const labels = await page.locator('#battleResult .story-finale .revealed [data-detail-label]').allTextContents();
    const joined = await page.locator('#battleResult .zoo-friend.revealed').evaluateAll(items => items.map(item => item.dataset.item));
    assert.equal(new Set(joined).size, 5);
    assert.deepEqual(joined, labels.map(label => label.toLowerCase()));
    assert.deepEqual(await page.locator('#learned .english-review').evaluateAll(items => items.map(item => item.dataset.item)), joined);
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
