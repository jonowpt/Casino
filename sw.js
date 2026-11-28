// Bump VERSION on every release so phones pick up the new files.
// cache:'reload' skips the browser HTTP cache, otherwise a new worker can store the old index.html.
const VERSION = 'cartas-15';
const SHELL = ['./', 'index.html', 'app.css?v=15', 'config.js?v=15', 'logic.js?v=15', 'bisca.js?v=15', 'bisca-ui.js?v=15', 'fx.js?v=15', 'ui.js?v=15', 'fb.js?v=15',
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
