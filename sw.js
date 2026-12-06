// Offline support: cache the app so it opens without a connection.
const VERSION = 'ltn-v2';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/audio.js', 'js/curriculum.js', 'js/diagram.js', 'js/engines.js', 'js/ideas.js', 'js/music.js', 'js/pitch.js', 'js/playground.js', 'js/songs.js', 'js/store.js', 'js/ui.js',
  'assets/fonts/big-shoulders-display.woff2', 'assets/fonts/atkinson-next-400.woff2', 'assets/fonts/atkinson-next-600.woff2', 'assets/fonts/atkinson-next-700.woff2',
  'assets/fonts/ltn-symbols.woff2', 'assets/fonts/ltn-symbols-bold.woff2',
  'assets/icons/favicon.svg', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png', 'assets/icons/apple-touch-icon.png',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Network first (so updates show up), falling back to the cache when offline.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('index.html')))
  );
});
