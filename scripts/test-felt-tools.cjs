const { chromium } = require('playwright');
const { createServer } = require('./serve.cjs');
const assert = require('node:assert/strict');
const { toolPath } = require('./lib/browser-games.cjs');

(async () => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({serviceWorkers:'block', reducedMotion:'reduce'});
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on('pageerror', err => errors.push(err.message));
    p.on('response', res => { if(res.status() >= 400) errors.push(res.url()); });
    await p.goto('http://127.0.0.1:'+server.address().port+'/kids-game/games/thinking/tools/');
    await p.waitForFunction(()=>!ParkCountdown.showing);
    assert.equal(await p.getAttribute('#board','data-level'),'normal');
    for(const level of ['easy','normal','challenge']){
      await p.click('#settings');
      await p.selectOption('#toolLevel',level);
      await p.click('#apply');
      await p.waitForFunction(()=>!ParkCountdown.showing);
      assert.equal(await p.getAttribute('#board','data-level'),level);
      await p.evaluate(level=>{
        if(!connected(layoutFor(level,0)))throw Error('fallback '+level);
        const deck=activity.deck();
        for(let i=0;i<500;i++){
          const layout=layoutFor(level), q=deck[i%deck.length], items=optionsFor(q.tasks,level);
          if(!connected(layout)||!levels[level].rocks.includes(layout.blocks.length)||
            new Set(items).size!==levels[level].count||!q.answer.every(id=>items.includes(id))) throw Error(level);
        }
      },level);
      for(const width of [320,1024]){
        await p.setViewportSize({width,height:width===320?844:768});
        assert.ok((await p.locator('.interaction-cell').first().boundingBox()).width>=44);
      }
      for(let step=0;step<(level==='challenge'?2:1);step++){
        assert.equal(await p.locator('.up-next').count(),Number(level==='challenge'&&!step));
        assert.equal(await p.getAttribute('#board','data-step'),String(step));
        const path=await p.evaluate(toolPath,true);
        for(const i of path) await p.locator('.interaction-cell').nth(i).click();
      }
      await p.waitForSelector('body[data-phase="between"]');
      console.log(level,'passed');
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    server.close();
  }
})();
