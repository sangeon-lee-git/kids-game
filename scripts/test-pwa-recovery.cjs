const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { createServer } = require('./serve.cjs');
const { readCatalog, areaCount } = require('./lib/catalog.cjs');
(async () => {
  const overrides = new Map([['shared/icons/icon-192.png', null]]);
  const server = createServer(overrides);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}/kids-game/`;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await page.goto(base);
    await page.waitForSelector('#offlineStatus[data-state="failed"]');
    assert.equal(await page.locator('#retryOffline').isVisible(), true);
    overrides.clear();
    await page.click('#retryOffline');
    await page.waitForSelector('#offlineStatus[data-state="ready"]', { timeout: 90000 });
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    const cdp = await page.context().newCDPSession(page);
    const installation = await cdp.send('Page.getInstallabilityErrors');
    assert.deepEqual(installation.installabilityErrors, [], 'browser installability errors');
    // Simulate browser storage eviction while a registration remains active.
    await page.evaluate(async () => {
      for (const key of await caches.keys()) if (key.startsWith('kids-park:')) await caches.delete(key);
    });
    await page.reload();
    await page.waitForSelector('#offlineStatus[data-state="failed"]');
    await page.click('#retryOffline');
    await page.waitForSelector('#offlineStatus[data-state="ready"]', { timeout: 90000 });
    await page.context().setOffline(true);
    await page.reload();
    await page.waitForSelector('.ticket');
    assert.equal(await page.locator('.ticket').count(), areaCount(readCatalog(), 'hangul'));
    console.log('PWA recovery passed: failed first install, retry, browser installability, storage eviction, re-save, offline relaunch.');
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
