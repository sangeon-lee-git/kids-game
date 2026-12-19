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
        if(game.id==='train'){
          assert.equal(await page.locator('.train-engine').count(),1);
          await page.evaluate(()=>document.fonts.ready);
          assert.ok(await page.evaluate(()=>['Gamja Flower','Gowun Dodum'].every(name=>[...document.fonts].some(font=>font.family.replaceAll('"','')===name&&font.status==='loaded'))));
          assert.equal(await page.locator('.train-answer-prompt').isVisible(),false);
          assert.equal(await buttons.last().locator('.train-wagon-number').textContent(),'?');
          await buttons.nth(1).click();assert.equal(await page.locator('.counted').count(),0);
          assert.equal(await buttons.first().evaluate(button=>button.classList.contains('hint')),true);
        }
        await buttons.first().click();await buttons.first().click();assert.equal(await page.locator('.interaction-count-item.counted').count(),1);assert.equal(await stage(),'0');
        for(let i=1;i<await buttons.count();i++)await buttons.nth(i).click();
        assert.equal(await stage(),'0');assert.ok(await page.locator('#choices button').count()>1);
        if(game.id==='train'){
          assert.equal(await page.locator('.train-answer-prompt').isVisible(),true);
          assert.equal(await buttons.last().locator('.train-wagon-number').textContent(),'?');
          assert.ok(await page.locator('.train-wagon-art').evaluateAll(async images=>{await Promise.all(images.map(img=>img.decode()));return images.every(img=>img.naturalWidth>0);}));
        }
        const key=game.id==='more-less'?await page.locator('#board').getAttribute('data-correct-key'):await page.evaluate(()=>activity.deck().find(q=>q.id===document.querySelector('#board').dataset.question).answer);
        const wrong=page.locator(`#choices button:not([data-key="${key}"])`).first();
        for(let n=0;n<2;n++){await wrong.click();await ready();assert.equal(await stage(),'0');}
        assert.equal(await page.locator('#choices .hint').getAttribute('data-key'),key);
        await page.locator(`#choices button[data-key="${key}"]`).click();
        if(game.id==='train'){
          assert.equal(await buttons.last().locator('.train-wagon-number').textContent(),String(key));
          assert.equal(await buttons.last().evaluate(button=>button.classList.contains('train-wagon-filled')),true);
          assert.notEqual(await page.locator('.train-journey-marker').evaluate(marker=>getComputedStyle(marker).transform),'none');
        }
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
          const rule=page.locator('.pattern-rule-pictures');
          const fixedRule=await rule.innerHTML();
          await page.evaluate(()=>document.fonts.ready);
          assert.ok(await page.evaluate(()=>['Gamja Flower','Gowun Dodum'].every(name=>[...document.fonts].some(font=>font.family.replaceAll('"','')===name&&font.status==='loaded'))));
          let step=0,wrong;
          while(step<route.length-1){
            wrong=await page.locator('.interaction-cell:not(:disabled)').evaluateAll((buttons,next)=>buttons.find(b=>b.dataset.cell!==next)?.dataset.cell,route[step+1]);
            if(wrong!==undefined)break;
            await page.locator(`.interaction-cell[data-cell="${route[++step]}"]`).click();
            assert.equal(await rule.innerHTML(),fixedRule);
            assert.equal(await page.locator(`.interaction-cell[data-cell="${route[step-1]}"]`).isDisabled(),true);
          }
          assert.notEqual(wrong,undefined);
          for(let n=0;n<2;n++){await page.locator(`.interaction-cell[data-cell="${wrong}"]`).click();assert.equal(await map.getAttribute('data-position'),route[step]);assert.equal(await stage(),'0');}
          assert.equal(await page.locator('.interaction-cell.hint').getAttribute('data-cell'),route[step+1]);
          const direction=await page.locator('.interaction-arrows .hint').getAttribute('data-direction');
          await page.click('#settings');await page.keyboard.press(direction);assert.equal(await map.getAttribute('data-position'),route[step]);await page.click('#settingsClose');
          await page.keyboard.press(direction);assert.equal(await map.getAttribute('data-position'),route[step+1]);
          assert.equal(await page.locator('.interaction-cell.hint,.interaction-arrows .hint').count(),0);
          assert.equal(await page.locator('.interaction-cell.visited').count(),step+2);
          assert.equal(await rule.innerHTML(),fixedRule);
          assert.equal(await stage(),step+1===route.length-1?'1':'0');
        }
        if(await stage()==='0')await interactionRound(page,game,async()=>assert.equal(await stage(),'0'));
      }
      assert.equal(await stage(),'1');await page.click('#settings');await page.click('#apply');await ready();assert.equal(await stage(),'0');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));console.log('INTERACTION PASS',game.id);
    }
    const pattern=findGame('pattern');
    await visit(pattern);
    const boards=await page.evaluate(()=>Object.fromEntries(Object.keys(patternBoards).map(rule=>[rule,patternRouteVariants(rule)])));
    const adjacent=(a,b)=>Math.abs(a%4-b%4)+Math.abs(Math.floor(a/4)-Math.floor(b/4))===1;
    const rules=['AB','AAB','ABB','ABC','AABB','ABAC','ABCB'];
    assert.deepEqual(Object.keys(boards),rules);
    for(const [rule,routes] of Object.entries(boards)){
      assert.equal(routes.length,12);
      assert.ok(new Set(routes.map(({path})=>path.slice(1).map((cell,i)=>cell-path[i]).join(','))).size>=8);
      for(const {path,tiles} of routes){
        assert.equal(tiles.length,12);
        assert.ok([...tiles].every(tile=>tile==='-'||rule.includes(tile)));
        assert.ok(path.length>=5&&path.length<=7);
        assert.equal(new Set(path).size,path.length);
        assert.ok(path.every(cell=>Number.isInteger(cell)&&cell>=0&&cell<12));
        assert.ok(path.every((cell,i)=>tiles[cell]===rule[i%rule.length]));
        assert.ok(path.slice(1).every((cell,i)=>adjacent(cell,path[i])));
        let meaningfulForks=0;
        for(let step=0;step<path.length-1;step++){
          const visited=new Set(path.slice(0,step+1));
          const options=[...tiles].map((_,cell)=>cell).filter(cell=>tiles[cell]!=='-'&&!visited.has(cell)&&adjacent(cell,path[step]));
          assert.deepEqual(options.filter(cell=>tiles[cell]===rule[(step+1)%rule.length]),[path[step+1]],`${rule}: next flower must uniquely lead to the goal`);
          if(options.some(cell=>cell!==path[step+1]&&[...tiles].some((tile,other)=>tile!=='-'&&!visited.has(other)&&adjacent(cell,other))))meaningfulForks++;
        }
        assert.ok(meaningfulForks>=(rule==='AB'?1:2),`${rule}: enough plausible branches`);
      }
    }
    const assignments=await page.evaluate(()=>Array.from({length:20},()=>activity.deck().map(q=>({rule:q.rule,directions:patternRouteSignature(q.route.path)}))));
    const stages=[['AB'],['AAB','ABB'],['ABC'],['AABB'],['ABAC','ABCB']];
    assert.ok(assignments.every(questions=>questions.length===5&&questions.every((q,i)=>stages[i].includes(q.rule))&&new Set(questions.map(q=>q.directions)).size===5));
    assert.ok(new Set(assignments.map(questions=>questions.map(q=>q.directions).join('|'))).size>1);
    const covered=new Set();
    for(let attempt=0;attempt<6;attempt++){
      const hero=attempt%2?'dogyeom':'jeongwon';
      await page.goto(base+`games/inference/pattern/?hero=${hero}`);await ready();
      await page.evaluate(attempt=>{activity.deck=()=>patternStages.map((choices,stage)=>{
        const rule=choices[attempt%choices.length];
        const template=Math.floor(attempt/2);
        return patternQuestion(rule,patternRouteVariants(rule)[template*4+attempt%4],stage);
      });},attempt);
      await page.click('#settings');await page.click('#apply');await ready();
      for(let round=0;round<5;round++){
        const path=(await page.locator('#board').getAttribute('data-route')).split(',');
        const expectedRule=stages[round][attempt%stages[round].length];
        assert.equal(await page.locator('#board').getAttribute('data-pattern'),expectedRule);
        covered.add(expectedRule+':'+Math.floor(attempt/2));
        const rule=page.locator('.pattern-rule-pictures');const fixed=await rule.innerHTML();
        assert.equal(await rule.locator('img').count(),expectedRule.length*2);
        assert.equal(await rule.locator('img:visible').count(),expectedRule.length===4?4:expectedRule.length*2);
        assert.equal(await rule.locator('.pattern-rule-group').count(),2);
        const map=page.locator('.interaction-grid');
        let forks=0;
        for(let step=0;step<path.length-1;step++){
          const branch=await page.locator('.interaction-cell:not(:disabled)').evaluateAll((cells,next)=>cells.find(cell=>cell.dataset.cell!==next)?.dataset.cell,path[step+1]);
          if(branch!==undefined){
            forks++;
            for(let n=0;n<2;n++)await page.locator(`.interaction-cell[data-cell="${branch}"]`).click();
            assert.equal(await rule.innerHTML(),fixed);
            assert.equal(await map.getAttribute('data-position'),path[step]);
            assert.equal(await page.locator('.interaction-cell.hint').getAttribute('data-cell'),path[step+1]);
          }
          await page.locator(`.interaction-cell[data-cell="${path[step+1]}"]`).click();
          assert.equal(await map.getAttribute('data-position'),path[step+1]);
          assert.equal(await rule.innerHTML(),fixed);
          assert.equal(await page.locator(`.interaction-cell[data-cell="${path[step]}"]`).isDisabled(),true);
          assert.equal(await stage(),String(round+(step+1===path.length-1?1:0)));
        }
        assert.ok(forks>=(round===0?1:2));
        await page.click('#next');
      }
      await page.waitForSelector('#battleResult[open]');
      assert.equal(await page.locator('.story-finale[data-stage="5"]').count(),1);
    }
    assert.equal(covered.size,21);
    console.log('FLOWER PATH PASS: seven rules, all 21 templates and 84 orientations, ordered stages, meaningful branches and fixed examples');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
