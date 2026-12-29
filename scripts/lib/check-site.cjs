const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { ROOT, readCatalog, gameDirectory } = require('./catalog.cjs');
function checkSite(root = ROOT) {
  const read = file => fs.readFileSync(path.join(root, file), 'utf8');
  const catalog = readCatalog(root);
  const registered = new Set(catalog.games.map(gameDirectory));
  for (const game of catalog.games) {
    assert.ok(!game.scaffold, `${game.id}: unfinished scaffold; implement the approved design before publishing`);
    for (const file of ['DESIGN.md', 'game.js', 'index.html']) assert.ok(fs.existsSync(path.join(root, gameDirectory(game), file)), `${game.id}: missing ${file}`);
    if (game.test.driver === 'custom') {
      const file = path.join(root, gameDirectory(game), game.test.file);
      assert.ok(fs.existsSync(file), `${game.id}: missing custom browser test`);
      assert.equal(typeof require(file).complete, 'function', `${game.id}: custom test must export complete(page, game)`);
    }
  }
  for (const area of fs.readdirSync(path.join(root, 'games'), { withFileTypes: true })) {
    if (!area.isDirectory()) continue;
    for (const folder of fs.readdirSync(path.join(root, 'games', area.name), { withFileTypes: true })) {
      if (!folder.isDirectory()) continue;
      const directory = `games/${area.name}/${folder.name}`;
      const executable = ['index.html', 'game.js'].some(file => fs.existsSync(path.join(root, directory, file)));
      assert.ok(!executable || registered.has(directory), `Unregistered game: ${directory}`);
    }
  }
  const pages = ['index.html', 'offline.html', 'voice-review.html', ...catalog.games.map(game => gameDirectory(game) + '/index.html')];
  function references(html, source) {
    for (const [, ref] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
      if (/^(https?:|data:)/.test(ref)) continue;
      const target = path.resolve(root, path.dirname(source), ref.split(/[?#]/)[0]);
      assert.ok(target.startsWith(path.resolve(root) + path.sep), `${source}: reference leaves repository`);
      assert.ok(fs.existsSync(target), `${source}: missing ${ref}`);
    }
  }
  for (const file of pages) {
    const html = read(file);
    assert.match(html, /rel="manifest"/);
    references(html, file);
  }
  for (const game of catalog.games) references(game.art, 'index.html');
  const context = vm.createContext({});
  vm.runInContext(read('shared/voice/sohee/lines.js') + ';globalThis.lines = SoheeLines;', context);
  const lines = Object.entries(context.lines);
  assert.ok(lines.length, 'No narration scripts');
  vm.runInContext(read('shared/story-rewards-data.js') + ';globalThis.storyThemes=StoryRewardThemes;', context);
  for (const game of catalog.games.filter(game => game.reward)) {
    const theme = context.storyThemes[game.reward];
    assert.ok(theme && theme.lines.length === 6 && theme.icons.length === 5, `${game.id}: invalid story theme`);
    theme.lines.forEach((text, i) => assert.equal(context.lines[`story/${game.reward}-${i}`], text, `${game.id}: story script mismatch`));
  }
  let voices = 0;
  const voiceSettings = JSON.parse(read('config/voice-generation.json'));
  const englishPronunciation = JSON.parse(read('config/english-pronunciation.json'));
  const numberPronunciation = JSON.parse(read('config/number-pronunciation.json'));
  const recordings = JSON.parse(read('config/voice-recordings.json'));
  for (const speaker of ['sohee', 'vivian']) for (const [key, words] of lines) {
    assert.match(key, /^[a-z0-9-]+\/[a-z0-9-]+$/);
    assert.ok(typeof words === 'string' && words.trim(), `Empty narration: ${key}`);
    const file = path.join(root, 'shared/voice', speaker, key + '.ogg');
    const bytes = fs.readFileSync(file);
    assert.equal(bytes.subarray(0, 4).toString(), 'OggS', file);
    assert.ok(bytes.length > 1000, file);
    const recording = recordings[speaker + '/' + key];
    assert.ok(recording, 'Missing recording history: ' + speaker + '/' + key);
    assert.equal(recording.text, words, 'Narration script changed: ' + key);
    const shortCount = /^park\/count-(?:[1-9]|1[0-9]|20)$/.test(key);
    const countSeed = ['sohee/park/count-1','sohee/park/count-3','vivian/park/count-4'].includes(speaker + '/' + key) ? 328 : voiceSettings.seed;
    const shortThree = speaker === 'sohee' && key === 'park/count-3';
    const expected = shortCount ? { ...voiceSettings, seed: shortThree ? 329 : countSeed, max_tokens: shortThree ? 24 : 48, terminal_punctuation: '.', style: 'Speak one Korean number clearly and warmly for a young child, once, then stop.', ...numberPronunciation[speaker + '/' + key] } : key.startsWith('english/') ? { ...voiceSettings, language: 'en', max_tokens: 48, terminal_punctuation: '.', style: 'Speak in clear, friendly American English for a young child. Say the single letter name or word once, then stop.', ...englishPronunciation[speaker + '/' + key] } : voiceSettings;
    assert.deepEqual(recording.settings, expected, 'Narration settings changed: ' + key);
    assert.equal(recording.audio_sha256, crypto.createHash('sha256').update(bytes).digest('hex'), 'Recording changed: ' + key);
    voices++;
  }
  const f1 = JSON.parse(read('config/f1-learning.json'));
  for (const [key, text] of lines) {
    if (/^(english\/|park\/count-\d+$)/.test(key)) assert.equal(f1['f1/'+key]?.text, text, key);
  }
  for (const [id, item] of Object.entries(f1)) {
    assert.match(id, /^f1\/(english|park|hangul|tools)\/[a-z0-9-]+$/);
    const bytes = fs.readFileSync(path.join(root, 'shared/voice', id+'.ogg'));
    assert.equal(bytes.subarray(0,4).toString(), 'OggS', id);
    assert.equal(item.audio_sha256, crypto.createHash('sha256').update(bytes).digest('hex'), id);
    voices++;
  }
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope, './');
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.icons.some(icon => icon.purpose === 'maskable'));
  for (const icon of manifest.icons) assert.ok(fs.existsSync(path.join(root, icon.src)));
  return { games: catalog.games.length, pages: pages.length, voices };
}
module.exports = { checkSite };
