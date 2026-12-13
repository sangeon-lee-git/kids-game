const { checkSite } = require('./lib/check-site.cjs');
const result = checkSite();
console.log('Static checks passed:', result.games, 'games,', result.pages, 'pages,', result.voices, 'voice recordings.');
