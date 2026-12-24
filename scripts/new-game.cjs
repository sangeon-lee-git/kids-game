const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { ROOT, readCatalog, slug } = require('./lib/catalog.cjs');
const { buildGames } = require('./build-games.cjs');
function target(options, root) {
  const catalog = readCatalog(root);
  assert.match(options.id || '', slug, 'Use --id with lowercase letters, digits and hyphens');
  assert.ok(Object.hasOwn(catalog.areas, options.area), 'Use --area with a registered area');
  assert.ok(!catalog.games.some(game => game.id === options.id), `Game ID already registered: ${options.id}`);
  return { catalog, folder: path.join(root, 'games', options.area, options.id) };
}
function planGame(options, root = ROOT) {
  const { folder } = target(options, root);
  assert.ok(typeof options.name === 'string' && options.name.trim() && !/[\r\n]/.test(options.name), 'Use --name with the Korean game name');
  assert.ok(!fs.existsSync(folder), 'Game folder already exists; no files were overwritten');
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, 'DESIGN.md'), `# ${options.name} 기획서 · 검토 대기

## 놀이 목표

아이가 익힐 것과 기존 게임과 다른 점을 적는다.

## 한 문제의 장면

태블릿 가로 화면을 기준으로 문제와 삽화의 위치, 안내 음성, 아이가 누를 것, 정답·오답 반응을 적는다.

## 문제와 진행

한 판에 사용할 문제와 정답·보기, 힌트, 완료 조건을 적는다.

## 검토할 장면

- 두 친구로 시작·문제 풀이·완료·다시 시작·집 버튼 복귀
- 태블릿 가로 화면에서 먼저 확인한 뒤 모바일 세로 화면과 PC에서 배치와 조작 확인
- 작은 화면, 소리 끄기, 동작 줄이기, 오프라인
- 이 게임만의 조작과 오답·연속 입력 상황

사용자 검토 및 승인 내용을 기록한 뒤 기본 코드를 초기화한다.
`);
  return folder;
}
function initializeGame(options, root = ROOT) {
  assert.equal(options.approved, true, 'Review DESIGN.md with the user first, then use --approved');
  const { catalog, folder } = target(options, root);
  const design = path.join(folder, 'DESIGN.md');
  assert.ok(fs.existsSync(design), 'Create and review DESIGN.md with pnpm game:new first');
  for (const name of ['game.js', 'index.html']) assert.ok(!fs.existsSync(path.join(folder, name)), `Refusing to overwrite ${name}`);
  const engine = options.engine || 'battle';
  assert.ok(['battle', 'lesson'].includes(engine), 'New games use --engine battle or lesson');
  const name = options.name || fs.readFileSync(design, 'utf8').split('\n')[0].replace(/^#\s*/, '').replace(/\s*기획서.*$/, '').trim();
  const game = { id: options.id, area: options.area, name,
    description: options.description || '승인한 기획에 맞는 놀이 설명을 적어 주세요.',
    skill: options.skill || '학습 목표', art: '<span class="big-symbol">★</span><i>✦</i>',
    engine, interaction: 'choice', test: { driver: engine === 'battle' ? 'battle-choice' : 'lesson' }, scaffold: true };
  const source = fs.readFileSync(path.join(root, 'templates/games', engine + '-game.js'), 'utf8');
  fs.writeFileSync(path.join(folder, 'game.js'), source);
  catalog.games.push(game);
  fs.writeFileSync(path.join(root, 'config/games.json'), JSON.stringify(catalog, null, 2) + '\n');
  buildGames({ root });
  return game;
}
if (require.main === module) {
  const [command, ...args] = process.argv.slice(2).filter(arg => arg !== '--');
  const options = {};
  const allowed = new Set(['area', 'id', 'name', 'engine', 'description', 'skill', 'approved']);
  for (let i = 0; i < args.length; i++) {
    const key = args[i].replace(/^--/, '');
    assert.ok(args[i].startsWith('--') && allowed.has(key), `Unknown option ${args[i]}`);
    if (key === 'approved') options[key] = true;
    else { assert.ok(args[i + 1] && !args[i + 1].startsWith('--'), `Missing value for ${args[i]}`); options[key] = args[++i]; }
  }
  if (command === 'plan') console.log('Design created:', planGame(options));
  else if (command === 'init') {
    const game = initializeGame(options);
    console.log(`Created ${game.id}. Replace the example with the approved game, then remove scaffold from config/games.json. Run pnpm build && pnpm check && pnpm test:smoke.`);
  } else throw new Error('Use pnpm game:new or pnpm game:init');
}
module.exports = { planGame, initializeGame };
