/* [LTT TRANSFER] Service Worker (PWA) — app shell em precache,
   assets/imagens cache-first, HTML network-first com fallback offline.
   Trocar VER a cada deploy que mudar asset (e o ?v= nas páginas). */
const VER = "20261214c";
const CACHE = "ltt-v" + VER;
const RUNTIME = "ltt-runtime-" + VER;
const OFFLINE = "/offline.html";
const PRECACHE = [
  "/", "/servicos.html", "/contato.html", "/sobre.html",
  "/transfer-aeroporto-poa-gramado.html", "/transfer-gramado-aeroporto-poa.html",
  "/como-ir-do-aeroporto-de-porto-alegre-para-gramado.html",
  "/voo-para-porto-alegre-transfer-gramado.html",
  "/o-que-fazer-em-gramado-e-arredores.html",
  "/politica-de-privacidade.html", "/termos-de-uso.html",
  OFFLINE,
  "/assets/styles.css?v=" + VER, "/assets/app.js?v=" + VER,
  "/assets/hero-aeroporto.webp?v=" + VER, "/assets/serra-gramado.webp?v=" + VER,
  "/assets/interior-premium.webp?v=" + VER, "/assets/logo-ltt.svg?v=" + VER,
  "/assets/logo-ltt.png", "/assets/favicon.svg",
  "/assets/icon-192.png", "/assets/icon-512.png",
  "/assets/icon-maskable-192.png", "/assets/icon-maskable-512.png",
  "/assets/apple-touch-icon.png", "/manifest.webmanifest"
];

self.addEventListener("install", e => {
  /* addAll é atômico: se um item falhar, nada entra e o SW antigo segue.
     skipWaiting só depois do precache completo — aba aberta não quebra,
     porque HTML é network-first e os assets são versionados (?v=). */
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== CACHE && k !== RUNTIME).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", e => {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", e => {
  const { request } = e;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return; /* externos: rede direta */

  /* Navegação (HTML): rede primeiro; offline usa a página em cache
     e, se nunca foi visitada, a página offline própria. */
  if (request.mode === "navigate") {
    e.respondWith(
      fetch(request)
        .then(res => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(RUNTIME).then(c => c.put(request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() =>
          caches.match(request, { ignoreSearch: true })
            .then(hit => hit || caches.match(OFFLINE))
        )
    );
    return;
  }

  /* Assets e imagens: cache-first (versionados por ?v=), rede como
     preenchimento do runtime cache. */
  const isAsset = /\.(webp|png|jpg|jpeg|svg|css|js|webmanifest|ico)$/.test(url.pathname);
  if (isAsset) {
    e.respondWith(
      caches.match(request).then(hit =>
        hit || fetch(request).then(res => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(RUNTIME).then(c => c.put(request, copy)).catch(() => {});
          }
          return res;
        })
      )
    );
  }
});
