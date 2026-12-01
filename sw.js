// Bump VERSION on every release so phones pick up the new files.
// cache:'reload' skips the browser HTTP cache, otherwise a new worker can store the old index.html.
const VERSION = 'cartas-62';
const SHELL = ['./', 'index.html', 'app.css?v=62', 'config.js?v=62', 'moments.js?v=62', 'logic.js?v=62', 'bisca.js?v=62', 'bisca-ui.js?v=62', 'arrisca.js?v=62', 'arrisca-ui.js?v=62', 'fx.js?v=62', 'celebrate.js?v=62', 'faces.js?v=62', 'ui.js?v=62', 'fb.js?v=62',
  'manifest.webmanifest', 'icons/cartas-192.png', 'icons/cartas-622.png', 'icons/badge-96.png'];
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

// Turn alerts and invites. The worker sends the words encrypted for this phone ({t, b, tag});
// an empty push (from an older app version) gets the general message.
self.addEventListener('push', e => {
  let m = null;
  try { m = e.data && e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(m && m.t || 'Cartas', {
    body: m && m.b || 'You\'re up! Your move, or someone wants to play.', icon: 'icons/cartas-192.png', badge: 'icons/badge-96.png',
    tag: m && m.tag || 'cartas-turn', renotify: true, vibrate: [60, 80, 60],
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
