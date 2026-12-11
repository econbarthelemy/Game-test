const CACHE = "manoir-noel-v49";
const ASSETS = [
  "./",
  "./index.html",
  "./style.css?v=49",
  "./app.js?v=49",
  "./version.json",
  "../manifest.webmanifest",
  "../icon-192.png",
  "../icon-512.png",
  "../icon-180.png",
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
  // version.json : toujours le reseau, jamais intercepte par le SW ->
  // la detection de mise a jour est fiable
  if (/version\.json$/.test(url.pathname)) return;
  const isNav = req.mode === "navigate" || /index\.html$/.test(url.pathname) || url.pathname.endsWith("/");
  if (isNav) {
    event.respondWith(serveNav(req, url));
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

// Navigation : le cache repond IMMEDIATEMENT (chargement instantane, meme
// reseau lent) pendant qu'une copie fraiche est telechargee en tache de fond.
// Sources fraiches : raw.githubusercontent.com d'abord (pas de CDN
// intermediaire qui peut servir une copie perimee), puis le CDN habituel.
// Si la copie fraiche differe de celle en cache : le cache est repare et les
// pages ouvertes recoivent un message "fresh-html" -> rechargement auto.
// C'est ce qui debloque un appareil reste coince sur une vieille copie.
function serveNav(req, url) {
  return new Promise((resolve) => {
    const cacheP = caches.open(CACHE);
    let settled = false;
    const finish = (resp) => { if (!settled) { settled = true; resolve(resp); } };
    // 1) reponse instantanee depuis le cache (index.html sous n'importe quelle
    //    variante d'URL : avec ?v=N, sans query, ou "./")
    cacheP
      .then((c) => c.match(req).then((hit) => hit || c.match("./index.html")).then((hit) => hit || c.match("./")))
      .then((hit) => { if (hit) finish(hit); });
    // 2) copie fraiche en tache de fond
    (async () => {
      const tries = [
        // raw.githubusercontent suit le chemin de la page (canonical ou /vNN/) :
        // toujours frais, meme quand le CDN intermediaire sert une copie perimee
        "https://raw.githubusercontent.com/econbarthelemy/Game-test/main" + url.pathname + "?cb=" + Date.now(),
        url.origin + url.pathname + "?cb=" + Date.now(),
      ];
      let txt = null;
      for (const t of tries) {
        try {
          const r = await fetchWithTimeout(t, 15000);
          if (r.ok) { txt = await r.text(); break; }
        } catch (e) { /* source suivante */ }
      }
      if (txt == null) {
        // reseau vraiment absent : on laisse le cache repondre (deja fait s'il
        // existait ; sinon erreur, comme avant)
        caches.match(req).then((r2) => finish(r2 || Response.error()));
        return;
      }
      const resp = new Response(txt, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } });
      const c = await cacheP;
      const old = await c.match(req).then((h) => h || c.match("./index.html"));
      const oldTxt = old ? await old.text() : null;
      await c.put(req, resp.clone());
      try { await c.put("./index.html", resp.clone()); } catch (e) {}
      finish(resp); // sans effet si le cache a deja repondu
      if (oldTxt !== txt) {
        try {
          const cs = await self.clients.matchAll({ type: "window" });
          cs.forEach((cl) => cl.postMessage({ type: "fresh-html" }));
        } catch (e) {}
      }
    })();
  });
}
