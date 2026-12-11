const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { ROOT } = require('./serve.cjs');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const ctx = vm.createContext({ document: { currentScript: { src: 'https://example.test/kids-game/shared/park.js' } }, URL, URLSearchParams, CharacterCatalog: {}, location: { search: '' }, window: { addEventListener() {} } });
vm.runInContext(read('shared/park.js') + ';globalThis.games = Park.games;', ctx);
vm.runInContext(read('shared/voice/sohee/lines.js') + ';globalThis.lines = SoheeLines;', ctx);
assert.equal(ctx.games.length, 16);
assert.equal(new Set(ctx.games.map(g => g.id)).size, 16);
for (const area of ['hangul', 'numbers', 'inference', 'thinking']) assert.equal(ctx.games.filter(g => g.area === area).length, 4);
const pages = ['index.html', 'offline.html', ...ctx.games.map(g => `games/${g.area}/${g.id}/index.html`)];
for (const file of pages) {
  const html = read(file);
  assert.match(html, /rel="manifest"/);
  for (const [, ref] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
    if (/^(https?:|data:)/.test(ref)) continue;
    const target = path.resolve(ROOT, path.dirname(file), ref.split(/[?#]/)[0]);
    assert.ok(fs.existsSync(target), `${file}: missing ${ref}`);
  }
}
let voices = 0;
for (const speaker of ['sohee', 'vivian']) {
  for (const key of Object.keys(ctx.lines)) {
    const file = path.join(ROOT, 'shared/voice', speaker, key + '.ogg');
    const bytes = fs.readFileSync(file);
    assert.equal(bytes.subarray(0, 4).toString(), 'OggS', file);
    assert.ok(bytes.length > 1000, file);
    voices++;
  }
}
assert.equal(Object.keys(ctx.lines).filter(key => key.startsWith('battle/')).length, 31);
const manifest = JSON.parse(read('manifest.webmanifest'));
assert.equal(manifest.scope, './');
assert.equal(manifest.display, 'standalone');
assert.ok(manifest.icons.some(icon => icon.purpose === 'maskable'));
for (const icon of manifest.icons) assert.ok(fs.existsSync(path.join(ROOT, icon.src)));
console.log(`Static checks passed: ${ctx.games.length} games, ${pages.length} pages, ${voices} voice recordings.`);
