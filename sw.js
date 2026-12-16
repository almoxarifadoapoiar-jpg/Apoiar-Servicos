// Guarda só a "casca" do app (tela de abertura e ícones) para abrir rápido.
// O sistema em si sempre vem da internet, direto da planilha.
var CACHE = 'apoiar-casca-v4';
var ARQUIVOS = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'logo-abertura.png'];

self.addEventListener('install', function (ev) {
  ev.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ARQUIVOS); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (ev) {
  ev.waitUntil(caches.keys().then(function (nomes) {
    return Promise.all(nomes.filter(function (n) { return n !== CACHE; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (ev) {
  var url = new URL(ev.request.url);
  if (ev.request.method !== 'GET' || url.origin !== self.location.origin) return; // Google: sempre pela internet
  // Internet primeiro (pega versões novas); sem internet, usa a cópia guardada.
  ev.respondWith(fetch(ev.request).then(function (r) {
    var copia = r.clone();
    caches.open(CACHE).then(function (c) { c.put(ev.request, copia); });
    return r;
  }).catch(function () {
    return caches.match(ev.request).then(function (r) { return r || caches.match('index.html'); });
  }));
});
