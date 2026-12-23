const assert = require("assert/strict");
const fs = require("fs");
const vm = require("vm");

const requestKey = (request, scope, ignoreSearch = false) => {
  const url = new URL(typeof request === "string" ? request : request.url, scope);
  if (ignoreSearch) url.search = "";
  return url.href;
};

class MemoryCache {
  constructor(scope) {
    this.scope = scope;
    this.store = new Map();
  }

  async addAll(assets) {
    for (const asset of assets) {
      this.store.set(requestKey(asset, this.scope), new Response(`cached:${asset}`));
    }
  }

  async put(request, response) {
    this.store.set(requestKey(request, this.scope), response);
  }

  async match(request, options = {}) {
    const ignored = !!options.ignoreSearch;
    const expected = requestKey(request, this.scope, ignored);
    for (const [stored, response] of this.store) {
      if (requestKey(stored, this.scope, ignored) === expected) return response;
    }
    return undefined;
  }
}

async function verifyWorker(file, scope) {
  const listeners = {};
  const stores = new Map();
  const deleted = [];
  const caches = {
    async open(name) {
      if (!stores.has(name)) stores.set(name, new MemoryCache(scope));
      return stores.get(name);
    },
    async keys() { return ["manoir-noel-v67", "other-cache", ...stores.keys()]; },
    async delete(name) { deleted.push(name); stores.delete(name); return true; },
    async match() { throw new Error("le cache global ne doit pas être utilisé"); },
  };
  const context = {
    console,
    URL,
    Response,
    location: new URL(scope),
    caches,
    fetch: async () => { throw new Error("offline"); },
    self: {
      registration: { scope },
      clients: { claim: async () => {} },
      skipWaiting: async () => {},
      addEventListener: (type, fn) => { listeners[type] = fn; },
    },
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(file, "utf8"), context);

  let pending;
  listeners.install({ waitUntil: (promise) => { pending = promise; } });
  await pending;
  const current = await caches.open("manoir-noel-v73");
  assert.equal(current.store.size, 8, `${file}: installation des 8 ressources`);

  listeners.activate({ waitUntil: (promise) => { pending = promise; } });
  await pending;
  assert(deleted.includes("manoir-noel-v67"), `${file}: ancien cache supprimé`);
  assert(!deleted.includes("other-cache"), `${file}: cache étranger préservé`);

  context.fetch = async () => new Response("fresh");
  const request = { method: "GET", url: scope + "index.html", mode: "navigate" };
  listeners.fetch({ request, respondWith: (promise) => { pending = promise; } });
  assert.equal(await (await pending).text(), "fresh", `${file}: navigation réseau`);

  context.fetch = async () => { throw new Error("offline"); };
  listeners.fetch({ request, respondWith: (promise) => { pending = promise; } });
  assert.equal(await (await pending).text(), "fresh", `${file}: navigation hors ligne`);

  const old = await caches.open("manoir-noel-v67");
  const asset = { method: "GET", url: scope + "app.js?v=73", mode: "same-origin" };
  await old.put(asset, new Response("stale"));
  listeners.fetch({ request: asset, respondWith: (promise) => { pending = promise; } });
  assert.equal(await (await pending).text(), "cached:./app.js?v=73",
    `${file}: le cache courant est isolé des anciennes versions`);

  // Régression v73 : une NOUVELLE URL (?v=999) ne doit PAS recevoir l'ancien
  // app.js en cache. C'est le bug (ignoreSearch) qui servait le vieux code
  // puis rechargeait la page — le titre « tombait deux fois ».
  context.fetch = async () => new Response("fresh-new");
  const newAsset = { method: "GET", url: scope + "app.js?v=999", mode: "same-origin" };
  listeners.fetch({ request: newAsset, respondWith: (promise) => { pending = promise; } });
  assert.equal(await (await pending).text(), "fresh-new",
    `${file}: une nouvelle URL ?v= n'est pas servie depuis l'ancien cache`);

  let intercepted = false;
  listeners.fetch({
    request: { method: "GET", url: scope + "codenames.html", mode: "navigate" },
    respondWith: () => { intercepted = true; },
  });
  assert.equal(intercepted, false, `${file}: les autres pages ne sont pas interceptées`);
}

async function main() {
  await verifyWorker("docs/sw.js", "https://example.test/Game-test/");
  await verifyWorker("docs/v73/sw.js", "https://example.test/Game-test/v73/");
  console.log("OK: service workers — réseau, hors ligne et isolation des caches (2 scopes)");
}

main().catch((error) => { console.error(error); process.exit(1); });
