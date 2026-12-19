const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { chromium } = require('playwright');
const { catalog } = require('./lib/browser-games.cjs');
const { createServer } = require('./serve.cjs');
(async () => {
  const context = vm.createContext({ SoheeLines: { 'battle/good': '검사' } });
  vm.runInContext(fs.readFileSync('shared/activity-validation.js', 'utf8') + ';globalThis.validation=ActivityValidation;', context);
  const validation = context.validation;
  vm.runInContext(fs.readFileSync('shared/hangul/words.js', 'utf8') + ';globalThis.legacyBank=bank;globalThis.legacyClips=clips;', context);
  const linesContext = vm.createContext({});
  vm.runInContext(fs.readFileSync('shared/voice/sohee/lines.js', 'utf8') + ';globalThis.lines=SoheeLines;', linesContext);
  assert.ok(context.legacyBank.length >= 5);
  assert.equal(new Set(context.legacyBank.map(q => q.s)).size, context.legacyBank.length);
  for (const q of context.legacyBank) assert.ok(q.word.startsWith(q.s) && q.emoji);
  for (const file of Object.values(context.legacyClips)) assert.ok(linesContext.lines['hangul/' + file.replace(/\.ogg$/, '')], 'Missing legacy narration ' + file);
  assert.throws(() => validation.deck([]));
  const question = { id: 'one', answer: 'a', prompt: '검사', label: '검사', voice: 'good' };
  assert.throws(() => validation.deck(Array(5).fill(question), true));
  assert.throws(() => validation.voice('missing'));
  assert.throws(() => validation.choices([{ key: 'a', label: '가' }, { key: 'a', label: '나' }], 'a'));
  assert.throws(() => validation.choices([{ key: 'a', label: '가' }, { key: 'b', label: '나' }], 'c'));
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce', serviceWorkers: 'block' });
    await page.addInitScript(() => localStorage.setItem('kids-park.sound', 'off'));
    let total = 0;
    for (const game of catalog.games.filter(game => ['battle', 'lesson'].includes(game.engine))) {
      await page.goto('http://127.0.0.1:' + server.address().port + '/kids-game/games/' + game.area + '/' + game.id + '/');
      await page.waitForFunction(() => !ParkCountdown.showing);
      total += await page.evaluate(({engine, driver}) => {
        const questions = activity.deck();
        ActivityValidation.deck(questions, engine === 'battle');
        if (driver === 'interaction') return questions.length;
        const el = (tag, className, text) => {
          const element = document.createElement(tag);
          element.className = className || '';
          if (text !== undefined) element.textContent = text;
          return element;
        };
        for (const q of questions) {
          let count = 0;
          if (engine === 'lesson') {
            ActivityValidation.voice(activity.voice);
            if (q.voice) ActivityValidation.voice(q.voice[0], q.voice[2] || 'park');
          }
          activity.show(q, {
            board: el('div'), feedback: el('p'), el,
            choices(options, answer, callback) {
              ActivityValidation.choices(options, answer);
              if (++count > 30) throw new Error('Question does not finish');
              if (Array.isArray(q.answer) && callback) callback(options.find(option => String(option.key) === String(answer)));
            },
            picture(markup, label, className) { const element = el('div', className); element.innerHTML = markup; element.setAttribute('aria-label', label); return element; },
            numbers: typeof numbers === 'function' ? numbers : undefined,
            hero: Park.characters[Park.hero], isPlaying: () => true,
            win() {}, success() {}, optionalHint() {}, question(text, voice) { ActivityValidation.voice(voice, 'battle'); },
          });
          if (!count) throw new Error('Question has no choices');
        }
        if (engine === 'battle') {
          for (const action of [() => BattleArt.icon('missing-art'), () => BattleArt.puzzle('missing-art')]) {
            let failed = false;
            try { action(); } catch { failed = true; }
            if (!failed) throw new Error('Missing art was accepted');
          }
        }
        return questions.length;
      }, {engine:game.engine,driver:game.test.driver});
    }
    console.log('Content validation passed for', total, 'questions and invalid-data fixtures.');
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
