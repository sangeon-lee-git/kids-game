const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const { createServer, ROOT } = require('./serve.cjs');
const { complete } = require('./test-games.cjs');
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const read = file => fs.readFileSync(path.join(ROOT, file));
let checks = 0;
const check = (value, message) => { assert.ok(value, message); checks++; };
const games = [['hangul','blocks'],['hangul','word-pieces'],['numbers','more-less'],['numbers','star-combine'],['inference','shadows'],['inference','story-order'],['thinking','tools'],['thinking','picture-pieces']];
(async () => {
  const overrides = new Map();
  const server = createServer(overrides);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}/kids-game/`;
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    await context.addInitScript(() => localStorage.setItem('kids-park.sound', 'off'));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base);
    await page.waitForSelector('#offlineStatus[data-state="ready"]', { timeout: 90000 });
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
    check(scope === base, 'service worker limited to application subpath');
    const count = await page.evaluate(async () => {
      const names = await caches.keys();
      return (await (await caches.open(names.find(name => name.startsWith('kids-park:')))).keys()).length;
    });
    check(count > 250, 'full game and voice set cached');
    await page.screenshot({ path: path.join(ROOT, '.tmp/screenshots/lobby-pwa-mobile.png'), fullPage: true });
    await context.setOffline(true);
    await page.reload();
    await page.waitForSelector('.ticket');
    check(await page.locator('.ticket').count() === 4, 'offline lobby loads');
    for (const [area, id] of games) {
      await page.goto(base + `games/${area}/${id}/?hero=dogyeom`);
      await page.waitForSelector('body[data-phase="playing"]');
      check(await page.locator('#heroName').textContent() === '도겸이', 'offline hero query retained');
      await complete(page, id, false);
      await page.locator('#battleResult .park-home').click();
      await page.waitForURL(base + 'index.html#' + area);
      check(await page.locator('.ticket').count() === 4, 'offline battle result returns to same area');
      console.log('OFFLINE PASS', id);
    }
    const legacy = [['hangul','battle'],['hangul','pairs'],['numbers','count'],['numbers','train'],['inference','pattern'],['inference','detective'],['thinking','basket'],['thinking','trail']];
    for (const [area,id] of legacy) {
      await page.goto(base + `games/${area}/${id}/?hero=jeongwon`);
      await page.waitForFunction(() => !ParkCountdown.showing);
      if (id === 'battle') {
        for (let i = 0; i < 5; i++) {
          await page.evaluate(() => [...document.querySelectorAll('#choices button')].find(b => b.textContent === deck[index].s).click());
          await page.waitForSelector('#next');
          await page.click('#next');
        }
        await page.waitForSelector('#result:not([hidden])');
      } else if (id === 'pairs') {
        const pairs = await page.evaluate(() => [...new Set(memoryCards.map(card => card.pair))]);
        for (const pair of pairs) {
          const indices = await page.evaluate(pair => memoryCards.map((card,index) => card.pair === pair ? index : -1).filter(index => index >= 0), pair);
          for (const index of indices) await page.locator('#memoryGrid button').nth(index).click();
        }
        await page.waitForSelector('#result:not([hidden])');
      } else {
        for (let turn = 0; turn < 5; turn++) {
          while (!(await page.locator('#next').isVisible())) {
            await page.evaluate(() => [...document.querySelectorAll('#answers button')].find(button => button.dataset.key === String(hintKey)).click());
          }
          await page.click('#next');
        }
        await page.waitForSelector('#victory');
      }
      check(await page.evaluate(id => localStorage.getItem('kids-park.clear.' + id), id) === '1', 'legacy completion works offline');
      const exit = page.locator(id === 'battle' || id === 'pairs' ? '#result .park-home' : '#victory .park-home');
      check(await exit.locator('img').evaluate(img => img.complete && img.naturalWidth > 0), 'offline home picture loaded');
      await exit.click();
      await page.waitForURL(base + 'index.html#' + area);
      check(await page.locator('.ticket').count() === 4, 'offline legacy result returns to same area');
      console.log('OFFLINE PASS', id);
    }
    check(await page.evaluate(async () => {
      for (const speaker of ['sohee','vivian']) {
        const response = await fetch(Park.url('shared/voice/' + speaker + '/battle/story-balloon.ogg?v=voices3'));
        if (!response.ok || (await response.arrayBuffer()).byteLength < 1000) return false;
      }
      return true;
    }), 'both narration voices available offline, including query strings');
    await page.goto(base + 'games/numbers/star-combine/?hero=dogyeom');
    await page.waitForSelector('body[data-phase="playing"]');
    const routed = await page.evaluate(() => {
      const calls = [];
      const OriginalAudio = window.Audio;
      window.Audio = class { constructor(url) { calls.push(url); } pause() {} play() { return Promise.resolve(); } };
      Park.write('sound', 'on');
      Park.write('voice', 'device');
      Park.narrate([['combine-11', '한 개와 한 개를 합치면?', 'battle']]);
      Park.hush();
      Park.write('sound', 'off');
      window.Audio = OriginalAudio;
      return calls;
    });
    check(routed.length === 1 && routed[0].includes('/sohee/battle/'), 'offline device voice falls back to saved Sohee');
    await page.goto(base + 'unknown-page/');
    check((await page.locator('h1').textContent()).includes('놀이공원'), 'offline unknown route has a useful fallback');
    await page.goto(base);
    await page.waitForSelector('.ticket');
    check((await page.locator('#badgeCount').textContent()).includes('16 / 16'), 'all sixteen completion stamps retained offline');

    await context.setOffline(false);
    const manifestContext = vm.createContext({});
    vm.runInContext(read('precache-manifest.js').toString() + ';globalThis.release=PARK_OFFLINE;', manifestContext);
    const release = JSON.parse(JSON.stringify(manifestContext.release));
    const bad = JSON.parse(JSON.stringify(release));
    bad.version += '-bad';
    bad.assets[0].sha256 = '0'.repeat(64);
    overrides.set('precache-manifest.js', 'const PARK_OFFLINE = ' + JSON.stringify(bad) + ';');
    const updateResult = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      const done = new Promise(resolve => reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        worker.addEventListener('statechange', () => { if (worker.state === 'redundant') resolve('rejected'); });
      }, { once: true }));
      await reg.update();
      return done;
    });
    check(updateResult === 'rejected', 'release with mismatched asset is rejected');
    check(await page.evaluate(async () => (await caches.keys()).filter(key => key.endsWith('-bad')).length) === 0, 'failed release cache removed');
    await context.setOffline(true);
    await page.reload();
    await page.waitForSelector('.ticket');
    check(await page.locator('.ticket').count() === 4, 'failed update preserves complete offline release');
    await context.setOffline(false);

    const next = JSON.parse(JSON.stringify(release));
    const updatedIndex = read('index.html').toString().replace('</head>', '<meta name="pwa-test-release" content="verified-update-fixture"></head>');
    next.version += '-next';
    next.assets.find(asset => asset.path === 'index.html').sha256 = hash(updatedIndex);
    overrides.set('index.html', updatedIndex);
    overrides.set('precache-manifest.js', 'const PARK_OFFLINE = ' + JSON.stringify(next) + ';');
    await page.evaluate(async () => { await (await navigator.serviceWorker.ready).update(); });
    await page.waitForFunction(async () => Boolean((await navigator.serviceWorker.ready).waiting), { timeout: 90000 });
    check(!(await page.evaluate(async () => (await (await fetch('index.html')).text()).includes('verified-update-fixture'))), 'active release never mixes updated HTML');
    const other = await context.newPage();
    await other.goto(base + 'games/numbers/train/');
    await page.click('#refreshApp');
    await page.waitForSelector('#offlineStatus[data-state="update"]');
    check(await page.evaluate(async () => Boolean((await navigator.serviceWorker.ready).waiting)), 'update waits while another game tab is open');
    await other.close();
    await page.evaluate(async () => { await caches.open('unrelated-app'); });
    await page.click('#refreshApp');
    await page.waitForFunction(() => document.documentElement.outerHTML.includes('verified-update-fixture'));
    const names = await page.evaluate(() => caches.keys());
    check(names.includes('unrelated-app'), 'activation leaves other applications caches intact');
    check(names.filter(key => key.startsWith('kids-park:')).length === 1 && names.some(key => key.endsWith('-next')), 'only complete new release retained');
    check((await page.locator('#badgeCount').textContent()).includes('16 / 16'), 'update preserves completion stamps');
    await context.setOffline(true);
    await page.reload();
    await page.waitForSelector('.ticket');
    check((await page.content()).includes('verified-update-fixture'), 'updated release works offline');
    check(errors.length === 0, 'no page errors: ' + errors.join('\n'));
    await context.close();
    console.log(`PWA checks passed: ${checks}; all 16 games completed offline; failed and successful updates verified.`);
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
