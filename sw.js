// Bump VERSION on every release so phones pick up the new files.
// cache:'reload' skips the browser HTTP cache, otherwise a new worker can store the old index.html.
const VERSION = 'cartas-24';
const SHELL = ['./', 'index.html', 'app.css?v=24', 'config.js?v=24', 'logic.js?v=24', 'bisca.js?v=24', 'bisca-ui.js?v=24', 'arrisca.js?v=24', 'arrisca-ui.js?v=24', 'fx.js?v=24', 'celebrate.js?v=24', 'ui.js?v=24', 'fb.js?v=24',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const scope = new URL(self.registration.scope);
  // App files: cached first so it opens offline. Fonts and Firebase SDK: cache as they're used.
  if (u.origin === location.origin) {
    if (!u.pathname.startsWith(scope.pathname)) return;
    e.respondWith(caches.match(e.request, { ignoreSearch: u.pathname.endsWith('/') || u.pathname.endsWith('index.html') })
      .then(r => r || fetch(e.request)));
  } else if (/fonts\.(googleapis|gstatic)\.com|www\.gstatic\.com\/firebasejs/.test(u.href)) {
    e.respondWith(caches.open(VERSION).then(c => c.match(e.request).then(r => r || fetch(e.request).then(res => { c.put(e.request, res.clone()); return res; }))));
  }
});

// Turn alerts and invites: the push carries no data, so one message covers both. Tapping opens the home screen,
// which shows the Your turn banner or the invite.
self.addEventListener('push', e => {
  e.waitUntil(self.registration.showNotification('Cartas', {
    body: 'You\'re up! Your move, or someone wants to play.', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png',
    tag: 'cartas-turn', renotify: true, vibrate: [60, 80, 60],
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const w = list.find(c => c.url.startsWith(self.registration.scope));
    if (w) { w.postMessage('turn'); return w.focus(); }
    return self.clients.openWindow(self.registration.scope + '?turn=1');
  }));
});
