const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createServer, ROOT } = require('./serve.cjs');
const lines = vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'shared/voice/sohee/lines.js'), 'utf8') + ';SoheeLines');
const records = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/voice-recordings.json')));
const key = Object.keys(lines)[0];
const id = 'sohee/' + key;
const storage = 'kids-park.voice-review.v1';
(async () => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}/kids-game/`;
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    // Track native audio instances to assert actual playback and overlap prevention.
    await context.addInitScript(() => {
      const NativeAudio = window.Audio;
      window.reviewAudio = [];
      window.Audio = function (url) { const audio = new NativeAudio(url); window.reviewAudio.push(audio); return audio; };
    });
    await page.goto(base + 'voice-review.html');
    await page.waitForSelector('.clip');
    assert.equal(await page.locator('.clip').count(), Object.keys(lines).length);
    assert.equal(await page.locator('.voice').count(), Object.keys(lines).length * 2);
    const first = page.locator('.clip').first();
    const sohee = first.locator('[data-speaker="sohee"]');
    const vivian = first.locator('[data-speaker="vivian"]');
    await sohee.locator('button').click();
    await page.waitForFunction(() => window.reviewAudio[0]?.currentTime > 0);
    await vivian.locator('button').click();
    await page.waitForFunction(() => window.reviewAudio[1]?.currentTime > 0);
    assert.equal(await page.evaluate(() => window.reviewAudio[0].paused), true);
    await page.click('#stop');
    assert.equal(await page.evaluate(() => window.reviewAudio.every(audio => audio.paused)), true);
    await sohee.locator('select').selectOption('fix');
    await sohee.locator('textarea').fill('첫 글자 발음을 다시 확인');
    await page.reload(); await page.waitForSelector('.clip');
    assert.equal(await sohee.locator('select').inputValue(), 'fix');
    assert.equal(await sohee.locator('textarea').inputValue(), '첫 글자 발음을 다시 확인');
    await page.fill('#search', key);
    const matches = Object.keys(lines).filter(candidate => candidate.includes(key));
    assert.deepEqual((await page.locator('.clip:visible').evaluateAll(cards =>
      cards.map(card => card.dataset.key))).sort(), matches.sort());
    await page.fill('#search', '없는 문장 000');
    assert.equal(await page.locator('.clip:visible').count(), 0);
    await page.fill('#search', '');
    for (const group of new Set(Object.keys(lines).map(key => key.split('/')[0]))) {
      await page.selectOption('#group', group);
      assert.equal(await page.locator('.clip:visible').count(), Object.keys(lines).filter(k => k.startsWith(group + '/')).length);
    }
    await page.selectOption('#group', ''); await page.selectOption('#filter', 'fix');
    assert.equal(await page.locator('.clip:visible').count(), 1);
    const downloadPromise = page.waitForEvent('download');
    await page.click('#export');
    const download = await downloadPromise;
    const exported = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
    assert.equal(exported.entries.length, Object.keys(lines).length * 2);
    const review = exported.entries.find(row => row.key === key && row.speaker === 'sohee');
    assert.equal(review.audio_sha256, records[id].audio_sha256);
    assert.equal(review.memo, '첫 글자 발음을 다시 확인');
    assert.equal(review.status, 'fix');
    for (const field of ['text', 'audio_sha256']) {
      await page.evaluate(({ storage, id, field }) => {
        const data = JSON.parse(localStorage.getItem(storage)); data[id][field] = 'previous version'; localStorage.setItem(storage, JSON.stringify(data));
      }, { storage, id, field });
      await page.reload(); await page.waitForSelector('.voice[data-status="stale"]');
      await sohee.locator('textarea').fill('메모 유지와 재점검');
      assert.equal(await sohee.getAttribute('data-status'), 'stale');
      await sohee.locator('select').selectOption('ok');
      assert.equal(await sohee.getAttribute('data-status'), 'ok');
    }
    await page.waitForSelector('#offlineStatus[data-state="ready"]', { timeout: 90000 });
    // Waiting for the controller through evaluate avoids promise predicates in browser polling.
    await page.evaluate(() => navigator.serviceWorker.controller ? true : new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true })));
    await context.setOffline(true);
    const f1 = await context.newPage();
    await f1.goto(base + 'voice-review.html?voice=f1');
    await f1.waitForSelector('[data-speaker="f1"]');
    assert.equal(await f1.locator('.voice').count(), Object.keys(require('../config/f1-learning.json')).length);
    await f1.locator('.voice button').first().click();
    await f1.waitForFunction(() => window.reviewAudio.at(-1)?.currentTime > 0);
    await f1.close();
    await page.reload(); await page.waitForSelector('.clip');
    await sohee.locator('button').click();
    await page.waitForFunction(() => window.reviewAudio[0]?.currentTime > 0);
    await page.click('#stop');
    assert.equal(await sohee.locator('select').inputValue(), 'ok');
    await page.selectOption('#group', 'english');
    const english = page.locator('.clip[data-key="english/dog"]');
    for (const speaker of ['sohee', 'vivian']) {
      await english.locator(`[data-speaker="${speaker}"] button`).click();
      await page.waitForFunction(() => window.reviewAudio.at(-1)?.currentTime > 0);
      await page.click('#stop');
    }
    for (const width of [320, 390, 1024]) {
      await page.setViewportSize({ width, height: 844 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'no horizontal overflow at ' + width);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    fs.mkdirSync(path.join(ROOT, '.tmp/screenshots'), { recursive: true });
    await page.screenshot({ path: path.join(ROOT, '.tmp/screenshots/voice-review-mobile.png') });
    await page.click('.park-home'); await page.waitForURL(base + 'index.html');
    await page.waitForSelector('.ticket');
    assert.deepEqual(errors, []);
    await context.close();

    const failureContext = await browser.newContext({ serviceWorkers: 'block' });
    const failure = await failureContext.newPage();
    await failure.route('**/*.ogg', route => route.abort());
    await failure.addInitScript(() => {
      Storage.prototype.setItem = function () { throw new Error('Storage unavailable'); };
    });
    await failure.goto(base + 'voice-review.html'); await failure.waitForSelector('.clip');
    await failure.locator('.voice button').first().click();
    await failure.waitForFunction(() => document.querySelector('.error').textContent.includes('재생하지 못했습니다'));
    await failure.locator('.voice select').first().selectOption('fix');
    assert.ok((await failure.locator('#saveStatus').textContent()).includes('저장하지 못했습니다'));
    assert.equal(await failure.locator('#export').isEnabled(), true);
    await failureContext.close();
    console.log(`Voice review passed: ${Object.keys(lines).length} scripts, both native voices, no overlap, persistence, filters, export, changed text/audio, offline playback, home, mobile, playback/storage errors.`);
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
