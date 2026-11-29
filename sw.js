// Offline cache for the app shell. Bump VERSION on every release so phones pick up the update.
const VERSION = 'jb-v33';
const SHELL = ['./', 'index.html', 'manifest.webmanifest?v=weyes1', 'vendor/jspdf.umd.min.js', 'icons/weyes-192.png', 'icons/weyes-512.png', 'assets/emblem.png', 'assets/logo-print.png', 'assets/emblem-print.png', 'vendor/html2canvas.min.js', 'flow.js?v=13'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // Never cache GitHub API calls: sync must always see the latest data.
  if (new URL(e.request.url).hostname === 'api.github.com') return;
  // Network first for the page (so updates arrive), cache first for everything else.
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put('index.html', c)); return r; }).catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => {
    if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); }
    return r;
  })));
});
