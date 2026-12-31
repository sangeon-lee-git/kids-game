const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ogg': 'audio/ogg', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
function createServer(overrides = new Map(), root = ROOT) {
  return http.createServer((req, res) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
    catch { res.writeHead(400).end(); return; }
    if (pathname === '/kids-game') { res.writeHead(302, { Location: '/kids-game/' }).end(); return; }
    if (!pathname.startsWith('/kids-game/')) { res.writeHead(404).end(); return; }
    let relative = pathname.slice('/kids-game/'.length);
    if (relative.endsWith('/') || !relative) relative += 'index.html';
    const full = path.resolve(root, relative);
    if (!full.startsWith(path.resolve(root) + path.sep) || relative.split('/').some(part => part.startsWith('.'))) { res.writeHead(403).end(); return; }
    let data;
    if (overrides.has(relative)) data = overrides.get(relative);
    else try { data = fs.readFileSync(full); } catch { res.writeHead(404).end(); return; }
    if (data === null) { res.writeHead(503).end(); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(relative)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}
if (require.main === module) {
  const port = Number(process.env.PORT || 8000);
  createServer().listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/kids-game/`));
}
module.exports = { createServer, ROOT };
