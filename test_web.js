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
src += "\nglobalThis.__G = { game, handleKey, pressed, movePlayer, moveAxes, SUSPECTS, CLUES, CULPRIT };";
vm.runInContext(src, sandbox);

const { game, handleKey, pressed, movePlayer, SUSPECTS, CLUES, CULPRIT } = sandbox.__G;
let n = 0;
const assert = (c, msg) => { if (!c) { console.error("FAIL:", msg); process.exit(1); } n++; console.log("ok -", msg); };

assert(game.state === "play", "état initial play");

const x0 = game.player.x;
pressed.add("ArrowRight");
movePlayer(1, 0);
assert(game.player.x > x0, "déplacement vers la droite");
pressed.delete("ArrowRight");

game.player.x = 13 * 32; game.player.y = 8 * 32;
const bx = game.player.x;
movePlayer(1, 0);
assert(game.player.x === bx, "collision : pas de déplacement dans un mur");

const clue = Object.values(CLUES)[0];
game.player.x = clue.pos[0] * 32 + 6; game.player.y = clue.pos[1] * 32 + 6;
handleKey("KeyE");
assert(game.state === "dialog" && game.journal.length === 1, "fouille -> dialog + indice au journal");
handleKey("KeyE");
assert(game.state === "play", "dialog fermé");

handleKey("KeyJ");
assert(game.state === "journal", "journal ouvert");
handleKey("KeyJ");
assert(game.state === "play", "journal fermé");

const suspect = Object.values(SUSPECTS)[0];
game.player.x = suspect.pos[0] * 32 + 6; game.player.y = suspect.pos[1] * 32 + 6;
handleKey("KeyE");
assert(game.state === "dialog", "parler -> dialog");
handleKey("KeyE");
assert(game.state === "play", "dialog fermé");

handleKey("KeyA");
assert(game.state === "accuse", "écran d'accusation");
const keys = Object.keys(SUSPECTS);
while (keys[game.accuseIndex] !== CULPRIT) handleKey("ArrowRight");
handleKey("KeyE");
assert(game.state === "win", "accusation correcte -> win");

handleKey("KeyR");
assert(game.state === "play" && game.journal.length === 0 && game.cluesLeft.size === Object.keys(CLUES).length, "reset complet");

const wrong = keys.find((k) => k !== CULPRIT);
handleKey("KeyA");
while (keys[game.accuseIndex] !== wrong) handleKey("ArrowRight");
handleKey("KeyE");
assert(game.state === "lose", "fausse accusation -> lose");
handleKey("KeyR");
assert(game.state === "play", "rejouer après défaite");

console.log(`\nOK: ${n} assertions passées`);
