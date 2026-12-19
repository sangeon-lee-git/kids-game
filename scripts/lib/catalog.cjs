const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const ROOT = path.resolve(__dirname, '../..');
const slug = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const drivers = {
  battle: ['battle-choice', 'battle-steps', 'battle-compare', 'interaction', 'custom'],
  lesson: ['lesson', 'custom'],
  'hangul-battle': ['hangul-battle', 'custom'],
  'hangul-pairs': ['hangul-pairs', 'custom'],
};
function readCatalog(root = ROOT) {
  const catalog = JSON.parse(fs.readFileSync(path.join(root, 'config/games.json'), 'utf8'));
  assert.ok(catalog.areas && Object.keys(catalog.areas).length, 'No areas in config/games.json');
  for (const [id, area] of Object.entries(catalog.areas)) {
    assert.match(id, slug, 'Invalid area ID');
    for (const key of ['name', 'symbol', 'color']) assert.ok(typeof area[key] === 'string' && area[key].trim(), `${id}: missing ${key}`);
  }
  assert.ok(Array.isArray(catalog.games) && catalog.games.length, 'No registered games');
  const interactions = JSON.parse(fs.readFileSync(path.join(root, 'config/interactions.json'), 'utf8'));
  const ids = new Set();
  for (const game of catalog.games) {
    assert.match(game.id, slug, 'Invalid game ID');
    assert.ok(!ids.has(game.id), `Duplicate game ID: ${game.id}`);
    ids.add(game.id);
    assert.ok(Object.hasOwn(catalog.areas, game.area), `${game.id}: unknown area ${game.area}`);
    for (const key of ['name', 'description', 'skill', 'art']) assert.ok(typeof game[key] === 'string' && game[key].trim(), `${game.id}: missing ${key}`);
    assert.ok(Object.hasOwn(interactions, game.interaction), `${game.id}: unknown interaction ${game.interaction}`);
    assert.ok(Object.hasOwn(drivers, game.engine), `${game.id}: unknown engine ${game.engine}`);
    if (game.stylesheet) assert.match(game.stylesheet, /^[a-z][a-z0-9-]*\.css$/, `${game.id}: stylesheet must be a local CSS file`);
    if (game.reward) {
      assert.ok(['robot', 'puzzle', 'train', 'rescue', 'forest', 'book', 'friends', 'balloon', 'spaceship', 'rocket', 'theater', 'animation', 'garden', 'safari', 'repair', 'picnic', 'dino-hatch', 'zoo', 'rainbow', 'airplane'].includes(game.reward), `${game.id}: unsupported reward ${game.reward}`);
      assert.ok(['battle', 'lesson', 'hangul-battle', 'hangul-pairs'].includes(game.engine), `${game.id}: unsupported story engine`);
    }
    assert.ok(drivers[game.engine].includes(game.test?.driver), `${game.id}: unsupported test driver ${game.test?.driver}`);
    if (game.test.driver === 'custom') assert.match(game.test.file || '', /^[a-z][a-z0-9-]*\.cjs$/, `${game.id}: custom test must be a local .cjs file`);
  }
  return catalog;
}
const gameDirectory = game => `games/${game.area}/${game.id}`;
const areaCount = (catalog, area) => catalog.games.filter(game => game.area === area).length;
module.exports = { ROOT, readCatalog, gameDirectory, areaCount, slug, drivers };
