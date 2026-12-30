const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { createServer } = require('./serve.cjs');
const { findGame, ready, interactionRound } = require('./lib/browser-games.cjs');

(async()=>{
  const server = createServer();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({reducedMotion:'reduce',serviceWorkers:'block'});
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(7000);
    for(const id of process.argv.length>2 ? process.argv.slice(2) : ['star-combine','picture-pieces']) {
      const game = findGame(id);
      const base = 'http://127.0.0.1:'+server.address().port+'/kids-game/games/'+game.area+'/'+id+'/';
      for(const [level,width,height] of [['challenge',1024,768],['easy',320,844],['normal',1280,800]]) {
        await page.setViewportSize({width,height});
        await page.goto(base+'?hero='+(width===320?'dogyeom':'jeongwon'));
        await ready(page);
        await page.click('#settings');
        await page.selectOption('#toyLevel',level);
        await page.click('#apply');
        await ready(page);
        assert.equal(await page.evaluate(()=>activity.level()),level);
        let testedBlank=false;
        for(let i=0;i<5;i++) {
          await page.waitForSelector('body[data-phase=playing]');
          const q=await page.evaluate(()=>activity.currentDeck.find(x=>x.id===document.querySelector('#board').dataset.question));
          const star=id==='star-combine';
          const key=star?q.answer:q.answer[0];
          if(star) {
            const hidden=q.missing!=='sum';
            assert.equal(await page.locator('.count-star').count(),q.total-(hidden?q.answer:0));
            assert.equal(await page.locator('.covered').count(),Number(hidden));
            assert.ok(await page.locator('.count-star button').evaluateAll(nodes=>nodes.every(b=>{
              const r=b.getBoundingClientRect();
              return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
            })));
          } else {
            assert.equal(await page.locator('.empty').count(),q.answer.length);
            assert.equal(await page.locator('.active-target').count(),1);
          }
          if(i===0 || (star && q.missing!=='sum' && !testedBlank)) {
            testedBlank = star && q.missing!=='sum';
            for(let attempt=1;attempt<=3;attempt++) {
              await page.locator('#choices button:not([data-key="'+key+'"])').first().click();
              await page.waitForSelector('body[data-phase=playing]');
              if(attempt===2) {
                if(testedBlank) assert.equal(await page.locator('.remaining i:not(.crossed)').count(),q.answer);
                if(!star) assert.ok(await page.locator('.sample').isVisible());
              }
              assert.equal(await page.locator('#choices .hint').count(),Number(attempt===3));
              assert.equal(await page.locator(star?'.charge .lit':'.dot.done').count(),i);
            }
          }
          if(star) {
            await page.click('#choices button[data-key="'+key+'"]');
            assert.equal(await page.textContent('.sum'),String(q.total));
            assert.equal(await page.locator('.count-star').count(),q.total);
          } else {
            await interactionRound(page,game);
            assert.equal(await page.locator('.complete .paint').count(),q.n*q.n);
          }
          assert.equal(await page.locator(star?'.charge .lit':'.dot.done').count(),i+1);
          await page.click('#next');
        }
        await page.waitForSelector('#battleResult[open]');
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        console.log('PASS',id,level,width);
      }
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close();server.close();}
})();
