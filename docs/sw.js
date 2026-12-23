// SW v62 : nettoie les anciennes inscriptions et caches, puis se désinscrit.
// Le jeu utilise la vérification de version.json (dans app.js) pour les mises
// à jour — pas de service worker actif.
self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
      .then(() => self.registration.unregister())
      .then(() => self.clients.matchAll({ type: "window" }))
      .then((clients) => clients.forEach((c) => c.navigate(c.url)))
  );
});
