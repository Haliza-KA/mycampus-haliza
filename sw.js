const CACHE_NAME = 'nexus-portal-cache-v1';
const ASSETS_TO_CACHE = [
  'index.html',
  'dashboard.html',
  'api.js',
  'ui.js',
  'manifest.json',
  'https://cdn.tailwindcss.com',
  'https://unpkg.com/lucide@latest',
  'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap'
];

// 1. Install Service Worker & Simpan Assets ke Cache
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

// 2. Aktivasi & Pembersihan Cache Lama jika ada Update
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// 3. Strategi Fetch: Ambil dari Cache dulu (Offline-First), jika gagal baru tembak Jaringan
self.addEventListener('fetch', (event) => {
  // Abaikan request eksternal API Cuaca/Quote agar data tetap dinamis saat online
  if (event.request.url.includes('api.open-meteo.com') || event.request.url.includes('dummyjson.com')) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request);
    })
  );
});