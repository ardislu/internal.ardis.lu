// @ts-check
/// <reference lib="webworker" />

/** @type {WorkerGlobalScope} */
const scope = self;
const worker = /** @type {ServiceWorkerGlobalScope} */ (scope);
const cacheName = 'landing-v6';
const staticAssets = [
  '/', '/style.css', '/app.js', '/manifest.webmanifest',
  '/logo.svg', '/logo-192.png', '/logo.png', '/logo_maskable.png',
  '/inter.woff2', '/raleway.woff2', '/source-code-pro-latin.woff2'
];
const assets = ['/config.json', ...staticAssets];

worker.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(assets.map(path => new Request(path, { cache: 'no-cache' })))
  ));
});

worker.addEventListener('activate', event => {
  event.waitUntil(activate());
});

async function activate() {
  for (const name of await caches.keys()) {
    if (name.startsWith('landing-v') && name !== cacheName) { await caches.delete(name); }
  }
  await worker.clients.claim();
}

worker.addEventListener('fetch', event => {
  const { origin, pathname } = new URL(event.request.url);
  if (event.request.method !== 'GET' || origin !== location.origin) { return; }
  const path = pathname === '/index.html' ? '/' : pathname;
  if (assets.includes(path)) { event.respondWith(load(event, path)); }
});

/**
 * @param {FetchEvent} event
 * @param {string} path Same-origin path from the asset list.
 * @returns {Promise<Response>}
 */
async function load(event, path) {
  const cache = await caches.open(cacheName);
  if (staticAssets.includes(path)) {
    const cached = await cache.match(path);
    if (cached) { return cached; }
  }
  try {
    const response = await fetch(path, { cache: event.request.cache, signal: AbortSignal.timeout(3000) });
    if (response.ok && !response.redirected) {
      if (path === '/config.json') { await response.clone().json(); }
      event.waitUntil(cache.put(path, response.clone()));
      return response;
    }
    return await cache.match(path) ?? response;
  }
  catch {
    return await cache.match(path) ?? Response.error();
  }
}
