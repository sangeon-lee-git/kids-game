'use strict';
importScripts('./precache-manifest.js');

// Every release is one verified, immutable set. Never refresh individual files
// in an active cache: that would mix an old page with a newer game script.
const ROOT = new URL('./', self.location.href);
const PREFIX = 'kids-park:' + ROOT.pathname + ':';
const CACHE = PREFIX + PARK_OFFLINE.version;
const COMPLETE = new URL('__offline_complete__', ROOT).href;
const urls = new Map(PARK_OFFLINE.assets.map(asset => [new URL(asset.path, ROOT).href, asset]));
let preparing;

async function notify(message) {
  for (const client of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) {
    if (client.url.startsWith(ROOT.href)) client.postMessage(message);
  }
}
async function ready() {
  const cache = await caches.open(CACHE);
  return Boolean(await cache.match(COMPLETE));
}
async function prepare() {
  if (preparing) return preparing;
  preparing = (async () => {
    if (await ready()) return;
    const cache = await caches.open(CACHE);
    const previous = (await caches.keys()).filter(key => key.startsWith(PREFIX) && key !== CACHE);
    async function matches(response, expected) {
      if (!response || !response.ok || response.type === 'opaque') return false;
      const digest = await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer());
      return [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, '0')).join('') === expected;
    }
    let next = 0;
    let failure;
    async function load() {
      while (next < PARK_OFFLINE.assets.length && !failure) {
        const asset = PARK_OFFLINE.assets[next++];
        try {
          const url = new URL(asset.path, ROOT).href;
          let response;
          for (const name of previous) {
            const candidate = await (await caches.open(name)).match(url);
            if (await matches(candidate, asset.sha256)) { response = candidate; break; }
          }
          if (!response) response = await fetch(url, { cache: 'reload', credentials: 'same-origin' });
          if (!(await matches(response, asset.sha256))) throw new Error('Release changed during download');
          await cache.put(url, response);
        } catch (error) { failure = error; }
      }
    }
    await Promise.all(Array.from({ length: 4 }, load));
    if (failure) {
      await caches.delete(CACHE);
      await notify({ type: 'PARK_OFFLINE_FAILED' });
      throw failure;
    }
    await cache.put(COMPLETE, new Response(PARK_OFFLINE.version));
  })();
  try { await preparing; } finally { preparing = undefined; }
}

self.addEventListener('install', event => event.waitUntil(prepare()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  if (!(await ready())) throw new Error('Incomplete offline cache');
  const keys = await caches.keys();
  await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)));
  await self.clients.claim();
  await notify({ type: 'PARK_OFFLINE_READY', version: PARK_OFFLINE.version });
})()));

function canonical(request) {
  const url = new URL(request.url);
  if (url.origin !== ROOT.origin || !url.pathname.startsWith(ROOT.pathname)) return null;
  url.search = '';
  url.hash = '';
  if (url.pathname.endsWith('/')) url.pathname += 'index.html';
  return url.href;
}
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const key = canonical(event.request);
  if (!key) return;
  if (urls.has(key)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const stored = await cache.match(key);
      if (stored) return stored;
      // A browser may evict storage. Online requests still work until re-save.
      try { return await fetch(event.request); }
      catch {
        if (event.request.mode === 'navigate') return (await cache.match(new URL('offline.html', ROOT).href)) || new Response('오프라인 준비를 위해 인터넷에 연결해 주세요.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
        return Response.error();
      }
    })());
  } else if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(async () => {
      const cache = await caches.open(CACHE);
      return (await cache.match(new URL('offline.html', ROOT).href)) || Response.error();
    }));
  }
});

self.addEventListener('message', event => {
  if (event.data?.type === 'PARK_STATUS') {
    event.waitUntil(ready().then(isReady => event.ports[0]?.postMessage({ ready: isReady, version: PARK_OFFLINE.version })));
  }
  if (event.data?.type === 'PARK_REPAIR') {
    event.waitUntil(prepare().then(() => notify({ type: 'PARK_OFFLINE_READY', version: PARK_OFFLINE.version })).catch(() => notify({ type: 'PARK_OFFLINE_FAILED' })));
  }
  if (event.data?.type === 'PARK_ACTIVATE') {
    event.waitUntil((async () => {
      const clients = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(client => client.url.startsWith(ROOT.href));
      const source = event.source && new URL(event.source.url);
      const inLobby = source && [ROOT.pathname, ROOT.pathname + 'index.html'].includes(source.pathname);
      if (inLobby && clients.length === 1) await self.skipWaiting();
      else event.source?.postMessage({ type: 'PARK_UPDATE_BUSY' });
    })());
  }
});
