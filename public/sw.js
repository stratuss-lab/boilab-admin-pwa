/* Boilab Admin service worker — installable PWA + offline shell.
 * Network-first for navigations (fresh pages, offline fallback), cache-first
 * for static assets. Same-origin API GETs use stale-while-revalidate.
 * Mutations (POST/PUT/PATCH/DELETE) that fail offline are queued in
 * IndexedDB and retried via background sync when the connection returns. */
const CACHE = 'boilab-admin-v1';
const OFFLINE_URL = '/offline';
const API_CACHE = 'boilab-admin-api-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(OFFLINE_URL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isStaticAsset(url) {
  return (
    url.pathname.startsWith('/_next/static') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname === '/apple-touch-icon.png' ||
    url.pathname === '/manifest.webmanifest'
  );
}

function isApiRequest(url) {
  return url.pathname.startsWith('/api/v1/');
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(API_CACHE);
  const cached = await cache.match(request);
  const networkPromise = fetch(request).then((response) => {
    if (response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  });
  return cached || networkPromise;
}

function openOfflineDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('boilab-admin-offline', 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('mutations')) {
        db.createObjectStore('mutations', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function processMutations() {
  const db = await openOfflineDb();
  const tx = db.transaction('mutations', 'readwrite');
  const store = tx.objectStore('mutations');
  const mutations = await store.getAll();

  for (const m of mutations) {
    try {
      const response = await fetch(m.url, {
        method: m.method,
        headers: m.headers,
        body: m.body || undefined,
      });
      if (response.ok) {
        await store.delete(m.id);
      }
    } catch {
      // Leave in queue; will retry on next sync.
    }
  }

  await tx.done;
  await db.close();
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Leave cross-origin requests (e.g. the backend API on a different origin)
  // to the network. Same-origin API GETs are cached.
  if (url.origin !== self.location.origin) return;

  // Navigations: network-first, fall back to the offline page.
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)));
    return;
  }

  // Static assets: cache-first, populating the cache on first hit.
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
            return response;
          }),
      ),
    );
    return;
  }

  // Same-origin API GETs: stale-while-revalidate.
  if (isApiRequest(url)) {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'skip-waiting') {
    self.skipWaiting();
  }
});

self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-mutations') {
    event.waitUntil(processMutations());
  }
});
