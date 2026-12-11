/* [LTT TRANSFER] Service Worker — cache de imagens e assets.
   Imagens não mudam: cache-first com versão no nome do cache.
   HTML: network-first (deploy novo aparece; offline usa o cache).
   Trocar VER a cada deploy que mudar asset sem trocar o ?v=. */
const VER = "20261211a";
const CACHE = "ltt-" + VER;
const PRECACHE = [
  "/", "/index.html", "/servicos.html", "/contato.html", "/sobre.html",
  "/transfer-aeroporto-poa-gramado.html", "/transfer-gramado-aeroporto-poa.html",
  "/assets/styles.css?v=" + VER, "/assets/app.js?v=" + VER,
  "/assets/hero-aeroporto.webp?v=" + VER, "/assets/serra-gramado.webp?v=" + VER,
  "/assets/interior-premium.webp?v=" + VER, "/assets/logo-ltt.svg?v=" + VER,
  "/assets/logo-ltt.png", "/assets/favicon.svg", "/manifest.webmanifest"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const isAsset = /\.(webp|png|jpg|jpeg|svg|css|js|webmanifest)$/.test(url.pathname);
  if (isAsset) {
    e.respondWith(caches.match(e.request, {ignoreSearch:false}).then(hit =>
      hit || fetch(e.request).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return res;
      })));
    return;
  }
  e.respondWith(fetch(e.request).then(res => {
    const copy = res.clone();
    caches.open(CACHE).then(c => c.put(e.request, copy));
    return res;
  }).catch(() => caches.match(e.request).then(hit => hit || caches.match("/index.html"))));
});
