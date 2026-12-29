const fs = require('node:fs');
const path = require('node:path');
const { ROOT, readCatalog, gameDirectory } = require('./lib/catalog.cjs');
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const engines = {
  battle: { css: ['hangul/field', 'battle-play'], scripts: ['battle-art', 'battle-stage'], end: ['battle-play'], body: 'expansion-game' },
  lesson: { css: ['park', 'play'], scripts: [], end: ['play'], body: 'game-page' },
  'hangul-battle': { css: ['hangul/field'], scripts: ['hangul/words', 'hangul/controls'], end: [], body: 'battle-mode' },
  'hangul-pairs': { css: ['hangul/field'], scripts: ['hangul/words', 'hangul/controls'], end: [], body: 'memory-mode' },
};
function buildGames({ root = ROOT, check = false } = {}) {
  const catalog = readCatalog(root);
  const browserCatalog = { areas: catalog.areas, games: catalog.games.map(({ test, scaffold, ...game }) => game) };
  const files = new Map([['shared/game-catalog.js', '// Generated from config/games.json by scripts/build-games.cjs.\nconst GameCatalog = ' + JSON.stringify(browserCatalog, null, 2) + ';\n']]);
  const interactions = JSON.parse(fs.readFileSync(path.join(root, 'config/interactions.json'), 'utf8'));
  const countByInteraction = Object.keys(interactions).map(id => `| ${id} | ${interactions[id].name} | ${catalog.games.filter(game => game.interaction === id).length} |`).join('\n');
  const markdown = value => String(value).replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/[\r\n]/g, ' ');
  files.set('docs/GAMES.md', '<!-- Generated from config/games.json. Run pnpm build:games. -->\n# 게임별 기획서와 실행 위치\n\n## 조작 방식 분포\n\n| 조작 ID | 이름 | 게임 수 |\n| --- | --- | ---: |\n' + countByInteraction + '\n\n## 게임 목록\n\n| 구역 | 게임 기획서 | 실행 페이지 | 학습 항목 | 주 조작 ID |\n| --- | --- | --- | --- | --- |\n' + catalog.games.map(game => `| ${markdown(catalog.areas[game.area].name)} | [${markdown(game.name)}](../${gameDirectory(game)}/DESIGN.md) | [놀이 실행](../${gameDirectory(game)}/index.html) | ${markdown(game.skill)} | ${markdown(game.interaction)} |`).join('\n') + '\n');
  for (const game of catalog.games) {
    const engine = engines[game.engine];
    const template = fs.readFileSync(path.join(root, 'templates/games', game.engine + '.html'), 'utf8');
    const css = [...engine.css, 'countdown', 'home-nav', 'answer-effects'];
    const scripts = ['voice/sohee/lines', 'characters/catalog', 'game-catalog', 'park', 'answer-effects', 'activity-validation', 'home-nav', 'countdown', ...engine.scripts];
    if (game.reward) { css.push('story-rewards'); scripts.push('story-rewards-data', 'story-scenes', 'story-rewards'); }
    if (game.engine === 'battle' && game.interaction !== 'choice') { css.push('interactions'); scripts.push('interactions'); }
    if (game.area === 'english') { css.push('english-play'); scripts.push('english-activity'); }
    const styles = css.map(name => `    <link rel="stylesheet" href="../../../shared/${name}.css?v=authoring1">`);
    if (game.stylesheet) styles.push(`    <link rel="stylesheet" href="${escape(game.stylesheet)}">`);
    const script = name => `    <script defer src="../../../shared/${name}.js?v=authoring1"></script>`;
    const javascript = [...scripts.map(script), '    <script defer src="game.js"></script>', ...engine.end.map(script), script('pwa')].join('\n');
    files.set(gameDirectory(game) + '/index.html', `<!doctype html>
<!-- Generated from config/games.json and templates/games/${game.engine}.html. -->
<html lang="ko">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="theme-color" content="#1b1835">
    <title>${escape(game.name)} · 별빛 놀이공원</title>
${styles.join('\n')}
${javascript}
    <link rel="manifest" href="../../../manifest.webmanifest">
    <link rel="icon" href="../../../shared/icons/icon-192.png">
    <link rel="apple-touch-icon" href="../../../shared/icons/apple-touch-icon.png">
  </head>
  <body class="${engine.body}" data-game="${game.id}">
${template.trim()}
  </body>
</html>
`);
  }
  for (const [name, text] of files) {
    const file = path.join(root, name);
    if (check) {
      if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) throw new Error(`Generated file is stale: ${name}. Run pnpm build:games`);
    } else {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, text);
    }
  }
  return catalog;
}
if (require.main === module) {
  const catalog = buildGames({ check: process.argv.includes('--check') });
  console.log(`Game pages and catalog verified: ${catalog.games.length} games.`);
}
module.exports = { buildGames };
