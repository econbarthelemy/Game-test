const CACHE = "manoir-noel-v73";
const ASSETS = [
  "./index.html",
  "./style.css?v=73",
  "./app.js?v=73",
  "./version.json",
  "./manifest.webmanifest",
  "../icon-192.png",
  "../icon-512.png",
  "../icon-180.png",
];
const SCOPE_PATH = new URL("./", self.registration.scope).pathname;
const INDEX_URL = new URL("index.html", self.registration.scope).href;
const ASSET_PATHS = new Set(ASSETS.map((asset) => new URL(asset, self.registration.scope).pathname));

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith("manoir-noel-") && key !== CACHE)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE);
      await cache.put(INDEX_URL, response.clone());
    }
    return response;
  } catch (_) {
    const cache = await caches.open(CACHE);
    return (await cache.match(INDEX_URL)) || Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;
  if (url.pathname === SCOPE_PATH + "version.json") return;
  const isNavigation = request.mode === "navigate" &&
    (url.pathname === SCOPE_PATH || url.pathname === SCOPE_PATH + "index.html");
  if (isNavigation) {
    event.respondWith(networkFirst(request));
    return;
  }
  if (!ASSET_PATHS.has(url.pathname)) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      // Correspondance EXACTE (avec le ?v=NN) : le cache-busting par version
      // fonctionne, sinon l'ancien app.js était servi malgré la nouvelle URL.
      const hit = await cache.match(request);
      if (hit) return hit;
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })
  );
});
