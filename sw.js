// Bump VERSION on every release so phones pick up the new files.
// cache:'reload' skips the browser HTTP cache, otherwise a new worker can store the old index.html.
const VERSION = 'cartas-20';
const SHELL = ['./', 'index.html', 'app.css?v=20', 'config.js?v=20', 'logic.js?v=20', 'bisca.js?v=20', 'bisca-ui.js?v=20', 'arrisca.js?v=20', 'arrisca-ui.js?v=20', 'fx.js?v=20', 'ui.js?v=20', 'fb.js?v=20',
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

// Turn alerts: the push carries no data, so the message is always the same.
self.addEventListener('push', e => {
  e.waitUntil(self.registration.showNotification('Your turn in Cartas', {
    body: 'The family is waiting for your move.', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png',
    tag: 'cartas-turn', renotify: true, vibrate: [60, 80, 60],
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const w = list.find(c => c.url.startsWith(self.registration.scope));
    return w ? w.focus() : self.clients.openWindow(self.registration.scope);
  }));
});
