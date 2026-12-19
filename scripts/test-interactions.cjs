const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createServer}=require('./serve.cjs');
const {catalog,findGame,interactionRound}=require('./lib/browser-games.cjs');

(async()=>{
  const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch();const base=`http://127.0.0.1:${server.address().port}/kids-game/`;
  try {
    const page=await browser.newPage({viewport:{width:320,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
    await page.addInitScript(()=>localStorage.setItem('kids-park.sound','off'));
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const stage=()=>page.locator('.story-reward:not(.story-finale)').getAttribute('data-stage');
    const ready=()=>page.waitForSelector('body[data-phase="playing"]');
    const visit=async game=>{await page.goto(base+`games/${game.area}/${game.id}/`);await ready();};
    const counts=Object.fromEntries(['choice','count-choice','ordered-choice','memory-pairs','grid-navigation'].map(id=>[id,catalog.games.filter(g=>g.interaction===id).length]));
    assert.deepEqual(counts,{choice:5,'count-choice':4,'ordered-choice':4,'memory-pairs':4,'grid-navigation':3});
    for(const game of catalog.games.filter(g=>g.test.driver==='interaction')){
      await visit(game);assert.equal(await stage(),'0');
      if(game.interaction==='count-choice'){
        const buttons=page.locator('.interaction-count-item');assert.equal(await page.locator('#choices button').count(),0);
        if(game.id==='train'){await buttons.nth(1).click();assert.equal(await page.locator('.counted').count(),0);}
        await buttons.first().click();await buttons.first().click();assert.equal(await page.locator('.interaction-count-item.counted').count(),1);assert.equal(await stage(),'0');
        for(let i=1;i<await buttons.count();i++)await buttons.nth(i).click();
        assert.equal(await stage(),'0');assert.ok(await page.locator('#choices button').count()>1);
        const key=game.id==='more-less'?await page.locator('#board').getAttribute('data-correct-key'):await page.evaluate(()=>activity.deck().find(q=>q.id===document.querySelector('#board').dataset.question).answer);
        const wrong=page.locator(`#choices button:not([data-key="${key}"])`).first();
        for(let n=0;n<2;n++){await wrong.click();await ready();assert.equal(await stage(),'0');}
        assert.equal(await page.locator('#choices .hint').getAttribute('data-key'),key);
        await page.locator(`#choices button[data-key="${key}"]`).click();
      }else if(game.interaction==='ordered-choice'){
        const q=await page.evaluate(()=>activity.deck().find(q=>q.id===document.querySelector('#board').dataset.question));
        const wrong=page.locator(`#choices button:not([data-key="${q.answer[0]}"])`).first();
        await wrong.click();await ready();assert.equal(await stage(),'0');
        await page.locator(`#choices button[data-key="${q.answer[0]}"]`).evaluate(b=>{b.click();b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
        assert.equal(await stage(),'0');assert.equal(await page.locator('.word-slot.filled').count(),1);
        await interactionRound(page,game,async()=>assert.equal(await stage(),'0'));
      }else if(game.interaction==='memory-pairs'){
        assert.equal(await page.locator('.interaction-card').count(),4);
        await page.locator('.interaction-preview').first().click();assert.equal(await stage(),'0');
        await page.locator('#memoryReset').click();assert.equal(await page.locator('.interaction-card.open').count(),0);
        const cards=page.locator('.interaction-card');const first=await cards.first().getAttribute('data-pair');
        await cards.first().click();await cards.first().click();assert.equal(await page.locator('.interaction-card.open').count(),1);
        await page.locator(`.interaction-card:not([data-pair="${first}"])`).first().click();assert.equal(await stage(),'0');
        await page.waitForFunction(()=>document.querySelectorAll('.interaction-card.open').length===0);
        await interactionRound(page,game,async()=>assert.equal(await stage(),'0'));
        const matched=await page.locator('.interaction-card.matched').count();assert.equal(matched,2);
        await page.click('#next');assert.equal(await page.locator('.interaction-card.matched').count(),2);
        await interactionRound(page,game);await page.click('#next');assert.equal(await page.locator('.interaction-card').count(),6);assert.equal(await page.locator('.interaction-card.matched').count(),0);
        for(let i=2;i<5;i++){await interactionRound(page,game);await page.click('#next');}
        await page.waitForSelector('#battleResult[open]');assert.equal(await page.locator('.story-finale[data-stage="5"]').count(),1);
        await page.click('#again');await ready();assert.equal(await stage(),'0');console.log('INTERACTION PASS',game.id);continue;
      }else if(game.interaction==='grid-navigation'){
        const map=page.locator('.interaction-grid');const pos=await map.getAttribute('data-position');
        const far=page.locator('.interaction-cell:disabled:not(.current)').first();if(await far.count())await far.evaluate(b=>b.dispatchEvent(new MouseEvent('click',{bubbles:true})));assert.equal(await map.getAttribute('data-position'),pos);
        if(game.id==='pattern'){
          const route=(await page.locator('#board').getAttribute('data-route')).split(',');
          await page.evaluate(()=>document.fonts.ready);
          assert.ok(await page.evaluate(()=>['Gamja Flower','Gowun Dodum'].every(name=>[...document.fonts].some(font=>font.family.replaceAll('"','')===name&&font.status==='loaded'))));
          await page.locator(`.interaction-cell[data-cell="${route[1]}"]`).click();assert.equal(await stage(),'0');
          // Wrong choices, including a backwards move, cannot advance the path.
          const wrong=await page.locator('.interaction-cell:not(:disabled)').evaluateAll((buttons,next)=>buttons.find(b=>b.dataset.cell!==next)?.dataset.cell,route[2]);
          assert.notEqual(wrong,undefined);
          for(let n=0;n<2;n++){await page.locator(`.interaction-cell[data-cell="${wrong}"]`).click();assert.equal(await map.getAttribute('data-position'),route[1]);assert.equal(await stage(),'0');}
          assert.equal(await page.locator('.interaction-cell.hint').getAttribute('data-cell'),route[2]);
          const direction=await page.locator('.interaction-arrows .hint').getAttribute('data-direction');
          await page.click('#settings');await page.keyboard.press(direction);assert.equal(await map.getAttribute('data-position'),route[1]);await page.click('#settingsClose');
          await page.keyboard.press(direction);assert.equal(await map.getAttribute('data-position'),route[2]);
          assert.equal(await page.locator('.interaction-cell.hint,.interaction-arrows .hint').count(),0);
          assert.equal(await page.locator('.interaction-cell.visited').count(),3);
          assert.equal(await stage(),'0');
        }
        await interactionRound(page,game,async()=>assert.equal(await stage(),'0'));
      }
      assert.equal(await stage(),'1');await page.click('#settings');await page.click('#apply');await ready();assert.equal(await stage(),'0');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));console.log('INTERACTION PASS',game.id);
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
