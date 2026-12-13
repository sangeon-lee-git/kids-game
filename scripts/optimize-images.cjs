const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const sharp = require('sharp');
const root = path.resolve(__dirname, '..');
async function optimize(directory) {
  let saved = 0;
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) saved += await optimize(file);
    else if (file.endsWith('.png')) {
      const original = fs.readFileSync(file);
      const candidate = await sharp(original).png({ compressionLevel: 9, adaptiveFiltering: true, palette: false }).toBuffer();
      if (candidate.length >= original.length) continue;
      const before = await sharp(original).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      const after = await sharp(candidate).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      assert.deepEqual(after.info, before.info);
      assert.ok(after.data.equals(before.data), 'Pixel difference: ' + file);
      fs.writeFileSync(file, candidate);
      saved += original.length - candidate.length;
    }
  }
  return saved;
}
optimize(path.join(root, 'shared')).then(saved => console.log('Lossless image bytes saved:', saved)).catch(error => { console.error(error); process.exitCode = 1; });
