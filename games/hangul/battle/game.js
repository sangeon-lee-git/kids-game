'use strict';
// Time offsets in milliseconds from the answer tap. Only the last hit scores.
const attacks = ['punch', 'kick', 'beam', 'combo', 'wave'];
const hits = { punch:[210], kick:[250], beam:[260], combo:[140,340], wave:[300], guard:[185] };
const arena = $('arena'), player = $('player'), rival = $('opponent');
const effects = $('magic'), pen = effects.getContext('2d');
const poses = new Image(), cross = new Image(), actors = new Image();
poses.src = 'poses.png';
cross.src = 'cross.png';
actors.src = 'actors.png';
let frame, activeSound, guardTimer;

function stopImpact() {
  activeSound?.stop();
  activeSound = null;
}
function impactSound(kind) {
  if (!sound || !audioContext || !$('parent').hidden) return;
  stopImpact();
  const [start, end, length] = {
    punch:[235,48,.095], kick:[420,66,.13], beam:[1650,240,.14],
    combo:[330,80,.08], wave:[700,45,.22], guard:[630,1180,.09]
  }[kind];
  const osc = audioContext.createOscillator(), gain = audioContext.createGain();
  const now = audioContext.currentTime;
  osc.type = kind === 'beam' ? 'sawtooth' : 'triangle';
  osc.frequency.setValueAtTime(start, now);
  osc.frequency.exponentialRampToValueAtTime(end, now + length);
  gain.gain.setValueAtTime(.001, now);
  gain.gain.linearRampToValueAtTime(kind === 'beam' ? .025 : .075, now + .005);
  gain.gain.exponentialRampToValueAtTime(.001, now + length);
  osc.connect(gain).connect(audioContext.destination);
  osc.start(now);
  osc.stop(now + length);
  activeSound = osc;
  osc.onended = () => {
    if (activeSound === osc) activeSound = null;
    gain.disconnect();
  };
}

function clearCombat() {
  clearTimeout(guardTimer);
  cancelAnimationFrame(frame);
  stopImpact();
  pen.clearRect(0, 0, effects.width, effects.height);
  player.removeAttribute('data-pose');
  player.style.transform = rival.style.transform = rival.style.opacity = '';
  arena.removeAttribute('data-move');
  arena.removeAttribute('data-impact');
}
const clamp = n => Math.min(1, Math.max(0, n));
function star(x, y, size, color, rays = 8) {
  pen.fillStyle = color;
  pen.beginPath();
  for (let i = 0; i < rays * 2; i++) {
    const a = i * Math.PI / rays, r = i % 2 ? size * .43 : size;
    pen.lineTo(Math.round(x + Math.sin(a)*r), Math.round(y - Math.cos(a)*r));
  }
  pen.closePath();
  pen.fill();
}
function burst(x, y, age, size, color, finale) {
  const progress = clamp(age / (finale ? 540 : 240));
  if (progress >= 1) return;
  pen.globalAlpha = 1 - progress * progress;
  const radius = size * (1 - progress);
  star(x, y, radius, color);
  star(x, y, radius * .71, '#fff9af');
  star(x, y, radius * .48, 'white', 4);
  const count = finale ? 32 : 12;
  for (let i = 0; i < count; i++) {
    const a = i * 2.4, d = size * (.55 + progress * (1 + i % 4 * .44));
    star(x + Math.sin(a)*d, y + Math.cos(a)*d, size*.12, i%2 ? color : 'white', 4);
  }
  pen.globalAlpha = 1;
}
function bolt(x, end, y, size, color) {
  pen.beginPath();
  pen.moveTo(x,y);
  for (let i=1; i<10; i++) pen.lineTo(x+(end-x)*i/10, y+(i%2 ? 1 : -1)*size*.19);
  pen.lineTo(end,y);
  pen.strokeStyle = color;
  pen.lineWidth = size*.29;
  pen.stroke();
  pen.lineWidth = size*.09;
  pen.strokeStyle = 'white';
  pen.stroke();
}

function starWave(x, end, y, size) {
  const width = end - x;
  const fade = pen.createLinearGradient(x, y, end, y);
  fade.addColorStop(0, '#ff970055');
  fade.addColorStop(1, '#ffbc00');
  pen.fillStyle = fade;
  pen.beginPath();
  pen.moveTo(x, y);
  pen.lineTo(end, y - size*.75);
  pen.lineTo(end, y + size*.75);
  pen.fill();
  for (let i = 1; i <= 3; i++) {
    pen.strokeStyle = i === 3 ? 'white' : '#fff686';
    pen.lineWidth = 3;
    pen.beginPath();
    pen.ellipse(x + width*i/4, y, size*i*.11, size*i*.34, 0, 0, Math.PI*2);
    pen.stroke();
  }
}
function combat(kind) {
  clearCombat();
  arena.dataset.move = kind;
  const guard = kind === 'guard', kick = kind === 'kick', wave = kind === 'wave';
  const ranged = wave || kind === 'beam', quiet = reducedMotion() || arena.classList.contains('gentle');
  const times = hits[kind], last = times.at(-1);
  const start = performance.now();
  let sounded = 0;
  if (sound && window.AudioContext) {
    try {
      audioContext ||= new AudioContext();
      if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    } catch { /* Visual feedback still works without audio. */ }
  }
  // Work at a low pixel resolution. Derive contact from the two sprite boxes,
  // including the narrower gap between fighters in portrait mode.
  const area = arena.getBoundingClientRect(), p = player.getBoundingClientRect();
  const r = rival.getBoundingClientRect(), unit = area.width / 420;
  effects.width = 420;
  effects.height = Math.round(area.height / unit);
  pen.imageSmoothingEnabled = false;
  const hand = (p.left - area.left + p.width*.91) / unit;
  const targetX = (r.left - area.left + r.width*.14) / unit;
  const targetY = (r.top - area.top + r.height*(kick ? .48 : .62)) / unit;
  const handY = (p.top - area.top + p.height*(kick ? .50 : .51)) / unit;
  const size = Math.min(35, effects.height*.18);
  function draw(now) {
    const t = quiet ? last : now-start;
    pen.clearRect(0,0,effects.width,effects.height);
    while (sounded < times.length && t >= times[sounded]) {
      sounded++;
      if (!quiet || sounded === times.length) impactSound(kind);
      if (sounded === times.length) AnswerEffects.show(!guard);
      if (!guard && sounded === times.length) {
        updateMeter();
        if (!quiet) arena.dataset.impact = kind;
      }
    }
    const first = kind === 'combo' && t < 240;
    const age = t - (first ? times[0] : last);
    const x = guard ? hand : targetX;
    const y = guard ? handY : targetY - (first ? size*.30 : 0);
    if (guard) {
      if (!quiet && age < 0) bolt(targetX, targetX+(hand-targetX)*t/last, y, size*.6, '#ac80ff');
      pen.fillStyle = '#0063b9';
      pen.strokeStyle = '#81ffff';
      pen.lineWidth = 3;
      pen.beginPath();
      for (const [dx,dy] of [[0,-1], [.7,-.65],[.55,.5],[0,1],[-.55,.5],[-.7,-.65]]) pen.lineTo(x+dx*size,y+dy*size);
      pen.closePath();
      pen.fill();
      pen.stroke();
      star(x,y,size*.48,'#e2ffff',4);
      if (age >= 0 && !quiet) burst(x+size*.64,y,age,size*.56,'cyan');
    } else if (quiet) {
      star(x,y,size,'#ffd436',5);
      star(x,y,size*.6,'#fffce5',5);
      if (wave) rival.style.opacity = 0;
    } else {
      const reach = clamp((age+115)/115) * (1-clamp((age-60)/(first ? 40 : 145)));
      const lift = kick ? Math.sin(reach*Math.PI)*size*.65 : 0;
      if (reach > 0 || (ranged && t > 80 && age < 180)) {
        player.dataset.pose = ranged ? 'cast' : kick ? 'kick' : first ? 'cross' : 'punch';
      } else if (age < 0) player.dataset.pose = 'ready';
      else player.removeAttribute('data-pose');
      const dx = ranged ? 0 : (x-hand)*reach;
      const dy = ranged ? (y-handY)*clamp(t/120)*(1-clamp((age-60)/140)) : (y-handY)*reach-lift;
      player.style.transform = 'translate('+dx*unit+'px,'+dy*unit+'px)';
      if (ranged && age < 160) {
        const tip = hand+(x-hand)*clamp((age+100)/100);
        const color = wave ? '#ffb500' : '#00bfff';
        if (tip > hand) {
          if (wave) starWave(hand, tip, handY+dy, size);
          else bolt(hand, tip, handY+dy, size, color);
        }
        star(tip,handY+dy,size*clamp(t/last)*(wave ? 1.15 : .6),color,5);
        star(tip,handY+dy,size*clamp(t/last)*.4,'white',5);
      }
      if (kick && reach > .2) {
        pen.beginPath();
        pen.arc(hand+dx-size, handY+dy, size*1.05,-1.9,.98);
        pen.arc(hand+dx-size*1.32,handY+dy,size*1.15,.89,-1.62,true);
        pen.fillStyle = '#ffac23';
        pen.fill();
      }
      if (!ranged && age > -120 && age < 90) {
        for (let i=0;i<7;i++) {
          pen.fillStyle = i%2 ? '#fff1b0' : '#d59958';
          pen.fillRect(74-i*reach*6, effects.height*.85-(i%3)*reach*5,5,4);
        }
      }
      if (age >= 0) {
        const bounce = Math.sin(Math.PI*clamp((age-60)/(first ? 40 : 185)));
        rival.style.transform = 'translate('+bounce*12+'%,'+bounce*(kick ? -14 : -4)+'%) scale('+(1-bounce*.15)+','+(1+bounce*.06)+')';
        burst(x,y,age,size*(first ? .65 : wave ? 1.4 : 1),kind==='beam' ? '#23e9ff' : '#ff9418',wave);
        if (wave && age > 60) {
          const f = clamp((age-60)/440);
          rival.style.opacity = 1-clamp(f*6);
          const w = r.width/unit;
          const cx = (r.left-area.left)/unit+w*(.355+.28*f);
          const cy = (r.top-area.top)/unit+w*(.08+.48*f*f-.19*Math.sin(f*Math.PI));
          pen.globalAlpha = 1-f*f;
          if (actors.naturalWidth) pen.drawImage(actors,actors.naturalWidth*.678,actors.naturalHeight*.53,
            actors.naturalWidth*.145,actors.naturalHeight*.12,cx,cy,w*.29,w*.24);
          pen.globalAlpha = 1;
          burst(targetX+w*.35,y,age-60,size*1.5,'#ffda25',true);
        }
      }
    }
    if (!quiet && t < last + (wave ? 620 : 290)) frame = requestAnimationFrame(draw);
    else if (guard) guardTimer = setTimeout(clearCombat, quiet ? 460 : 60);
  }
  draw(start);
}

// Only this game expands the shared beginner vocabulary.
const forestWords = [
  ["거미","geo"],
  ["구두","gu"],
  ["그네","geu"],
  ["기차","gi"],
  ["너구리","neo"],
  ["리본","ri"],
  ["모자","mo"],
  ["버스","beo"],
  ["부엉이","bu"],
  ["시계","si"],
  ["감자","gam"],
  ["공룡","gong"],
  ["국수","guk"],
  ["달팽이","dal"],
  ["목도리","mok"],
  ["물고기","mul"],
  ["밥솥","bap"],
  ["산타","san"],
  ["양말","yang"],
  ["연필","yeon"],
  ["잠자리","jam"],
  ["컵케이크","keop"]
].map(([word,art]) => ({s:word[0],word,art}));
const vowels = forestWords.slice(0,10);
const endings = forestWords.slice(10);
const otherEndings = {감:'강',공:'곰',국:'군',달:'담',목:'몸',물:'문',밥:'밤',산:'삼',양:'약',연:'열',잠:'장',컵:'컷'};
const baseOf = s => String.fromCharCode(s.charCodeAt(0) - (s.charCodeAt(0)-44032)%28);
const contrasts = Object.fromEntries(endings.map(({s})=>[s,[baseOf(s),otherEndings[s]]]));
const plain = bank.concat(vowels).filter(q => endings.some(e=>baseOf(e.s)===q.s));
const vowelChoices = {거:'가',구:'기',그:'거',기:'구',너:'나',리:'라',모:'마',버:'바',부:'버',시:'사'};
let level = ['easy','standard','challenge'].includes(Park.read('battle.level')) ? Park.read('battle.level') : 'standard';
mode = Park.read('battle.mode')==='word'?'word':'match';
optionCount = Park.read('battle.count')==='2'?2:3;
const historyKey = () => 'battle.recent.'+level;
let previous, shown;
function forestDeck() {
  try {previous=JSON.parse(Park.read(historyKey()));} catch {previous=null;}
  if (!Array.isArray(previous) || !previous.every(Array.isArray)) previous=[];
  shown=[];
  const rank = q => previous[0]?.includes(q.s) ? 2 : previous[1]?.includes(q.s) ? 1 : 0;
  const take = (list,n) => shuffle(list).sort((a,b)=>rank(a)-rank(b)).slice(0,n);
  const pool = level==='easy' ? take(bank,5) : level==='standard'
    ? take(bank,2).concat(take(vowels,3)) : take(plain,2).concat(take(endings,3));
  const positions=shuffle(Array.from({length:5},(_,i)=>i%optionCount));
  return shuffle(pool).map((q,i)=>{
    const similar = level==='challenge' ? contrasts[q.s] || endings.filter(e=>baseOf(e.s)===q.s).map(e=>e.s)
      : level==='standard' && vowelChoices[q.s] ? [vowelChoices[q.s]] : [];
    const distractors = [...new Set([...similar,...shuffle(bank).map(x=>x.s)])].filter(s=>s!==q.s);
    const options = shuffle(distractors.slice(0,optionCount-1));
    options.splice(positions[i],0,q.s);
    return {...q,options};
  });
}
function drawTarget(q) {
  const target=$('target');
  target.textContent=mode==='match'?q.s:q.emoji || '';
  target.removeAttribute('style');
  if(mode==='word' && q.art){
    const pos={mo:'100% 0',gu:'0 100%',bu:'100% 100%'}[q.art];
    target.style.background=pos ? 'url(../blocks/words.png) '+pos+'/300% 200% no-repeat' :
      'url(../blocks/words/'+q.art+'.webp) center/contain no-repeat';
  }
  target.setAttribute('aria-label',mode==='match'?q.s:q.word);
  $('question').textContent=mode==='match'?'같은 글자를 찾아줘!':q.word+'의 첫 글자는?';
}
function prompt() {
  // The score advances before the next question appears.
  const current = phase==='between' || phase==='animating' ? index-1 : index;
  const q = deck[Math.min(current, deck.length - 1)];
  if (mode==='word' && level!=='easy') return q.word+'. 첫 글자를 찾아 줘.';
  return mode==='match' ? q.s+'. 같은 글자를 찾아 줘.' : q.word+'. '+q.s+'. 첫 글자를 찾아 줘.';
}
function resetEffects() {
  clearTimeout(nextTimer);
  effectTimers.forEach(clearTimeout);
  effectTimers = [];
  clearCombat();
}
function render() {
  resetEffects();
  $('battleLesson').classList.remove('waiting-next');
  mistakes = 0;
  const q = deck[index];
  $('progress').textContent = (index + 1) + ' / 5';
  $('progress').setAttribute('aria-label', round + '번째 탐험, 5문제 중 ' + (index + 1) + '번째');
  $('arena').dataset.place = index;
  $('arena').dataset.hero = Park.hero;
  drawTarget(q);
  if (!shown.includes(q.s)) {
    shown.push(q.s);
    Park.write(historyKey(),JSON.stringify([shown,...previous.slice(0,1)]));
  }
  $('feedback').textContent = '';
  updateMeter();
  const options = q.options.map(s=>({s}));
  $('choices').style.gridTemplateColumns = `repeat(${optionCount},1fr)`;
  $('choices').replaceChildren();
  options.forEach((item) => {
    const b = document.createElement('button');
    b.className = 'keycap';
    b.textContent = item.s;
    b.setAttribute('aria-label', item.s + ' 선택');
    b.onclick = () => choose(item.s, b);
    $('choices').append(b);
  });
  const old = $('next');
  if (old) old.remove();
}
function updateMeter() {
  const left = 5 - index;
  $('rivalFill').style.width = left * 20 + '%';
  $('rivalMeter').setAttribute('aria-valuenow', left * 20);
  $('arena').dataset.done = index;
}
function choose(letter, button) {
  if (phase !== 'playing') return;
  const q = deck[index];
  if (letter !== q.s) {
    mistakes++;
    combat('guard');
    if(mode==='word'){
      const start=document.createElement('mark');
      start.textContent=q.s;
      $('question').replaceChildren(start,q.word.slice(1)+'의 첫 글자는?');
    }
    button.classList.remove('wrong');
    void button.offsetWidth;
    button.classList.add('wrong');
    $('feedback').textContent =
      mistakes >= 2
        ? '초록 테두리 글자를 함께 눌러 볼까요?'
        : level==='challenge' ? '글자 아래 받침을 살펴봐!' : level==='standard' ? '모음의 방향을 살펴봐!' : '맨 앞 글자를 살펴봐!';
    say(prompt());
    if (mistakes >= 2)
      [...$('choices').children]
        .find((b) => b.textContent === q.s)
        .classList.add('hint');
    return;
  }
  phase = 'animating';
  button.classList.add('correct');
  [...$('choices').children].forEach((b) => (b.disabled = true));
  const move = attacks[index];
  index++;
  hangulStory.update(index);
  $('feedback').textContent = hangulStory.theme.lines[index];
  storySpeech(index);
  combat(move);
  nextTimer = setTimeout(() => {
    phase = 'between';
    const b = document.createElement('button');
    b.id = 'next';
    b.className = 'primary';
    b.textContent = index === 5 ? hangulStory.theme.resultButton : '다음 문제 →';
    b.onclick = () => {
      if (phase !== 'between') return;
      if (index === 5) finish();
      else {
        phase = 'playing';
        render();
        $('listen').focus();
        say(prompt());
      }
    };
    $('feedback').after(b);
    $('battleLesson').classList.add('waiting-next');
    if ($('parent').hidden) b.focus();
  }, reducedMotion() || $('arena').classList.contains('gentle') ? 0 : 560);
}
function finish() {
  resetEffects();
  phase = 'result';
  $('resultBadge').textContent = round + '번째 숲속 탐험 완료';
  $('resultTitle').textContent =
    round >= 3 ? '이제 잠깐 쉬어 가요!' : '멋진 한글 히어로!';
  $('resultText').textContent =
    round >= 3
      ? '세 판이나 연습했어요! 몸을 쭉 펴고, 오늘 만난 글자를 함께 읽어 보세요.'
      : '숲속 친구들이 모두 나왔어요. 오늘 만난 글자를 함께 읽어 보세요!';
  $('learned').textContent = deck.map((x) => x.s).join(' ');
  $('again').hidden = round >= 3;
  storyResult();
  if (round >= 3) $('resultTitle').textContent = '이제 잠깐 쉬어 가요!';
  openModal('result');
  if (sound) {
    const lines = [hangulStory.voice(5)];
    const rest = '참 잘했어! 이제 잠깐 쉬자.';
    if (round >= 3) lines.push([clips[rest].slice(0, -4), rest, 'hangul']);
    Park.narrate(lines);
  }
}
function begin() {
  stopVoice();
  resetStory();
  // The pixel arena presents the shared story progress and narration.
  hangulStory.root.hidden = true;
  deck = forestDeck();
  index = 0;
  phase = 'playing';
  $('again').textContent = '다음 모험으로!';
  render();
  $('listen').focus();
  if (sound) Park.narrate([hangulStory.voice(0), hangulLine(prompt())]);
}
$('listen').onclick = () => {
  if (deck.length) say(prompt(), Park.voiceChoice(), true);
};
$('settings').addEventListener('click',()=>{ $('forestLevel').value=level; });
$('apply').addEventListener('click',()=>{
  level=$('forestLevel').value;
  Park.write('battle.level',level);
  Park.write('battle.mode',$('modeSelect').value);
  Park.write('battle.count',$('countSelect').value);
});
startHangul();
$('sound').addEventListener('click', stopImpact);
$('settings').addEventListener('click', () => {
  clearCombat();
  updateMeter();
});
$('apply').addEventListener('click', resetEffects);
window.addEventListener('park:leave', resetEffects);
window.addEventListener('pagehide', resetEffects);
