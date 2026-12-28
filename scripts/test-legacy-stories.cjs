const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const {createServer} = require('./serve.cjs');
const {findGame,completeGame,ready}=require('./lib/browser-games.cjs');
(async()=>{
 const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=`http://127.0.0.1:${server.address().port}/kids-game/`;
 const browser=await chromium.launch();
 try {
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
  await page.addInitScript(()=>localStorage.setItem('kids-park.sound','off'));
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const hero of ['jeongwon','dogyeom']) {
   for(const total of [2,3]) {
    await page.goto(base+'games/hangul/pairs/?hero='+hero);await ready(page);
    await page.click('#settings');await page.selectOption('#countSelect',String(total));await page.click('#apply');await ready(page);
    const stage=page.locator('.story-reward:not(.story-finale)');
    assert.equal(await stage.getAttribute('data-total'),String(total));
    await page.click('#memoryHint');assert.equal(await stage.getAttribute('data-completed'),'0');
    await page.waitForFunction(()=>!memoryLock);
    const mismatch=await page.evaluate(()=>[0,memoryCards.findIndex(c=>c.pair!==memoryCards[0].pair)]);
    for(const i of mismatch) await page.locator('#memoryGrid button').nth(i).click();
    assert.equal(await stage.getAttribute('data-completed'),'0');await page.waitForFunction(()=>!memoryLock);
    for(let pair=0;pair<total;pair++) {
     const indices=await page.evaluate(pair=>memoryCards.flatMap((c,i)=>c.pair===pair?[i]:[]),pair);
     for(const i of indices) await page.locator('#memoryGrid button').nth(i).evaluate(b=>{b.click();b.click()});
     assert.equal(await stage.getAttribute('data-completed'),String(pair+1));
     assert.equal(await stage.locator('[data-pair].met').count(),pair+1);
    }
    await page.waitForSelector('#result:not([hidden])');
    assert.equal(await page.locator('#result .story-finale[data-stage="5"]').count(),1);
    assert.equal(await page.locator('#result .victory-stars').count(),0);
    assert.equal(await page.locator('#learned').textContent().then(s=>s.trim().split(' ').length),total);
    await page.click('#again');await ready(page);assert.equal(await stage.getAttribute('data-completed'),'0');
    await page.click('#memoryHint');await page.click('#memoryRestart');
    await page.waitForTimeout(3300);assert.equal(await page.locator('.memory-card.open').count(),0);
    assert.equal(await stage.getAttribute('data-completed'),'0');
    for(const width of [320,768,1280]){await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
    await page.setViewportSize({width:390,height:844});
    console.log('LEGACY STORY PASS',hero,'pairs',total);
   }
   for(const mode of ['match','picture']) for(const total of [2,3]) {
    await page.goto(base+'games/hangul/battle/?hero='+hero);await ready(page);
    await page.click('#settings');await page.selectOption('#countSelect',String(total));
    const option=await page.locator('#modeSelect option').evaluateAll((opts,mode)=>opts.find(o=>mode==='match'?o.value==='match':o.value!=='match').value,mode);
    await page.selectOption('#modeSelect',option);await page.selectOption('#motionSelect','gentle');await page.click('#apply');await ready(page);
    const stage=page.locator('.story-reward:not(.story-finale)');
    await page.evaluate(()=>{const b=[...$('choices').children].find(b=>b.textContent!==deck[index].s);b.click();b.click()});
    assert.equal(await stage.getAttribute('data-stage'),'0');assert.equal(await page.locator('#choices .hint').count(),1);
    const arena = page.locator('#arena');
    assert.ok(await arena.isVisible());
    assert.equal(await arena.getAttribute('data-hero'), hero);
    assert.equal(await page.locator('#choices button').count(), total);
    for(let i=0;i<5;i++) {
     assert.equal(await arena.getAttribute('data-place'), String(i));
     assert.equal(await page.locator('#rivalMeter').getAttribute('aria-valuenow'), String(100-i*20));
     await page.evaluate(()=>{const b=[...$('choices').children].find(b=>b.textContent===deck[index].s);b.click();b.dispatchEvent(new MouseEvent('click'))});
     await page.waitForSelector('#next');assert.equal(await stage.getAttribute('data-stage'),String(i+1));
     assert.equal(await arena.getAttribute('data-done'), String(i+1));
     await page.locator('#next').evaluate(b=>{b.click();b.click()});
    }
    await page.waitForSelector('#result:not([hidden])');assert.equal(await page.locator('.story-finale').count(),1);
    assert.equal(await page.locator('#again').isVisible(),true);
    await page.click('#again');await ready(page);assert.equal(await stage.getAttribute('data-stage'),'0');
    if(mode==='match'&&total===3) {
     await completeGame(page,findGame('battle'));await page.click('#again');await completeGame(page,findGame('battle'));
     assert.equal(await page.locator('#again').isVisible(),false);assert.match(await page.locator('#resultTitle').textContent(),/쉬어/);
    }
    console.log('LEGACY STORY PASS',hero,'battle',mode,total);
   }
  }
  const fightPage = await browser.newPage({viewport:{width:1024,height:768},reducedMotion:'no-preference',serviceWorkers:'block'});
  fightPage.on('pageerror',e=>errors.push(e.message));
  await fightPage.addInitScript(()=>localStorage.setItem('kids-park.sound','off'));
  await fightPage.goto(base+'games/hangul/battle/?hero=dogyeom');
  await ready(fightPage);
  const strike = () => fightPage.evaluate(()=>{
    const answer = [...$('choices').children].find(b=>b.textContent===deck[index].s);
    answer.click();
    answer.dispatchEvent(new MouseEvent('click'));
  });
  await strike();
  await fightPage.click('#settings');
  await fightPage.click('#apply');
  await ready(fightPage);
  assert.equal(await fightPage.locator('#arena').getAttribute('data-done'),'0');
  assert.equal(await fightPage.locator('#arena').getAttribute('data-move'),null);
  await fightPage.evaluate(()=>[...$('choices').children].find(b=>b.textContent!==deck[index].s).click());
  assert.equal(await fightPage.locator('#arena').getAttribute('data-move'),'guard');
  for (const [i,move] of ['punch','kick','beam','combo','wave'].entries()) {
    await strike();
    await fightPage.waitForSelector('#next');
    assert.equal(await fightPage.locator('#arena').getAttribute('data-impact'),move);
    assert.equal(await fightPage.locator('#rivalMeter').getAttribute('aria-valuenow'),String(80-20*i));
    await fightPage.click('#next');
  }
  await fightPage.waitForSelector('#result:not([hidden])');
  assert.equal(await fightPage.locator('#arena').getAttribute('data-move'),null);
  await fightPage.close();
  console.log('FOREST COMBAT PASS');
  assert.deepEqual(errors,[]);
 } finally {await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});
