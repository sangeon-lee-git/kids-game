const assert = require('node:assert/strict');
const {chromium}=require('playwright');
const {createServer}=require('./serve.cjs');
const {ready,findGame,interactionRound}=require('./lib/browser-games.cjs');
const sizes=[['standard',1200,900],['easy',320,844],['challenge',1024,768],['challenge',390,844],['standard',1280,800]];
// Capture the requested asset without relying on speaker hardware.
async function verifyVoice(page,id){
  const results=await page.evaluate(id=>{
    const calls=[];
    window.Audio=class {
      constructor(url){this.url=url;}
      play(){calls.push(this.url.split('/shared/voice/')[1].split('?')[0]);return Promise.resolve();}
      pause(){}
    };
    const battle=id==='battle';
    const card=battle ? null : document.querySelector('.interaction-card[data-side="0"]');
    const q=battle?deck[index]:null;
    const term=battle?(mode==='word'?q.word:q.s):'';
    const expected=battle?'hangul/'+Array.from(term,c=>c.codePointAt(0)).join('-'):'english/'+card.dataset.pair;
    const answer=[];
    for(const soundMode of ['learning','full','effects','mute']){
      Park.write('sound',soundMode==='mute'?'off':'on');
      Park.write('audioMode',soundMode);
      Park.write('voice','vivian');
      calls.length=0;
      if(battle){syncSound();$('listen').click();}
      else {activity.refreshPrompt();card.click();}
      answer.push([...calls]);
    }
    if(!battle)document.getElementById('memoryReset').click();
    const full=battle?'hangul/'+hangulLine(prompt())[0]:expected;
    return {answer,expected:[['f1/'+expected+'.ogg'],['vivian/'+full+'.ogg'],[],[]]};
  },id);
  assert.deepEqual(results.answer,results.expected);
}
function verifyDeck({id,level,size,range}) {
  const ids = new Set();
  let last=[];
  const key=activity.memoryKey();
  const saved=Park.read(key);
  for(let n=0;n<1000;n++){
    const deck=activity.deck(), current=deck.map(q=>q.id);
    if(current.length!==size || new Set(current).size!==size)throw Error('deck size');
    const repeat=current.filter(k=>last.includes(k)).length;
    if(last.length && repeat!==Math.max(0,size*2-(range?.length || 30)))throw Error('repeat '+current);
    const hasPair=sets=>sets.some(pair=>pair.every(word=>deck.some(q=>q.word===word)));
    if(range){
      if(deck.some(q=>!range.includes(q.word)))throw Error('range');
      if(range.length===26 && level!=='easy'){
        const pairs=level==='challenge'?['BD','PQ','MN','IL']:['CG','MN','EF','OQ'];
        if(!hasPair(pairs.map(x=>[...x])))throw Error('missing contrast');
      }
    }else if(level==='challenge' && !hasPair([['Lion','Tiger'],['Horse','Zebra'],['Sheep','Goat'],['Whale','Dolphin'],['Fox','Wolf']]))throw Error('missing animal pair');
    current.forEach(k=>ids.add(k));
    Park.write(key,JSON.stringify([current,last]));
    last=current;
  }
  Park.write(key,saved || '[]');
  return ids.size;
}
async function memory(page,id,base){
  const animal=id==='animal-listen',game=findGame(id);
  for(const [level,width,height] of sizes){
    await page.setViewportSize({width,height});
    await page.goto(base+'?hero='+(width<500?'dogyeom':'jeongwon'));
    await ready(page);
    await page.click('#settings');
    await page.selectOption(animal?'#animalLevel':'#englishLetterLevel',level);
    if(!animal)await page.selectOption('#englishLetterRange','ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    await page.click('#apply');
    await ready(page);
    if(width===1024)await verifyVoice(page,id);
    const size=level==='challenge'?6:5;
    if(width!==390 && width!==1280){
      if(animal){
        assert.equal(await page.evaluate(verifyDeck,{id,level,size}),{easy:10,standard:20,challenge:30}[level]);
      }else{
        for(const range of ['ABCDE','FGHIJ','KLMNO','PQRST','UVWXYZ','ABCDEFGHIJKLMNOPQRSTUVWXYZ']){
          await page.evaluate(r=>Park.write('english.letters',r),range);
          const expected=Math.min(size,range.length);
          assert.equal(await page.evaluate(()=>activity.memorySize()),expected);
          assert.equal(await page.evaluate(verifyDeck,{id,level,size:expected,range}),range.length);
        }
      }
    }
    if(animal && width===1200){
      await page.evaluate(()=>{
        Park.write('sound','on');Park.write('audioMode','learning');
        window.Audio=class {play(){return Promise.reject(Error('test'));}pause(){}};
      });
      const sound=page.locator('.interaction-card[data-side="0"]').first();
      await sound.click();
      await page.waitForFunction(()=>document.querySelector('.interaction-card.open span'));
      await page.click('#memoryReset');
      await page.reload();await ready(page);
    }
    const cards=page.locator('.interaction-card');
    assert.equal(await cards.count(),level==='easy'?4:size*2);
    if(level!=='easy')await page.click('#memoryPreview');
    const geometry=await cards.evaluateAll(bs=>bs.map(b=>{
      const r=b.getBoundingClientRect();
      return [r.width,r.height,r.right,r.bottom,b.scrollWidth-b.clientWidth,b.scrollHeight-b.clientHeight].map(Math.round);
    }));
    if(width===390 || width===320)await page.screenshot({path:'.tmp/screenshots/phase3-'+id+'-'+width+'.png',fullPage:true});
    if(width===1024)await page.screenshot({path:'.tmp/screenshots/phase3-'+id+'.png'});
    assert(geometry.every(([w,h,x,y,dx,dy])=>w>=64&&h>=64&&x<=width+1&&y<=height+1&&dx<=2&&dy<=2),JSON.stringify(geometry));
    await page.click('#memoryPreview');
    const first=cards.first(), key=await first.getAttribute('data-pair');
    const wrong=page.locator('.interaction-card:not([data-pair="'+key+'"])').first();
    for(let i=0;i<3;i++){
      await first.click();await first.click();await wrong.click();await page.click('#memoryRetry');
    }
    await first.focus();await page.keyboard.press('Enter');
    await page.click('#settings');await page.click('#settingsClose');
    assert.equal(await page.locator('.pair-hint').count(),1);
    await page.click('#memoryReset');
    for(let n=1;n<=5;n++){
      if(n===5 && size===6){
        const card=page.locator('.interaction-card:not(.matched)').first();
        const pair=await card.getAttribute('data-pair');
        for(const b of await page.locator('.interaction-card[data-pair="'+pair+'"]').all())await b.click();
        assert.equal(await page.locator('main .story-reward').getAttribute('data-stage'),'4');
        assert(!await page.locator('#next').isVisible());
        if(animal)assert.equal(await page.locator('main .zoo-friend.revealed').count(),5);
      }
      await interactionRound(page,game);
      assert.equal(await page.locator('main .story-reward').getAttribute('data-stage'),String(n));
      await page.click('#next');
    }
    await page.waitForSelector('#battleResult[open]');
    assert.equal(await page.locator('#learned .english-review').count(),size);
    if(width===1024)await page.screenshot({path:'.tmp/screenshots/phase3-'+id+'-result.png'});
    if(width>=1024){
      const exit=await page.locator('#battleResult .park-home').boundingBox();
      assert(exit.y+exit.height<=height,id+' result home '+JSON.stringify(exit));
    }
    if(animal)assert.equal(await page.locator('#battleResult .zoo-friend.revealed').count(),size);
    await page.click('#again');await ready(page);
    assert.equal(await page.locator('.matched').count(),0);
    console.log('PASS',id,level,width);
  }
}
function forestRules(){
  const original=[level,mode,optionCount,deck,index,shown,previous];
  const seen=new Set();
  for(level of ['easy','standard','challenge']){
    const saved=Park.read(historyKey());
    for(mode of ['match','word'])for(optionCount of [2,3]){
      let last=[];
      for(let i=0;i<1000;i++){
        deck=forestDeck();
        const ids=deck.map(q=>q.s);
        if(new Set(ids).size!==5 || ids.some(id=>last.includes(id)))throw Error('repeated '+ids);
        if(level==='challenge' && deck.filter(q=>contrasts[q.s]).length!==3)throw Error('final count');
        if(level==='standard' && deck.filter(q=>q.art).length!==3)throw Error('vowel count');
        for(index=0;index<5;index++){
          const q=deck[index];
          seen.add(q.s);
          if(new Set(q.options).size!==optionCount || !q.options.includes(q.s))throw Error('options');
          const [key,,,term]=hangulLine(prompt());
          if(!SoheeLines['hangul/'+key])throw Error(key);
          if(mode==='word' && level!=='easy' && term!==q.word)throw Error('answer exposed');
        }
        Park.write(historyKey(),JSON.stringify([ids,last]));
        last=ids;
      }
    }
    Park.write(historyKey(),saved || '[]');
  }
  [level,mode,optionCount,deck,index,shown,previous]=original;
  return seen.size;
}
async function forest(page,base){
  for(const [value,width,height] of sizes){
    await page.setViewportSize({width,height});
    await page.goto(base+'?hero='+(width<500?'dogyeom':'jeongwon'));
    await ready(page);
    if(width===1200)assert.equal(await page.evaluate(forestRules),36);
    const modeValue=width===1280?'match':'word', count=width===320?'2':'3';
    await page.click('#settings');
    await page.selectOption('#forestLevel',value);
    await page.selectOption('#modeSelect',modeValue);
    await page.selectOption('#countSelect',count);
    await page.click('#apply');
    await ready(page);
    await page.reload();await ready(page);
    assert.deepEqual(await page.evaluate(()=>[level,mode,optionCount]),[value,modeValue,+count]);
    if(width===1024 || width===1280)await verifyVoice(page,'battle');
    const target=await page.locator('#forest .park-home').boundingBox();
    assert(target.width>=64 && target.height>=64);
    if(width===1024 || width===320)await page.screenshot({path:'.tmp/screenshots/phase3-battle-'+width+'.png'});
    for(let n=0;n<5;n++){
      const answer=await page.evaluate(()=>deck[index].s);
      const buttons=page.locator('#choices button');
      const right=buttons.filter({hasText:answer});
      assert.equal(await right.count(),1);
      if(n===0){
        const wrong=buttons.filter({hasNotText:answer}).first();
        await wrong.click();assert.equal(await page.locator('.keycap.hint').count(),0);
        await wrong.click();assert.equal(await page.locator('.keycap.hint').count(),1);
        assert.equal(await page.locator('#arena').getAttribute('data-done'),'0');
        await page.click('#settings');await page.click('#parentClose');
      }
      const spoken=await page.evaluate(()=>prompt());
      await right.click();await page.waitForSelector('#next');
      assert.equal(await page.evaluate(()=>prompt()),spoken);
      assert.equal(await page.locator('#arena').getAttribute('data-done'),String(n+1));
      await page.click('#next');
    }
    await page.waitForSelector('#result:not([hidden])');
    await page.click('#again');await ready(page);
    assert.equal(await page.locator('#arena').getAttribute('data-done'),'0');
    console.log('PASS battle',value,width);
  }
}
(async()=>{
  const server=createServer();
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({reducedMotion:'reduce',serviceWorkers:'block'});
    page.setDefaultTimeout(6000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>localStorage.setItem('kids-park.sound','off'));
    for(const id of process.argv.length>2?process.argv.slice(2):['animal-listen','battle','alphabet-dino']){
      const base='http://127.0.0.1:'+server.address().port+'/kids-game/games/'+findGame(id).area+'/'+id+'/';
      if(id==='battle')await forest(page,base);
      else await memory(page,id,base);
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();server.close();}
})();
