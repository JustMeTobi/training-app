/* QuestFit service worker: caches the app so it works offline. Bump VERSION when files change. */
const VERSION = 'questfit-v60';
const FILES = [
  './', './index.html', './manifest.json', './css/style.css',
  './js/data.js', './js/game.js', './js/sprites.js', './js/pixelhero.js', './js/pixelfoes.js', './js/pets.js', './js/shopart.js', './js/art.js', './js/icons.js', './js/sound.js', './js/taunts.js', './js/anime.js', './js/arena.js', './js/cloud-config.js', './js/cloud.js', './js/jarvis.js', './js/training.js', './js/ui.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Network first (so updates show up right away), falling back to the cache when offline.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    // Always ask the server for a fresh copy (skips the browser's 10-minute cache), use the cache only offline.
    fetch(e.request, new URL(e.request.url).origin === location.origin ? { cache: 'no-cache' } : {}).then(res => {
      if (res.ok && new URL(e.request.url).origin === location.origin) {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
/* Reminders pushed from the cloud: the enemy's taunt, even when the app is closed. */
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'QuestFit', {
    body: d.body || 'Your quests are waiting!', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png',
    tag: d.tag || 'questfit-reminder', renotify: true, data: { url: d.url || './' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(list => list.length ? list[0].focus() : self.clients.openWindow('./')));
});
