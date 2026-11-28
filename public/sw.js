/* Saathi service worker: keeps the app usable offline once it has been opened.
 * - Page: network first, falls back to the cached copy when offline.
 * - Hashed assets (/assets/*): cache first (they never change).
 * - /api/*: never cached, never intercepted. No personal data is ever stored here.
 */
const CACHE = 'saathi-v3';
const SHELL = ['/', '/manifest.webmanifest', '/favicon.svg', '/icon-192.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(SHELL);
      // also precache the JS the page needs (its hashed name is only known from the HTML)
      const html = await (await cache.match('/')).text();
      const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.js)"/g)].map((m) => m[1]);
      // lazy chunks too (assistant engine, result screen): the build lists them in precache.json
      try {
        const list = await (await fetch('/precache.json', { cache: 'no-store' })).json();
        if (Array.isArray(list)) for (const a of list) if (typeof a === 'string' && a.startsWith('/assets/') && !assets.includes(a)) assets.push(a);
      } catch {
        /* older build without the list: the page JS is enough to start, lazy parts cache on first use */
      }
      await cache.addAll(assets);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(req);
          const cache = await caches.open(CACHE);
          await cache.put('/', fresh.clone());
          return fresh;
        } catch {
          return (await caches.match('/')) ?? Response.error();
        }
      })(),
    );
    return;
  }

  if (url.pathname.startsWith('/assets/') || SHELL.includes(url.pathname)) {
    event.respondWith(
      (async () => {
        const hit = await caches.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
        return res;
      })(),
    );
  }
});
