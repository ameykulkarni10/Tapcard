// Offline support. Pages, scripts and styles are network-first (so updates show at once),
// with the cached copy used when offline. Other files are cache-first.
const CACHE = 'tapcard-v23';
const SHELL = ['./', './index.html', './app.js', './fx.js', './events.js', './titanium.css', './logo-mark.svg', './fonts/fonts.css', './fonts/inter-latin-400-normal.woff2', './fonts/inter-latin-600-normal.woff2', './fonts/inter-latin-800-normal.woff2', './manifest.json', './privacy.html', './tappio-icon-192.png', './tappio-icon-512.png', './tappio-icon-180.png', './qrcode.js', './jsQR.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  const fresh = req.mode === 'navigate' || /\.(?:html|js|css|json)$/.test(url.pathname) || url.pathname.endsWith('/');
  const put = r => { if(r && r.ok && url.origin === location.origin){ const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return r; };
  if(fresh){
    e.respondWith(fetch(req, {cache:'no-cache'}).then(put).catch(() => caches.match(req, {ignoreSearch:true}).then(h => h || caches.match('./index.html'))));
  } else {
    e.respondWith(caches.match(req, {ignoreSearch:true}).then(h => h || fetch(req).then(put)));
  }
});
