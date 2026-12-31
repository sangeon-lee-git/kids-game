const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function simulate(path) {
  const data = new Map();
  const Park = {
    read:key=>data.get(key), write:(key,val)=>data.set(key,val),
    shuffled(items) {
      const a = items.slice();
      for (let i=a.length-1;i>0;i--) {
        const j = Math.floor(Math.random()*(i+1));
        [a[i],a[j]] = [a[j],a[i]];
      }
      return a;
    },
  };
  const id = path.split('/').pop();
  const star = id==='star-combine';
  const code = ['shared/interactions.js','games/'+path+'/game.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n');
  const activity = vm.runInNewContext(code+'\nactivity',{Park});
  assert.equal(activity.level(),'normal');
  for(const level of ['easy','normal','challenge']) {
    Park.write(id+'.level',level);
    let previous = [], extra;
    for(let turn=0; turn<1000; turn++) {
      const deck = activity.deck();
      assert.equal(deck.length,5);
      const ids = deck.map(q=>q.key);
      assert.equal(new Set(ids).size,5);
      if(turn) assert.equal(ids.filter(key=>previous.includes(key)).length,star&&level==='easy'?4:0);
      previous = ids;
      if(star) {
        const max = {easy:5,normal:10,challenge:20}[level];
        assert.equal(deck[0].missing,'sum');
        if(level==='normal') assert.equal(deck.filter(q=>q.total<=5).length,1);
        if(level==='challenge') {
          assert.equal(deck.filter(q=>q.missing==='sum').length,2);
          for(const side of ['left','right']) assert.ok(deck.some(q=>q.missing===side));
          assert.notEqual(deck[0].extra,extra);
          extra=deck[0].extra;
          Park.write(id+'.lastSide',extra);
        }
        for(const q of deck) {
          assert.equal(q.total,q.a+q.b);
          assert.ok(q.total<=max && q.total>=(level==='challenge'?11:2));
          assert.equal(new Set(q.options).size,3);
          assert.ok(q.options.every(n=>n>=1&&n<=max));
          const valid = q.options.filter(n=>(q.missing==='left'?n:q.a)+(q.missing==='right'?n:q.b)===(q.missing==='sum'?n:q.total));
          assert.equal(valid.length,1);
          assert.equal(valid[0],q.answer);
        }
      } else checkPictures(deck,level);
      deck.forEach(q=>activity.shown(q));
    }
    console.log('PASS',id,level,1000);
  }
}
simulate('numbers/star-combine');

function checkPictures(deck,level) {
  const kinds=new Set();
  for(const [index,q] of deck.entries()) {
    const expected = level==='easy'?1:level==='normal'?2:index<3?3:4;
    assert.equal(q.answer.length,expected);
    assert.equal(new Set(q.answer).size,expected);
    const [a,b]=q.layout;
    kinds.add(expected===1?a:Math.floor(a/2)===Math.floor(b/2)?'row':a%2===b%2?'column':'diagonal');
    for(const [i,options] of q.options.entries()) {
      assert.equal(new Set(options).size,3);
      assert.ok(options.includes(q.answer[i]));
      assert.ok(options.every(x=>Number(x)<q.n*q.n && !q.answer.slice(0,i).includes(x)));
    }
  }
  if(level==='easy') assert.equal(kinds.size,4);
  if(level==='normal') assert.equal(kinds.size,3);
}
simulate('thinking/picture-pieces');

// Cover every admissible layout, including choices rarely sampled during play.
const puzzleSource=fs.readFileSync('games/thinking/picture-pieces/game.js','utf8');
const {pictures,puzzle}=vm.runInNewContext(puzzleSource+'\n;({pictures,puzzle})',{toyLevels:()=>({})});
assert.equal(pictures.length,24);
let layouts=0;
for(const [slot,entry] of pictures.entries()) {
  for(let count=1;count<=4;count++) {
    const codes=entry[count+1].split(' ').filter(Boolean);
    assert.ok(codes.length>0);
    for(const code of codes) {
      const q=puzzle(slot,count,code);
      assert.equal(q.answer.length,count);
      for(const [i,row] of q.options.entries()) {
        const key=Number(row[0]);
        assert.equal(new Set(row).size,3);
        assert.ok(row.every(x=>Number(x)<q.n*q.n&&!q.answer.slice(0,i).includes(x)));
        const visible=Array.from({length:q.n*q.n},(_,j)=>j).filter(j=>!q.answer.slice(i).includes(String(j)));
        assert.ok(visible.some(j=>Math.abs(key%q.n-j%q.n)+Math.abs(Math.floor(key/q.n)-Math.floor(j/q.n))===1));
      }
      layouts++;
    }
  }
}
console.log('PASS all layouts',layouts);
