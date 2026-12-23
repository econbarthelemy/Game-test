// Robot de marche : visite chaque pièce en se déplaçant RÉELLEMENT
// (collisions comprises) et vérifie que la vue change bien de pièce.
const fs = require("fs");
const vm = require("vm");

const noop = () => {};
const ctxStub = new Proxy({}, {
  get: (t, p) => (p in t ? t[p] : (...args) => ctxStub),
  set: (t, p, v) => { t[p] = v; return true; },
});
const makeCanvas = () => ({
  getContext: () => ctxStub,
  width: 960,
  height: 704,
  style: {},
  addEventListener: noop,
  removeEventListener: noop,
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 704 }),
});
const canvas = makeCanvas();
const makeElement = () => ({
  style: {},
  addEventListener: noop,
  removeEventListener: noop,
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }),
  textContent: "",
  innerHTML: "",
  classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
});
const sandbox = {
  console,
  document: {
    getElementById: (id) => id === "game" ? canvas : makeElement(),
    createElement: () => makeCanvas(),
    querySelectorAll: () => [],
    addEventListener: noop,
    removeEventListener: noop,
    body: makeElement(),
  },
  navigator: {},
  requestAnimationFrame: noop,
  Math, Date, Set, Object, String, Number, Array,
  sessionStorage: { getItem: () => null, setItem: noop, removeItem: noop },
  localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
  fetch: () => Promise.reject(new Error("no network")),
};
sandbox.addEventListener = noop;
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

let src = fs.readFileSync("docs/app.js", "utf8");
src += `
globalThis.__G = {
  game, handleKey, pressed, movePlayer, moveAxes, checkStairs, reset,
  updateRoom, roomAt, playerTile,
  SUSPECTS, CLUES, STAIR_UP, STAIR_DOWN,
  FLOOR_WALLS, FLOOR_DOORS, FLOOR_ZONES, zoneNameAt, isWallTileF, isDoorTileF,
};`;
vm.runInContext(src, sandbox);

const G = sandbox.__G;
let n = 0;
const fail = (msg) => { console.error("FAIL:", msg); process.exit(1); };
const ok = (msg) => { n++; console.log("ok -", msg); };

const TILE = 32;
const walkable = (f, tx, ty) =>
  tx >= 0 && ty >= 0 && tx < 30 && ty < 34 &&
  (!G.isWallTileF(f, tx, ty) || G.isDoorTileF(f, tx, ty));

// tuiles de l'escalier : un déplacement VERTICAL qui y arrive déclenche un
// changement d'étage — le BFS de visite n'utilise donc que les traversées
// horizontales (sûres depuis la correction : l'escalier ne se déclenche
// qu'à la verticale). La traversée verticale est gérée par crossStairs().
const isStairTile = (tx, ty) =>
  (tx === G.STAIR_UP[0] && ty === G.STAIR_UP[1]) ||
  (tx === G.STAIR_DOWN[0] && ty === G.STAIR_DOWN[1]);

function bfsPath(f, from, to) {
  const key = (x, y) => x + "," + y;
  const prev = new Map([[key(from[0], from[1]), null]]);
  const q = [from];
  while (q.length) {
    const [x, y] = q.shift();
    if (x === to[0] && y === to[1]) {
      const path = [];
      let k = key(x, y), cur = [x, y];
      while (cur) { path.unshift(cur); cur = prev.get(key(cur[0], cur[1])); }
      return path;
    }
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = x + dx, ny = y + dy;
      // les marches d'escalier ne servent que de DESTINATION (arrivee HORIZONTALE,
      // comme l'approche de crossStairs) : jamais de tuile de transit, et jamais
      // d'arrivee verticale — un mouvement vertical pose dessus ou depuis elle
      // declencherait un changement d'etage
      if (isStairTile(nx, ny) && (dy !== 0 || !(nx === to[0] && ny === to[1]))) continue;
      if (walkable(f, nx, ny) && !prev.has(key(nx, ny))) {
        prev.set(key(nx, ny), [x, y]);
        q.push([nx, ny]);
      }
    }
  }
  return null;
}

function tile() {
  return [Math.floor((G.game.player.x + 10) / TILE), Math.floor((G.game.player.y + 10) / TILE)];
}

// marche réellement vers le centre de la tuile cible (collisions actives)
// (interrompt la marche si l'escalier change d'étage en cours de route)
function walkTo(f, target, label) {
  const path = bfsPath(f, tile(), target);
  if (!path) fail(`pas de chemin vers ${label} (${target}) étage ${f}`);
  for (let i = 1; i < path.length; i++) {
    if (G.game.floor !== f) break;
    const [tx, ty] = path[i];
    const cx = tx * TILE + 16, cy = ty * TILE + 16;
    let steps = 0;
    while (steps < 600) {
      const px = G.game.player.x + 10, py = G.game.player.y + 10;
      // axe par axe (d'abord x puis y) : evite de coincer la boite de collision
      // sur l'angle d'un mur en marchant en diagonale
      const dx = Math.abs(cx - px) > 2 ? Math.sign(cx - px) : 0;
      const dy = !dx && Math.abs(cy - py) > 2 ? Math.sign(cy - py) : 0;
      if (!dx && !dy) break;
      const bx = G.game.player.x, by = G.game.player.y;
      G.movePlayer(dx, dy);
      if (G.game.player.x === bx && G.game.player.y === by && (dx || dy)) {
        // axe bloqu\u00e9 (angle de mur) : tente l'autre axe ce pas-ci
        const dx2 = dx ? 0 : (Math.abs(cx - px) > 2 ? Math.sign(cx - px) : 0);
        const dy2 = dy ? 0 : (Math.abs(cy - py) > 2 ? Math.sign(cy - py) : 0);
        if (dx2 || dy2) G.movePlayer(dx2, dy2);
      }
      G.checkStairs();
      G.updateRoom();
      steps++;
      if (G.game.floor !== f) return;
      const now = tile();
      if (Math.abs(px - cx) <= 2 && Math.abs(py - cy) <= 2) break;
    }
    if (steps >= 600) fail(`bloqué en marchant vers ${label} tuile ${tx},${ty}`);
  }
  // vérifie que la pièce affichée contient bien la tuile cible (ou en est adjacente)
  G.updateRoom();
  const room = G.game.room;
  if (!room) fail(`pièce non définie à ${label}`);
  const [rx, ry, rw, rh] = room.r;
  if (!(target[0] >= rx - 1 && target[0] < rx + rw + 1 && target[1] >= ry - 1 && target[1] < ry + rh + 1)) {
    fail(`à ${label} (${target}) la vue montre ${room.name} ${room.r}`);
  }
  return room.name;
}

// ------------------------------------------------------------ collecte des pièces par étage
// Plusieurs tuiles candidates par pièce : certaines zones ne sont joignables
// que d'un côté (l'escalier sépare le grenier en deux ailes, par exemple).
function roomTargets(f) {
  const targets = [];
  const seen = new Set();
  for (const z of G.FLOOR_ZONES[f]) {
    if (z.name === "Toit" || z.name === "Rue" || z.name === "Terrasse" || z.name === "Jardin" || seen.has(z.name)) continue;
    seen.add(z.name);
    const [x, y, w, h] = z.r;
    const tiles = [];
    for (let ty = y; ty < y + h; ty++)
      for (let tx = x; tx < x + w; tx++)
        if (walkable(f, tx, ty) && !G.isDoorTileF(f, tx, ty) && !isStairTile(tx, ty)) tiles.push([tx, ty]);
    targets.push({ candidates: tiles, name: z.name });
  }
  return targets;
}

function visitFloor(f, entry) {
  G.game.floor = f;
  G.game.room = null;
  G.updateRoom();
  for (const t of roomTargets(f)) {
    let reached = null;
    for (const pos of t.candidates) {
      if (!bfsPath(f, tile(), pos)) continue;   // cette tuile n'est pas joignable sans traverser l'escalier
      walkTo(f, pos, `${t.name} (étage ${f})`);
      if (G.game.floor !== f) fail(`l'escalier s'est déclenché en visitant ${t.name}`);
      G.updateRoom();
      const room = G.game.room;
      if (!room) fail(`pièce non définie à ${t.name}`);
      if (room.name !== t.name) fail(`vue « ${room.name} » au lieu de « ${t.name} » à ${pos}`);
      reached = room.name;
      break;
    }
    if (!reached) fail(`aucune tuile joignable pour la pièce « ${t.name} » (étage ${f})`);
  }
  ok(`étage ${f} : toutes les pièces accessibles à la marche et affichées`);
}

// Escalier DIRECTIONNEL : pour monter on traverse le volier vers le nord,
// pour descendre vers le sud (logique du jeu corrigée).
function crossStairs(fromFloor, dir) {
  const targetFloor = fromFloor + (dir < 0 ? 1 : -1);
  // alcôve de l'escalier (x = 13) : marche basse (13,12) au sud, marche haute (13,11) au nord.
  // Pour MONTER (dir<0) on se place sur la marche basse puis on marche vers le nord ;
  // pour DESCENDRE (dir>0) on se place sur la marche haute puis on marche vers le sud.
  const staging = dir < 0 ? [G.STAIR_DOWN[0], G.STAIR_DOWN[1]] : [G.STAIR_UP[0], G.STAIR_UP[1]];
  walkTo(fromFloor, staging, `amorce escalier ${dir < 0 ? "montée" : "descente"}`);
  if (G.game.floor !== fromFloor) fail(`l'escalier s'est déclenché trop tôt (${dir < 0 ? "montée" : "descente"})`);
  // libère le verrou d'escalier : petit aller-retour horizontal via une tuile
  // voisine hors escalier (l'approche de l'alcôve se fait toujours à l'horizontale)
  const release = [[staging[0] - 1, staging[1]], [staging[0] + 1, staging[1]]]
    .find(([x, y]) => walkable(fromFloor, x, y) && !isStairTile(x, y) && bfsPath(fromFloor, tile(), [x, y]));
  if (!release) fail(`aucune tuile de libération près de l'escalier (étage ${fromFloor})`);
  walkTo(fromFloor, release, `libération verrou ${dir < 0 ? "montée" : "descente"}`);
  if (G.game.stairLock !== false) fail(`verrou d'escalier non relâché hors marche (étage ${fromFloor})`);
  walkTo(fromFloor, staging, `retour marche ${dir < 0 ? "montée" : "descente"}`);
  if (G.game.floor !== fromFloor) fail(`l'escalier s'est déclenché au retour sur la marche (${dir < 0 ? "montée" : "descente"})`);
  for (let i = 0; i < 40 && G.game.floor === fromFloor; i++) {
    G.movePlayer(0, dir);
    G.checkStairs();
    G.updateRoom();
  }
  if (G.game.floor !== targetFloor) fail(`escalier directionnel ${dir < 0 ? "montée" : "descente"} : étage ${G.game.floor} au lieu de ${targetFloor}`);
}

// RDC depuis la cour
G.reset();
visitFloor(0, null);

// montée : on traverse l'escalier vers le NORD
G.game.lastDy = 0;
crossStairs(0, -1);
ok("escalier : RDC -> 1er en marchant vers le nord");
visitFloor(1, null);

// descente : on retraverse le volier vers le SUD (cas du ping-pong corrigé)
crossStairs(1, 1);
ok("escalier : 1er -> RDC en marchant vers le sud");
// remontée puis visite du grenier
crossStairs(0, -1);
crossStairs(1, -1);
ok("escalier : RDC -> 1er -> 2e en deux traversées vers le nord");
visitFloor(2, null);

// retour complet au départ, par descentes successives
crossStairs(2, 1);
crossStairs(1, 1);
ok("escalier : 2e -> 1er -> RDC en marchant vers le sud");
walkTo(0, [13, 3], "retour cour");
ok("aller-retour complet RDC <-> 1er <-> 2e <-> cour");

console.log(`\nOK: robot de marche — ${n} vérifications, toutes les pièces visitées`);
process.exit(0);
