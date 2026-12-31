const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const { createServer, ROOT } = require('./serve.cjs');
const { catalog, completeGame, resultSelector } = require('./lib/browser-games.cjs');
const { areaCount } = require('./lib/catalog.cjs');
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const read = file => fs.readFileSync(path.join(ROOT, file));
let checks = 0;
const check = (value, message) => { assert.ok(value, message); checks++; };
const games = catalog.games;
(async () => {
  const overrides = new Map();
  const server = createServer(overrides);
  const requests = [];
  server.on('request', request => requests.push(new URL(request.url, 'http://test').pathname));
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
    check(count === vm.runInNewContext(read('precache-manifest.js').toString() + ';PARK_OFFLINE.assets.length') + 1, 'every release file and completion marker cached');
    await page.screenshot({ path: path.join(ROOT, '.tmp/screenshots/lobby-pwa-mobile.png'), fullPage: true });
    await context.setOffline(true);
    await page.reload();
    await page.waitForSelector('.ticket');
    check(await page.locator('.ticket').count() === areaCount(catalog, 'hangul'), 'offline lobby loads');
    for (const game of games) {
      const { area, id } = game;
      await page.goto(base + `games/${area}/${id}/?hero=dogyeom`);
      check(await page.evaluate(() => Park.hero) === 'dogyeom', 'offline hero query retained');
      if (id === 'pattern' || id === 'train') {
        await page.waitForSelector('body[data-phase="playing"]');
        await page.evaluate(() => document.fonts.ready);
        check(await page.evaluate(() => ['Gamja Flower','Gowun Dodum'].every(name=>[...document.fonts].some(font=>font.family.replaceAll('"','')===name&&font.status==='loaded'))), id+' shared local fonts load offline');
        const art=id==='pattern'?'.interaction-grid img':'.train-engine,.train-wagon-art,.train-journey-backdrop,.train-journey-marker img';
        check(await page.locator(art).evaluateAll(async (images,min)=>{await Promise.all(images.map(image=>image.decode()));return images.length>=min&&images.every(image=>image.naturalWidth>0);},id==='pattern'?13:7), id+' artwork loads offline');
      }
      await completeGame(page, game);
      if (['picture-pieces','star-combine','story-order','blocks'].includes(id)) {
        if(id==='story-order' || id==='blocks'){
          check(await page.evaluate(async id=>{
            const files=id==='blocks' ? ['words.png',...bank.slice(6).map(q=>'words/'+q.id+'.webp')]
              : topics.map(t=>'stories/'+t.id+'.webp');
            for(const file of files){
              const img=new Image();
              img.src=file;
              await img.decode();
              if(file.endsWith('.webp') && (img.naturalHeight!==320 || img.naturalWidth!==(id==='blocks'?320:1280)))return false;
            }
            return files.length===(id==='blocks'?31:30);
          },id),id+' complete artwork decodes offline');
        }
        if(id==='picture-pieces') {
          check(await page.evaluate(async()=>{
            const files=['tiles.png',...pictures.slice(5).map(([key])=>'art/'+key+'.webp')];
            for(const file of files) {
              const img=new Image();
              img.src=file;
              await img.decode();
              if(file!=='tiles.png' && (img.naturalWidth!==768 || img.naturalHeight!==768)) return false;
            }
            return files.length===20;
          }), 'all 24 puzzles decode offline');
        }
        for(const level of ['easy','challenge']) {
          await page.evaluate(({id,level})=>Park.write(id+'.level',level),{id,level});
          await page.reload();
          await completeGame(page,game);
          check(await page.evaluate(()=>activity.level())===level,id+' '+level+' offline');
        }
      }
      if(['animal-listen','battle','alphabet-dino'].includes(id)){
        if(id!=='alphabet-dino'){
          check(await page.evaluate(async id=>{
            const files=id==='animal-listen'?['friends.png','friends-0.webp','friends-1.webp']:
              ['../blocks/words.png',...forestWords.filter(q=>!['mo','gu','bu'].includes(q.art)).map(q=>'../blocks/words/'+q.art+'.webp')];
            for(const src of files){
              const img=new Image();
              img.src=src;
              await img.decode();
            }
            return files.length===(id==='battle'?20:3);
          },id),id+' all artwork decodes offline');
        }
        const extra=id==='alphabet-dino'?['standard','challenge']:['easy','challenge'];
        for(const nextLevel of extra){
          await page.evaluate(({id,nextLevel})=>{
            if(id==='battle'){
              Park.write('battle.mode','word');
              Park.write('battle.level',nextLevel);
            }else if(id==='alphabet-dino'){
              Park.write('english.letters','ABCDEFGHIJKLMNOPQRSTUVWXYZ');
              Park.write('english.letters.level',nextLevel);
            }else Park.write('english.animals.level',nextLevel);
          },{id,nextLevel});
          await page.reload();
          await completeGame(page,game);
          if(id==='battle')check(await page.evaluate(()=>level)===nextLevel,'forest '+nextLevel+' offline');
          else check(await page.locator('#learned .english-review').count()===(nextLevel==='challenge'?6:5),id+' '+nextLevel+' offline');
        }
      }
      const exit = page.locator(resultSelector(game) + ' .park-home');
      check(await exit.locator('img').evaluate(img => img.complete && img.naturalWidth > 0), 'offline home picture loaded');
      await exit.click();
      await page.waitForURL(base + 'index.html#' + area);
      check(await page.locator('.ticket').count() === areaCount(catalog, area), 'offline result returns to same area');
      console.log('OFFLINE PASS', id);
    }
    check(await page.evaluate(async () => {
      const bank = await (await fetch(Park.url('config/f1-learning.json'))).json();
      const ctx = new AudioContext();
      for (const id of Object.keys(bank)) {
        const response = await fetch(Park.url('shared/voice/' + id + '.ogg?v=voices3'));
        const clip = await ctx.decodeAudioData(await response.arrayBuffer());
        if (clip.duration < 0.25 || clip.duration > (id.startsWith('f1/tools/') ? 9 : 4)) throw Error(id);
      }
      await ctx.close();
      for (const speaker of ['sohee','vivian']) {
        for (const key of ['battle/story-balloon', ...Park.games.map(game => game.reward).filter(Boolean).map(kind => 'story/' + kind + '-5'), ...Object.keys(SoheeLines).filter(key => key.startsWith('english/') || key.startsWith('park/count-') || key.startsWith('battle/train-') || key.startsWith('battle/combine-') || key.startsWith('battle/order-') || key.startsWith('battle/blocks-') || key.startsWith('hangul/match-') || key.startsWith('hangul/word-'))]) {
          const response = await fetch(Park.url('shared/voice/' + speaker + '/' + key + '.ogg?v=voices3'));
          if (!response.ok || (await response.arrayBuffer()).byteLength < 1000) return false;
        }
      }
      return true;
    }), 'both narration voices available offline, including query strings');
    await page.goto(base + 'games/numbers/star-combine/?hero=dogyeom');
    await page.waitForSelector('body[data-phase="playing"]');
    // Chromium can report online after a service-worker navigation even though requests are blocked. Reapply emulation on the destination page.
    await context.setOffline(false);
    await context.setOffline(true);
    await page.waitForFunction(() => !navigator.onLine);
    const routed = await page.evaluate(() => {
      const calls = [];
      const OriginalAudio = window.Audio;
      window.Audio = class { constructor(url) { calls.push(url); } pause() {} play() { return Promise.resolve(); } };
      Park.write('sound', 'on');
      Park.write('voice', 'device');
      Park.narrate([['combine-11', '한 개와 한 개를 합치면?', 'battle']]);
      Park.hush();
      Park.narrate([['count-3', '셋', 'park']]);
      Park.hush();
      Park.write('audioMode', 'full');
      Park.narrate([['combine-11', '한 개와 한 개를 합치면?', 'battle']]);
      Park.hush();
      Park.narrate([['dog', 'Dog', 'english']]);
      Park.hush();
      Park.write('sound', 'off');
      Park.write('audioMode', 'learning');
      window.Audio = OriginalAudio;
      return calls;
    });
    check(routed.length === 3 && routed[0].includes('/f1/park/count-3.') && routed[1].includes('/sohee/battle/') && routed[2].includes('/sohee/english/'), 'offline device voice falls back to saved Korean and English recordings: ' + JSON.stringify(routed));
    await page.goto(base + 'unknown-page/');
    check((await page.locator('h1').textContent()).includes('놀이공원'), 'offline unknown route has a useful fallback');
    await page.goto(base);
    await page.waitForSelector('.ticket');
    check((await page.locator('#badgeCount').textContent()).includes(games.length + ' / ' + games.length), 'all registered completion stamps retained offline');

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
    check(await page.locator('.ticket').count() === areaCount(catalog, 'hangul'), 'failed update preserves complete offline release');
    await context.setOffline(false);

    const next = JSON.parse(JSON.stringify(release));
    const updatedIndex = read('index.html').toString().replace('</head>', '<meta name="pwa-test-release" content="verified-update-fixture"></head>');
    next.version += '-next';
    next.assets.find(asset => asset.path === 'index.html').sha256 = hash(updatedIndex);
    await page.evaluate(async () => {
      const name = (await caches.keys()).find(name => name.startsWith('kids-park:'));
      await (await caches.open(name)).put(Park.url('shared/icons/icon-192.png'), new Response('damaged cached icon'));
    });
    requests.length = 0;
    overrides.set('index.html', updatedIndex);
    overrides.set('precache-manifest.js', 'const PARK_OFFLINE = ' + JSON.stringify(next) + ';');
    await page.evaluate(async () => { await (await navigator.serviceWorker.ready).update(); });
    const deadline = Date.now() + 90000;
    let updateReady = false;
    while (!updateReady && Date.now() < deadline) {
      updateReady = await page.evaluate(async version => {
        const worker = (await navigator.serviceWorker.ready).waiting;
        if (!worker) return false;
        return new Promise(resolve => {
          const channel = new MessageChannel();
          const timer = setTimeout(() => { channel.port1.close(); resolve(false); }, 1000);
          channel.port1.onmessage = event => { clearTimeout(timer); channel.port1.close(); resolve(event.data.ready && event.data.version === version); };
          worker.postMessage({ type: 'PARK_STATUS' }, [channel.port2]);
        });
      }, next.version);
      if (!updateReady) await new Promise(resolve => setTimeout(resolve, 100));
    }
    check(updateReady, 'target release finished saving before measuring downloads');
    const assetPaths = new Set(next.assets.map(asset => '/kids-game/' + asset.path));
    const downloaded = requests.filter(url => assetPaths.has(url));
    check(downloaded.includes('/kids-game/index.html'), 'changed HTML downloaded: ' + JSON.stringify(requests));
    check(downloaded.includes('/kids-game/shared/icons/icon-192.png'), 'damaged cache downloaded again');
    check(downloaded.every(url => ['/kids-game/index.html', '/kids-game/shared/icons/icon-192.png'].includes(url)), 'verified unchanged assets reused without downloading');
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
    check((await page.locator('#badgeCount').textContent()).includes(games.length + ' / ' + games.length), 'update preserves completion stamps');
    await context.setOffline(true);
    await page.reload();
    await page.waitForSelector('.ticket');
    check((await page.content()).includes('verified-update-fixture'), 'updated release works offline');
    check(errors.length === 0, 'no page errors: ' + errors.join('\n'));
    await context.close();
    console.log(`PWA checks passed: ${checks}; all ${games.length} games completed offline; failed and successful updates verified.`);
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
