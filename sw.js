/* Eenvoudige offline-cache voor Run Coach. Verhoog CACHE bij elke update. */
const CACHE = "runcoach-sietse-v12-schoenen-ct-ct2-ct3-ct4-flex-r11";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css?v=12-schoenen-ct-ct2-ct3-ct4",
  "./app.js?v=12-schoenen-flex",
  "./gevoel.css?v=gv2",
  "./gevoel.js?v=gv2",
  "./weekrapport.css?v=wr1",
  "./weekrapport.js?v=wr1",
  "./stemcoach.css?v=sc5",
  "./stemcoach.js?v=sc5",
  "./deelkaart.css?v=dk1",
  "./deelkaart.js?v=dk1",
  "./racedag.css?v=rd1",
  "./racedag.js?v=rd1",
  "./tempo.css?v=tp1",
  "./tempo.js?v=tp1",
  "./schoenen.css?v=sh1",
  "./schoenen.js?v=sh1",
  "./coach.jpg",
  "./coach-logo.png",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png",
  "./bartlopen-runcoach.png",
  "./manifest.json",
  "./golven.svg",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  const isPagina = e.request.mode === "navigate" || url.pathname.endsWith("/") || url.pathname.endsWith(".html");
  const isCode = /\.(?:js|css|json|webmanifest)$/.test(url.pathname);

  /* Pagina en code: eerst het netwerk, zodat een telefoon nooit op een oude
     versie van de app blijft hangen. Offline valt hij terug op de cache. */
  if (isPagina || isCode) {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(e.request).then((hit) => hit || caches.match("./index.html")))
    );
    return;
  }

  /* Plaatjes en overige bestanden: uit de cache, dat is sneller en scheelt data. */
  e.respondWith(
    caches.match(e.request).then((hit) =>
      hit || fetch(e.request).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        return res;
      })
    )
  );
});
