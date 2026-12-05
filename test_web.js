const fs = require("fs");
const vm = require("vm");

const noop = () => {};
const ctxStub = new Proxy({}, {
  get: (t, p) => {
    if (p in t) return t[p];
    return (...args) => ctxStub;
  },
  set: (t, p, v) => { t[p] = v; return true; },
});
const makeCanvas = () => ({ getContext: () => ctxStub, width: 960, height: 704 });
const canvas = makeCanvas();
const sandbox = {
  console,
  document: { getElementById: () => canvas, createElement: () => makeCanvas(), querySelectorAll: () => [] },
  navigator: {},
  requestAnimationFrame: noop,
  Math, Date, Set, Object, String, Number, Array,
};
sandbox.addEventListener = noop;
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

let src = fs.readFileSync("docs/app.js", "utf8");
src += `
globalThis.__G = {
  game, handleKey, pressed, movePlayer, moveAxes, checkStairs, reset,
  SUSPECTS, CLUES, LOCATIONS, ANSWER, STAIR_UP, STAIR_DOWN,
  FLOOR_WALLS, FLOOR_DOORS, FLOOR_ZONES, zoneNameAt, isWallTileF, isDoorTileF,
};`;
vm.runInContext(src, sandbox);

const G = sandbox.__G;
let n = 0;
const assert = (c, msg) => { if (!c) { console.error("FAIL:", msg); process.exit(1); } n++; console.log("ok -", msg); };

// ------------------------------------------------------------ reachability (BFS par étage)
function reachable(f, start) {
  const walk = (tx, ty) =>
    tx >= 0 && ty >= 0 && tx < 30 && ty < 20 &&
    (!G.isWallTileF(f, tx, ty) || G.isDoorTileF(f, tx, ty));
  const seen = new Set([`${start[0]},${start[1]}`]);
  const q = [start];
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (!seen.has(k) && walk(nx, ny)) { seen.add(k); q.push([nx, ny]); }
    }
  }
  return seen;
}

const STARTS = { 0: [15, 17], 1: G.STAIR_UP, 2: G.STAIR_UP };
const seenByFloor = {};
for (const f of [0, 1, 2]) {
  seenByFloor[f] = reachable(f, STARTS[f]);
  // toutes les cases libres hors "Toit" sont atteignables -> circulation complète
  let unreachable = 0;
  for (let ty = 0; ty < 20; ty++) {
    for (let tx = 0; tx < 30; tx++) {
      if (G.isWallTileF(f, tx, ty) || G.isDoorTileF(f, tx, ty)) continue;
      if (G.zoneNameAt(f, tx, ty) === "Toit") continue;
      if (!seenByFloor[f].has(`${tx},${ty}`)) unreachable++;
    }
  }
  assert(unreachable === 0, `étage ${f} : toutes les pièces sont accessibles (BFS, 0 case bloquée)`);
}

// suspects et indices atteignables sur leur étage
for (const [key, s] of Object.entries(G.SUSPECTS)) {
  assert(seenByFloor[s.floor].has(s.pos.join(",")), `suspect "${s.name}" accessible (étage ${s.floor})`);
}
for (const [key, c] of Object.entries(G.CLUES)) {
  assert(seenByFloor[c.floor].has(c.pos.join(",")), `indice "${c.name}" accessible (étage ${c.floor})`);
}
// portes et marches d'escalier accessibles
for (let f = 0; f < 3; f++) {
  for (const d of G.FLOOR_DOORS[f]) {
    const [tx, ty] = d.split(",").map(Number);
    assert(seenByFloor[f].has(`${tx},${ty}`), `porte ${d} accessible (étage ${f})`);
  }
}
for (const [name, s] of [["montée", G.STAIR_UP], ["descente", G.STAIR_DOWN]]) {
  for (let f = 0; f < 3; f++) {
    assert(seenByFloor[f].has(s.join(",")), `marche d'escalier (${name}) accessible (étage ${f})`);
  }
}

// ------------------------------------------------------------ scénario de jeu
assert(G.game.state === "play", "état initial play");
assert(G.game.floor === 0, "départ au rez-de-chaussée");

// porte d'entrée franchissable : de la cour (15,17) on atteint le hall via (15,14)
assert(seenByFloor[0].has("15,14") && seenByFloor[0].has("15,13"), "porte d'entrée franchissable depuis la cour");

// déplacement + collision
const x0 = G.game.player.x;
G.pressed.add("ArrowRight");
G.movePlayer(1, 0);
assert(G.game.player.x > x0, "déplacement vers la droite");
G.pressed.delete("ArrowRight");

// escalier directionnel : marcher vers le NORD = monter, vers le SUD = descendre
G.game.player.x = 16 * 32 + 6; G.game.player.y = 8 * 32 + 6;
G.game.lastDy = -1;
G.checkStairs();
assert(G.game.floor === 1 && G.game.stairLock === true, "marcher vers le nord dans l'escalier -> 1er étage");
G.game.player.x = 15 * 32 + 6; // on quitte la marche
G.checkStairs();
assert(G.game.stairLock === false, "verrou d'escalier relâché en quittant la marche");
// descente depuis le palier du 1er : on marche vers le sud (cas du ping-pong corrigé)
G.game.player.x = 16 * 32 + 6; G.game.player.y = 8 * 32 + 6; // tuile STAIR_UP
G.game.lastDy = 1;
G.checkStairs();
assert(G.game.floor === 0, "du 1er étage, marcher vers le sud -> retour au rez-de-chaussée (ping-pong corrigé)");
// descente via la tuile STAIR_DOWN
G.game.player.x = 15 * 32 + 6; // on quitte d'abord la marche (relâche le verrou)
G.checkStairs();
G.game.floor = 1;
G.game.player.x = 16 * 32 + 6; G.game.player.y = 9 * 32 + 6; // tuile STAIR_DOWN
G.game.lastDy = 1;
G.checkStairs();
assert(G.game.floor === 0, "marche vers le sud sur la tuile basse -> rez-de-chaussée");
// pas de dépassement au 2e étage
G.game.floor = 2;
G.game.player.x = 16 * 32 + 6; G.game.player.y = 8 * 32 + 6;
G.game.lastDy = -1;
G.checkStairs();
assert(G.game.floor === 2, "au 2e étage, marcher vers le nord ne fait rien");
G.game.lastDy = 0;
G.game.floor = 0;

// indice (seau, étage 0)
const clue = G.CLUES.seau;
G.game.player.x = clue.pos[0] * 32 + 6; G.game.player.y = clue.pos[1] * 32 + 6;
G.handleKey("KeyE");
assert(G.game.state === "dialog" && G.game.journal.length === 1, "fouille -> dialog + indice au journal");
G.handleKey("KeyE");
assert(G.game.state === "play", "dialog fermé");

// indice sur un autre étage : non ramassable depuis le RDC
G.game.player.x = 21 * 32 + 6; G.game.player.y = 8 * 32 + 6; // livre (étage 1)
G.handleKey("KeyE");
assert(G.game.journal.length === 1, "un indice d'un autre étage n'est pas ramassable");

// suspect (Mémé Coline, étage 2)
G.game.floor = 2;
G.game.player.x = 20 * 32 + 6; G.game.player.y = 7 * 32 + 6;
G.handleKey("KeyE");
assert(G.game.state === "dialog", "parler -> dialog");
G.handleKey("KeyE");
assert(G.game.state === "play", "dialog fermé");
G.game.floor = 0;

// journal
G.handleKey("KeyJ");
assert(G.game.state === "journal", "journal ouvert");
G.handleKey("KeyJ");
assert(G.game.state === "play", "journal fermé");

// fin de partie : choisir le LIEU (et non une personne)
G.handleKey("KeyA");
assert(G.game.state === "accuse", "écran « Où sont les poissons ? »");
assert(G.LOCATIONS.length === 4 && G.ANSWER === 3, "4 lieux proposés, réponse = aquarium du grenier");
while (G.game.accuseIndex !== G.ANSWER) G.handleKey("ArrowRight");
G.handleKey("KeyE");
assert(G.game.state === "win", "bon lieu -> win");
G.handleKey("KeyR");
assert(G.game.state === "play" && G.game.journal.length === 0 && G.game.cluesLeft.size === Object.keys(G.CLUES).length, "reset complet");

// mauvais lieu -> lose
G.handleKey("KeyA");
const wrong = (G.ANSWER + 1) % G.LOCATIONS.length;
while (G.game.accuseIndex !== wrong) G.handleKey("ArrowRight");
G.handleKey("KeyE");
assert(G.game.state === "lose", "mauvais lieu -> lose");
G.handleKey("KeyR");
assert(G.game.state === "play", "rejouer après défaite");

console.log(`\nOK: ${n} assertions passées`);
