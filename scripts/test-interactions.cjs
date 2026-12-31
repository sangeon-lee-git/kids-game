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
          assert.equal(await page.locator('.train-wagon-empty .train-wagon-number').textContent(),'?');
          await buttons.nth(1).click();assert.equal(await page.locator('.counted').count(),0);
          assert.equal(await buttons.first().evaluate(button=>button.classList.contains('hint')),true);
        }
        await buttons.first().click();await buttons.first().click();assert.equal(await page.locator('.interaction-count-item.counted').count(),1);assert.equal(await stage(),'0');
        for(let i=1;i<await buttons.count();i++)await buttons.nth(i).click();
        assert.equal(await stage(),'0');assert.ok(await page.locator('#choices button').count()>1);
        if(game.id==='train'){
          assert.equal(await page.locator('.train-answer-prompt').isVisible(),true);
          assert.equal(await page.locator('.train-wagon-empty .train-wagon-number').textContent(),'?');
          assert.ok(await page.locator('.train-wagon-art').evaluateAll(async images=>{await Promise.all(images.map(img=>img.decode()));return images.every(img=>img.naturalWidth>0);}));
        }
        const key=game.id==='more-less'?await page.locator('#board').getAttribute('data-correct-key'):game.id==='train'?await page.locator('#board').getAttribute('data-train-answers'):await page.evaluate(()=>(activity.currentDeck ?? activity.deck()).find(q=>q.id===document.querySelector('#board').dataset.question).answer);
        const wrong=page.locator(`#choices button:not([data-key="${key}"])`).first();
        for(let n=0;n<2;n++){await wrong.click();await ready();assert.equal(await stage(),'0');}
        assert.equal(await page.locator('#choices .hint').getAttribute('data-key'),key);
        await page.locator(`#choices button[data-key="${key}"]`).click();
        if(game.id==='train'){
          assert.equal(await page.locator('.train-wagon-filled .train-wagon-number').textContent(),String(key));
          assert.equal(await page.locator('.train-wagon-filled').count(),1);
          assert.notEqual(await page.locator('.train-journey-marker').evaluate(marker=>getComputedStyle(marker).transform),'none');
        }
      }else if(game.interaction==='ordered-choice'){
        const q=await page.evaluate(()=>(activity.currentDeck ?? activity.deck()).find(q=>q.id===document.querySelector('#board').dataset.question));
        const wrong=page.locator(`#choices button:not([data-key="${q.answer[0]}"])`).first();
        await wrong.click();await ready();assert.equal(await stage(),'0');
        await page.locator(`#choices button[data-key="${q.answer[0]}"]`).evaluate(b=>{b.click();b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
        assert.equal(await stage(),'0');assert.equal(await page.locator('.word-slot.filled').count(),1);
        await interactionRound(page,game,async()=>assert.equal(await stage(),'0'));
      }else if(game.interaction==='memory-pairs'){
        const singleBoard=game.id==='animal-listen';
        assert.equal(await page.locator('.interaction-card').count(),singleBoard?10:4);
        const preview=page.locator('#memoryPreview');await preview.click();assert.equal(await stage(),'0');
        if(await preview.textContent()==='확인했어요')await preview.click();
        const cards=page.locator('.interaction-card');await cards.first().click();assert.equal(await page.locator('#memoryReset').isVisible(),true);
        await page.locator('#memoryReset').click();assert.equal(await page.locator('.interaction-card.open').count(),0);
        const first=await cards.first().getAttribute('data-pair');
        await cards.first().click();await cards.first().click();assert.equal(await page.locator('.interaction-card.open').count(),1);
        await page.locator(`.interaction-card:not([data-pair="${first}"])`).first().click();assert.equal(await stage(),'0');
        assert.equal(await page.locator('#memoryRetry').isVisible(),true);await page.locator('#memoryRetry').click();assert.equal(await page.locator('.interaction-card.open').count(),0);
        await interactionRound(page,game,async()=>assert.equal(await stage(),'0'));
        const matched=await page.locator('.interaction-card.matched').count();assert.equal(matched,2);
        await page.click('#next');assert.equal(await page.locator('.interaction-card.matched').count(),2);
        await interactionRound(page,game);await page.click('#next');assert.equal(await page.locator('.interaction-card').count(),singleBoard?10:6);assert.equal(await page.locator('.interaction-card.matched').count(),singleBoard?4:0);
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
    const train=findGame('train');
    await visit(train);
    const trainPools=await page.evaluate(()=>trainStages.map((_,stage)=>trainQuestionPool(stage).map(q=>({...q,tickets:q.blanks.map(index=>trainTicketValues(q.items[index]))}))));
    assert.equal(trainPools.length,5);
    const availableNumbers=new Set();
    for(const [stage,pool] of trainPools.entries()){
      assert.ok(pool.length>=10);
      assert.equal(new Set(pool.map(q=>q.id)).size,pool.length);
      for(const q of pool){
        assert.equal(q.stage,stage);
        assert.ok(q.items.length===3||q.items.length===4);
        assert.ok(q.items.every(n=>Number.isInteger(n)&&n>=1&&n<=20));
        q.items.forEach(n=>availableNumbers.add(n));
        assert.ok(q.items.slice(1).every((n,i)=>n-q.items[i]===[1,1,1,-1,2][stage]));
        if(stage===0)assert.ok(q.items.every(n=>n<=10)&&q.blanks[0]>0);
        if(stage===1)assert.ok(q.items.every(n=>n>=6)&&q.items[q.blanks[0]]>=10);
        assert.equal(q.blanks.length,stage===2?2:1);
        assert.ok(q.blanks.every((index,i)=>index>=0&&index<q.items.length&&(i===0||index>q.blanks[i-1])));
        assert.ok(q.items.length-q.blanks.length>=2);
        const answers=q.blanks.map(i=>String(q.items[i]));
        assert.deepEqual(Array.isArray(q.answer)?q.answer:[q.answer],answers);
        for(const [i,tickets] of q.tickets.entries()){
          assert.equal(tickets.length,3);
          assert.equal(new Set(tickets).size,3);
          assert.ok(tickets.every(n=>Number.isInteger(n)&&n>=1&&n<=20));
          assert.ok(tickets.includes(Number(answers[i])));
        }
      }
    }
    assert.equal(availableNumbers.size,20);
    assert.ok(await page.evaluate(()=>Array.from({length:20},()=>activity.deck()).every(deck=>deck.length===5&&deck.every((q,i)=>q.stage===i))));
    const trainCases=[
      {hero:'jeongwon',cases:[[[5,6,7,8],[2]],[[12,13,14,15],[0]],[[9,10,11,12],[1,3]],[[17,16,15,14],[2]],[[8,10,12,14],[2]]]},
      {hero:'dogyeom',cases:[[[7,8,9,10],[3]],[[17,18,19,20],[3]],[[17,18,19,20],[0,2]],[[20,19,18,17],[0]],[[13,15,17,19],[1]]]},
    ];
    for(const {hero,cases} of trainCases){
      await page.goto(base+`games/numbers/train/?hero=${hero}`);await ready();
      await page.evaluate(cases=>{
        activity.deck=()=>cases.map(([items,blanks],stage)=>trainQuestionPool(stage).find(q=>q.items.join(',')===items.join(',')&&q.blanks.join(',')===blanks.join(',')));
        window.trainSpoken=[];const narrate=Park.narrate;Park.narrate=(lines,options)=>{window.trainSpoken.push(...lines);narrate(lines,options);};
      },cases);
      await page.click('#settings');await page.click('#apply');await ready();
      for(let round=0;round<5;round++){
        const [items,blanks]=cases[round];
        const cars=page.locator('.train-wagon');
        assert.equal(await cars.count(),items.length);
        assert.equal(await page.locator('#board').getAttribute('data-train-stage'),String(round));
        assert.equal(await page.locator('.train-answer-prompt').isVisible(),false);
        assert.equal(await page.locator('.train-wagon-empty').count(),blanks.length);
        await page.evaluate(()=>window.trainSpoken=[]);
        await cars.nth(1).click();assert.equal(await page.locator('.train-wagon.counted').count(),0);
        for(let i=0;i<items.length;i++){
          await cars.nth(i).click();
          await cars.nth(i).click();
          assert.equal(await stage(),String(round));
          assert.equal(await cars.nth(i).locator('.train-wagon-number').textContent(),blanks.includes(i)?'?':String(items[i]));
        }
        const countSpeech=await page.evaluate(()=>window.trainSpoken.filter(line=>line[0].startsWith('count-')&&line[2]==='park').map(line=>line[0]));
        assert.deepEqual(countSpeech,items.filter((_,i)=>!blanks.includes(i)).map(n=>'count-'+n));
        for(const [index,blank] of blanks.entries()){
          const answer=String(items[blank]);
          assert.equal(await page.locator('.train-wagon-target').getAttribute('data-count-index'),String(blank));
          const wrong=page.locator(`#choices button:not([data-key="${answer}"])`).first();
          for(let n=0;n<2;n++){await wrong.click();await ready();assert.equal(await stage(),String(round));}
          assert.equal(await page.locator('#choices .hint').getAttribute('data-key'),answer);
          await page.locator(`#choices button[data-key="${answer}"]`).click();
          assert.equal(await cars.nth(blank).locator('.train-wagon-number').textContent(),answer);
          assert.equal(await page.locator('.train-wagon-filled').count(),index+1);
          assert.equal(await stage(),String(round+(index===blanks.length-1?1:0)));
          if(index<blanks.length-1)assert.equal(await page.locator('#next').isVisible(),false);
        }
        const spoken=await page.evaluate(()=>window.trainSpoken.filter(line=>line[0].startsWith('count-')&&line[2]==='park').map(line=>line[0]));
        assert.deepEqual(spoken.slice(countSpeech.length),blanks.map(i=>'count-'+items[i]));
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        await page.click('#next');
      }
      await page.waitForSelector('#battleResult[open]');
      assert.equal(await page.locator('.story-finale[data-stage="5"]').count(),1);
    }
    console.log('NUMBER TRAIN PASS: 1–20, all generated pools, five stages, two blanks, reversed and skipped sequences, number narration and both heroes');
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
