const CACHE = "manoir-noel-v42";
const ASSETS = [
  "./",
  "./index.html",
  "./style.css?v=42",
  "./app.js?v=42",
  "./version.json",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-180.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// navigation : au bout de 3 s hors ligne, on sert la copie en cache
const NAV_TIMEOUT = 3000;

function fetchWithTimeout(req, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    fetch(req).then(
      (r) => { clearTimeout(timer); resolve(r); },
      (e) => { clearTimeout(timer); reject(e); }
    );
  });
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // version.json : toujours le reseau (avec son anti-cache unique), jamais
  // repondu par le SW -> la detection de mise a jour est fiable
  if (/version\.json$/.test(url.pathname)) return;
  const isNav = req.mode === "navigate" || /index\.html$/.test(url.pathname) || url.pathname.endsWith("/");
  if (isNav) {
    // HTML toujours frais : requete avec anti-cache unique (contourne aussi
    // la copie du CDN), retombe sur le cache si reseau absent/lent
    const fresh = url.origin + url.pathname + "?cb=" + Date.now();
    event.respondWith(
      fetchWithTimeout(fresh, NAV_TIMEOUT)
        .then((r) => {
          const copy = r.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return r;
        })
        .catch(() => caches.match(req).then((r) => r || fetch(req)))
    );
    return;
  }
  // assets figures par ?v=N : cache d'abord -> chargement instantane ;
  // une nouvelle version change l'URL donc jamais de contenu perime
  event.respondWith(
    caches.match(req).then((hit) => hit ||
      fetch(req).then((resp) => {
        const copy = resp.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return resp;
      })
    )
  );
});
