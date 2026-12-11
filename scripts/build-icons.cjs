const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const folder = path.resolve(__dirname, '../shared/icons');
const source = path.join(folder, 'app-icon.svg');
(async () => {
  for (const [name, size] of [['icon-192', 192], ['icon-512', 512], ['maskable-512', 512], ['apple-touch-icon', 180]]) {
    await sharp(source).resize(size, size).png().toFile(path.join(folder, name + '.png'));
  }
  console.log('Built four app icons.');
})().catch(error => { console.error(error); process.exitCode = 1; });
