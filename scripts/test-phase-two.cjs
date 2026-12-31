const assert=require('node:assert/strict');
const { chromium }=require('playwright');
const { createServer }=require('./serve.cjs');
const { ready,findGame }=require('./lib/browser-games.cjs');

function verifyBank(story){
  function check(ok,message){if(!ok)throw Error(message);}
  if(story){
    check(topics.length===30 && new Set(topics.map(t=>t.id)).size===30,'story count');
    for(const t of topics){
      check(new Set(t.states).size===4 && openingClues[t.id],'missing scene or clue');
      const alternatives=unrelated[groups.indexOf(t.group)];
      check(new Set(alternatives).size===10,'distractor pool');
      for(const id of alternatives){
        const extra=topics.find(other=>other.id===id);
        check(extra.group!==t.group,'overlapping topics');
        for(const level of ['easy','normal','challenge']){
          const q=orderQuestion(t,level,extra);
          ActivityValidation.voice(q.voice,'battle');
          q.frames.forEach((frame,i)=>{
            const options=q.frames.slice(i).map(j=>scene(t,j));
            if(level==='challenge'||options.length===1)options.push(scene(extra,3));
            ActivityValidation.choices(options,q.answer[i]);
            check(new Set(options.map(o=>o.art)).size===options.length,'ambiguous art');
            check(options.every(o=>!q.answer.slice(0,i).includes(o.key)),'previous scene');
          });
        }
      }
    }
  }else{
    check(bank.length===36 && new Set(bank.map(q=>q.label)).size===36,'word count');
    for(const q of bank){
      check(compose(q.answer)===q.word[0],'invalid syllable '+q.label);
      ActivityValidation.voice(q.voice,'battle');
      q.answer.forEach((key,i)=>{
        const options=candidates(q,i);
        check(options.every(x=>(i===1?vowelNames:consonantNames)[x]),'missing caption');
        const valid=options.filter(x=>compose(q.answer.map((k,j)=>j===i?x:k))===q.label);
        check(valid.length===1 && valid[0]===key,'ambiguous block');
      });
    }
  }
}

async function verifyReplay(browser,base,story) {
  const page=await browser.newPage({reducedMotion:'reduce',serviceWorkers:'block'});
  try {
    await page.addInitScript(()=>{
      window.calls=[];
      HTMLMediaElement.prototype.play=function(){
        calls.push(new URL(this.src).pathname.split('/voice/').pop());
        queueMicrotask(()=>this.onended?.());
        return Promise.resolve();
      };
    });
    await page.goto(base);
    await ready(page);
    await page.click('#settings');
    await page.selectOption('#toyLevel','challenge');
    await page.click('#settingsClose');
    assert.equal(await page.evaluate(()=>activity.level()),'normal');
    await page.click('#settings');
    await page.selectOption('#toyLevel','challenge');
    await page.click('#apply');
    await ready(page);
    await page.reload();
    await ready(page);
    assert.equal(await page.evaluate(()=>activity.level()),'challenge');
    const q=await page.evaluate(()=>activity.currentDeck[0]);
    const file=t=>'f1/hangul/'+Array.from(t,c=>c.codePointAt(0)).join('-')+'.ogg';
    async function replay(mode,voice,expected) {
      await page.evaluate(({mode,voice})=>{
        Park.write('sound',mode==='mute'?'off':'on');
        Park.write('audioMode',mode);
        Park.write('voice',voice);
        window.calls=[];
        document.getElementById('listen').click();
      },{mode,voice});
      if(expected.length) await page.waitForFunction(n=>calls.length>=n,expected.length,{timeout:3000});
      assert.deepEqual(await page.evaluate(()=>calls),expected);
    }
    await replay('learning','sohee',story?['sohee/battle/order-five.ogg']:[file(q.word),file(q.label)]);
    for(const voice of ['sohee','vivian'])await replay('full',voice,[voice+'/battle/'+q.voice+'.ogg']);
    for(const mode of ['mute','effects'])await replay(mode,'sohee',[]);
    for(const [i,key] of q.answer.slice(0,-1).entries()){
      const button=page.locator('#choices [data-key="'+key+'"]');
      await button.focus();
      await page.keyboard.press('Enter');
      assert.equal(await page.locator('#board .filled').count(),i+1);
      if(story)await replay('full','sohee',['sohee/battle/order-'+(i===2?'end':'next')+'.ogg']);
    }
    await page.click('#settings');
    await page.click('#apply');
    await ready(page);
    assert.equal(await page.locator('#board .filled').count(),0);
    assert.equal(await page.locator('main .story-reward').getAttribute('data-stage'),'0');
  } finally {await page.close();}
}

async function sample({story,level}) {
  const check=(ok,reason)=>{if(!ok)throw Error(reason);};
  const seen=new Set();
  let history=[];
  // Keep generated decks out of the browser's persisted history.
  const original=activity.recent;
  activity.recent=()=>history.map(key=>({key}));
  try {
    for(let turn=0;turn<1000;turn++){
      const deck=activity.deck();
      const keys=deck.map(q=>q.key);
      check(keys.length===5 && new Set(keys).size===5,'duplicate');
      check(!keys.some(k=>history.slice(story?-10:-5).includes(k)),'repeated deck');
      if(story){
        const extras=deck.map(q=>q.extra.id);
        check(new Set([...keys,...extras]).size===10,'reused distractor');
        for(const q of deck){
          check(q.extra.group!==q.topic.group,'same theme');
          check(deck.filter(x=>x.topic.group===q.topic.group).length<=2,'theme');
          check(q.frames.join('')===(level!=='easy'?'0123':['balloon','seed','rain'].includes(q.id)?'012':'013'),'frames');
        }
      }else{
        const vowels=deck.map(q=>q.answer[1]);
        if(level==='easy') check(deck.filter(q=>q.original).length===3 && vowels.includes('ㅏ') && vowels.some(v=>v!=='ㅏ'),'easy');
        if(level==='normal') check(new Set(vowels).size>=3 && vowels.filter(v=>'ㅕㅛㅠㅑ'.includes(v)).length===2,'normal');
        if(level==='challenge') check(new Set(deck.map(q=>q.answer[2])).size===5,'finals');
        for(let i=2;i<deck.length;i++)for(const j of [0,1]){
          check(!deck.slice(i-2,i).every(q=>q.answer[j]===deck[i].answer[j]),'three identical sounds');
        }
        for(const q of deck){
          check(compose(q.answer)===q.label,'recomposition');
          check(q.word[0]===q.label && q.answer.length===(level==='challenge'?3:2),'syllable');
          for(const [i,options] of q.options.entries()) check(new Set(options).size===3 && options.includes(q.answer[i]),'options');
        }
      }
      keys.forEach(k=>seen.add(k));
      history=history.concat(keys).slice(-10);
    }
    check(seen.size===(story?30:12),'missing candidates '+seen.size);
  } finally {activity.recent=original;}
}
(async()=>{
  const server=createServer();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({reducedMotion:'reduce',serviceWorkers:'block'});
    page.setDefaultTimeout(7000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
    for(const id of process.argv.length>2?process.argv.slice(2):['story-order','blocks']){
      const game=findGame(id),story=id==='story-order';
      const base='http://127.0.0.1:'+server.address().port+'/kids-game/games/'+game.area+'/'+id+'/';
      await verifyReplay(browser,base,story);
      for(const [level,width,height] of [['normal',1200,900],['easy',320,844],['challenge',1024,768],['challenge',390,844],['normal',1280,800]]){
        await page.setViewportSize({width,height});
        await page.goto(base+'?hero='+(width<500?'dogyeom':'jeongwon'));
        await ready(page);
        if(width===1200)await page.evaluate(verifyBank,story);
        await page.click('#settings');
        await page.selectOption('#toyLevel',level);
        await page.click('#apply');
        await ready(page);
        assert.equal(await page.evaluate(()=>activity.level()),level);
        if([1200,320,1024].includes(width))await page.evaluate(sample,{story,level});
        for(let round=0;round<5;round++){
          const q=await page.evaluate(()=>activity.currentDeck.find(x=>x.id===document.querySelector('#board').dataset.question));
          for(const [i,key] of q.answer.entries()){
            const count=story?Math.max(2,q.answer.length-i+Number(level==='challenge')):3;
            assert.equal(await page.locator('#choices .choice').count(),count);
            assert.ok(await page.locator('#choices .choice').evaluateAll(buttons=>buttons.every(b=>{
              const r=b.getBoundingClientRect();
              return r.width>=64 && r.height>=64 && r.left>=0 && r.right<=innerWidth+1;
            })),id+' choices '+width);
            assert.equal(await page.locator('#choices .hint').count(),0);
            assert.equal(await page.locator('#board .filled').count(),i);
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
            if(!round && i===(story?0:q.answer.length-1)){
              const wrong=page.locator('#choices .choice:not([data-key="'+key+'"])').first();
              for(let n=1;n<=3;n++){
                await wrong.click();
                await page.waitForSelector('body[data-phase=playing]');
                assert.equal(await page.locator('#choices .hint').count(),Number(n===3));
                assert.equal(await page.locator('#board .filled').count(),i);
              }
            }
            assert.equal(await page.locator('main .story-reward').getAttribute('data-stage'),String(round));
            await page.locator('#choices .choice[data-key="'+key+'"]').click();
          }
          assert.equal(await page.locator('main .story-reward').getAttribute('data-stage'),String(round+1));
          await page.click('#next');
        }
        await page.waitForSelector('#battleResult[open]');
        await page.click('#again');
        await ready(page);
        assert.equal(await page.locator('main .story-reward').getAttribute('data-stage'),'0');
        console.log('PASS',id,level,width);
      }
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();server.close();}
})();
