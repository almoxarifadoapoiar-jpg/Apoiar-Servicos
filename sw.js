// Guarda só a "casca" do app (tela de abertura e ícones) para abrir rápido.
// O sistema em si sempre vem da internet, direto da planilha.
var CACHE = 'apoiar-casca-v8';
var RECEBIDO = 'apoiar-recebido'; // o arquivo que veio pelo Compartilhar espera aqui só até o app abrir
var ARQUIVOS = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'logo-abertura.png', 'leitor.js'];

self.addEventListener('install', function (ev) {
  ev.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ARQUIVOS); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (ev) {
  ev.waitUntil(caches.keys().then(function (nomes) {
    return Promise.all(nomes.filter(function (n) { return n !== CACHE && n !== RECEBIDO; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

// Compartilhar do WhatsApp para o app: guarda os arquivos neste aparelho e abre o app, que entrega ao sistema e apaga.
function guardar(req) {
  return Promise.all([req.formData(), caches.delete(RECEBIDO).then(function () { return caches.open(RECEBIDO); })]).then(function (x) {
    return Promise.all(x[0].getAll('arquivo').filter(function (a) { return a && a.size; }).slice(0, 10).map(function (a, i) {
      return x[1].put('recebido-' + i, new Response(a, { headers: { 'Content-Type': a.type || 'application/octet-stream', 'X-Nome': encodeURIComponent(a.name || 'arquivo') } }));
    }));
  }).catch(function () {}).then(function () { return Response.redirect('./?recebido=1', 303); });
}

self.addEventListener('fetch', function (ev) {
  var url = new URL(ev.request.url);
  if (ev.request.method === 'POST' && url.origin === self.location.origin && /\/receber$/.test(url.pathname)) { ev.respondWith(guardar(ev.request)); return; }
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
