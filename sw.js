// ╔══════════════════════════════════════════════════════╗
// ║  XrayScannerSPO – Service Worker                     ║
// ║  AVSEC Challenge · Bandara Supadio                   ║
// ╚══════════════════════════════════════════════════════╝

const CACHE_NAME = 'xrayscannerspo-v1.0.0';

const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
];

// ─── INSTALL: cache semua aset ───
self.addEventListener('install', (event) => {
  console.log('[SW] Installing XrayScannerSPO cache...');
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Caching app shell');
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => self.skipWaiting())
  );
});

// ─── ACTIVATE: hapus cache lama ───
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating new service worker...');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => {
            console.log('[SW] Deleting old cache:', name);
            return caches.delete(name);
          })
      );
    }).then(() => self.clients.claim())
  );
});

// ─── FETCH: Cache-First strategy ───
self.addEventListener('fetch', (event) => {
  // Hanya handle request GET dan same-origin / relative
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        // Kembalikan dari cache (offline-first)
        return cachedResponse;
      }

      // Tidak ada di cache → fetch dari network, lalu simpan ke cache
      return fetch(event.request).then((networkResponse) => {
        // Hanya cache response yang valid
        if (
          !networkResponse ||
          networkResponse.status !== 200 ||
          networkResponse.type === 'opaque'
        ) {
          return networkResponse;
        }

        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });

        return networkResponse;
      }).catch(() => {
        // Jika network gagal dan tidak ada cache → fallback ke index.html
        return caches.match('./index.html');
      });
    })
  );
});

// ─── MESSAGE: force update dari app ───
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
