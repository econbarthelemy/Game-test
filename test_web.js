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
const eventTarget = (extra = {}) => ({
  ...extra,
  style: {},
  listeners: {},
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); },
});
const makeCanvas = () => eventTarget({
  getContext: () => ctxStub,
  width: 960,
  height: 1152,
  getBoundingClientRect() { return { left: 0, top: 0, width: 960, height: this.height }; },
  setPointerCapture: noop,
});
const canvas = makeCanvas();
const btnPlay = eventTarget();
const touch = eventTarget();
const elements = { game: canvas, btnPlay, touch };
const windowListeners = {};
const sandbox = {
  console,
  document: {
    getElementById: (id) => elements[id] || null,
    createElement: () => makeCanvas(),
    querySelectorAll: () => [],
    querySelector: () => null,
    addEventListener: noop,
    hidden: false,
  },
  navigator: {},
  location: { protocol: "http:", reload: noop },
  requestAnimationFrame: noop,
  Math, Date, Set, Object, String, Number, Array,
};
sandbox.addEventListener = (type, fn) => { (windowListeners[type] ||= []).push(fn); };
sandbox.setTimeout = () => 0;
sandbox.clearTimeout = noop;
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

let src = fs.readFileSync("docs/app.js", "utf8");
src += `
globalThis.__G = {
  game, handleKey, pressed, movePlayer, moveAxes, checkStairs, reset,
  SUSPECTS, CLUES, TABLE, SOLUTION, STAIR_UP, STAIR_DOWN, WIDTH, HEIGHT, MG_BOTTOM,
  FLOOR_WALLS, FLOOR_DOORS, FLOOR_ZONES, zoneNameAt, isWallTileF, isDoorTileF, START,
  CRITTERS, ZOOMS, PLAT, PLAT2, plat, initPlat, updatePlat, finishPlat, continuePlat, startPlatIntro, platConfig,
  ARK, ark, initArk, updateArk, shootArk, hitBrick, startArkIntro, finishArk, continueArk,
  INV, INV2, INV_BONUS, INV2_BONUS, inv, initInv, updateInv, shootInv, hitAlien, hitPlayer, startInvIntro, finishInv, continueInv,
  HIDDEN_GIFTS, SONGS, setMusic, setMusicFloor, floorSong, sfxBubble, sfxSparkle, toggleSound,
  SEARCH_SPOTS, PACM, PAC_X0, PAC_Y0, PAC_CELL, PAC_SP, PAC_CAT_SP, PAC_POWER_SPOTS, pac, pacCenter,
  startPacIntro, initPac, updatePac, finishPac,
  VERSION, draw, mem, initMem, memClick, updateMem, memCardRect, memRating,
  MEM_COLS, MEM_ROWS, MEM_CARD_W, MEM_CARD_H, MEM_GAP, MEM_ICON_SCALE,
  initSnow, updateSnow, snowChargeStart, snowChargeEnd, snowShoot, digCrater, terrainYAt, continueSnow, makeTerrain, snowPlayerWon,
  CAR, driveCar, nearCar, enterCar, exitCar, COUR_PX,
  SKIS, SKIS_MAX, SKIS_CLEARANCE, driveSkis, nearSkis, enterSkis, exitSkis, skisCanBe, sfxSki, skiCry, hpBarColor,
  SHOWS, updateShows, showActive, resetShows,
  cuisine, initCuisine, updateCuisine, cuisineHit, CUISINE_STEPS,
  get snow() { return snow; },
};`;
vm.runInContext(src, sandbox);

const G = sandbox.__G;
let n = 0;
const assert = (c, msg) => { if (!c) { console.error("FAIL:", msg); process.exit(1); } n++; console.log("ok -", msg); };

// ------------------------------------------------------------ reachability (BFS par étage)
function reachable(f, start) {
  const walk = (tx, ty) =>
    tx >= 0 && ty >= 0 && tx < 30 && ty < 34 &&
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

const STARTS = { 0: G.START, 1: G.STAIR_UP, 2: G.STAIR_UP };
const seenByFloor = {};
for (const f of [0, 1, 2]) {
  seenByFloor[f] = reachable(f, STARTS[f]);
  // toutes les cases libres hors "Toit" sont atteignables -> circulation complète
  let unreachable = 0;
  for (let ty = 0; ty < 34; ty++) {
    for (let tx = 0; tx < 30; tx++) {
      if (G.isWallTileF(f, tx, ty) || G.isDoorTileF(f, tx, ty)) continue;
      const zn = G.zoneNameAt(f, tx, ty);
      if (zn === "Toit" || zn === "Rue" || zn === "Terrasse" || zn === "Jardin") continue;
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
  if (c.decor) continue; // l’étang du jardin est purement décoratif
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
assert(G.game.state === "title", "écran-titre au démarrage (bouton Jouer)");
G.handleKey("Space");
assert(G.game.state === "intro", "Jouer -> introduction BD");
G.handleKey("Space");
assert(G.game.state === "arrival", "intro passée -> l'enquêteur arrive à pied");
G.handleKey("Space");
assert(G.game.state === "play", "arrivée passée -> enquête");
assert(G.game.floor === 0, "départ au rez-de-chaussée");

// porte d'entrée franchissable : depuis la cour (13,3) on atteint le hall via (13,5)
assert(seenByFloor[0].has("13,5") && seenByFloor[0].has("13,6"), "porte d'entrée franchissable depuis la cour");

// déplacement + collision
const x0 = G.game.player.x;
G.pressed.add("ArrowRight");
G.movePlayer(1, 0);
assert(G.game.player.x > x0, "déplacement vers la droite");
G.pressed.delete("ArrowRight");

// escalier directionnel (alcôve x=13) : marcher vers le NORD = monter, vers le SUD = descendre
const S = 32; // TILE
const stairTile = (tx, ty, floor) => { G.game.floor = floor; G.game.player.x = tx * S + 6; G.game.player.y = ty * S + 6; };
stairTile(12, 7, 0); // tuile STAIR_DOWN (bas de l'alcôve)
G.game.lastDy = -1;
G.checkStairs();
assert(G.game.floor === 1 && G.game.stairLock === true, "marcher vers le nord dans l'escalier -> 1er étage");
G.game.player.x = 13 * S + 6; // on quitte l'alcôve (horizontalement, vers le hall)
G.checkStairs();
assert(G.game.stairLock === false, "verrou d'escalier relâché en quittant la marche");
// pas de déclenchement en approche HORIZONTALE (l'alcôve empêche le ping-pong)
stairTile(13, 6, 1); // à côté de la marche haute (hall)
G.game.lastDy = 0;
G.checkStairs();
assert(G.game.floor === 1 && G.game.stairLock === false, "approche horizontale : pas de déclenchement");
// descente depuis le palier du 1er : on marche vers le sud
stairTile(12, 6, 1); // tuile STAIR_UP (haut de l'alcôve)
G.game.lastDy = 1;
G.checkStairs();
assert(G.game.floor === 0, "du 1er étage, marcher vers le sud -> retour au rez-de-chaussée");
// montée via la tuile STAIR_DOWN depuis le 1er -> 2e
stairTile(12, 7, 1);
G.checkStairs(); // relâche le verrou hors alcôve ? non : on est dessus, securité
stairTile(13, 7, 1);
G.checkStairs();
stairTile(12, 7, 1);
G.game.lastDy = -1;
G.checkStairs();
assert(G.game.floor === 2, "du 1er étage, marcher vers le nord -> 2e étage");
// descente au RDC depuis la tuile basse
stairTile(13, 7, 2);
G.checkStairs();
stairTile(12, 7, 2);
G.game.lastDy = 1;
G.checkStairs();
assert(G.game.floor === 1, "du 2e étage, marcher vers le sud -> 1er étage");
// pas de dépassement au RDC
stairTile(12, 6, 0);
G.game.lastDy = 1;
G.checkStairs();
assert(G.game.floor === 0, "au rez-de-chaussée, marcher vers le sud ne fait rien");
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
G.game.player.x = 11 * 32 + 6; G.game.player.y = 3 * 32 + 6; // livre (étage 1)
G.handleKey("KeyE");
assert(G.game.journal.length === 1, "un indice d'un autre étage n'est pas ramassable");
assert(G.game.state === "snowintro", "la cour propose la bataille de neige si rien n'est à fouiller");
G.handleKey("Escape");
assert(G.game.state === "play", "Échap quitte le mini-jeu sans quitter la partie");

// suspect (Louis, chambre Harry Potter — nord-ouest, étage 1, v54)
G.game.floor = 1;
G.game.player.x = 10 * 32 + 6; G.game.player.y = 7 * 32 + 6; // Louis (chambre de Louis, étage 1)
G.handleKey("KeyE");
assert(G.game.state === "dialog", "parler -> dialog");
G.handleKey("KeyE");
assert(G.game.state === "play", "dialog fermé");
G.game.floor = 0;

// v54 : les 4 enfants sont dans leurs chambres thématiques de l'étage 1
const kids = [G.SUSPECTS.louis, G.SUSPECTS.edouard, G.SUSPECTS.martin, G.SUSPECTS.agathe];
assert(kids.every(s => s.floor === 1),
       "v54 : Louis, Édouard, Martin et Agathe sont tous à l'étage 1");
assert(G.SUSPECTS.agathe.dance === true && G.SUSPECTS.agathe.sing === true,
       "v54 : Agathe danse et chante dans sa chambre");
assert(JSON.stringify(G.SUSPECTS.louis.pos) === "[10,7]" &&
       JSON.stringify(G.SUSPECTS.edouard.pos) === "[17,8]" &&
       JSON.stringify(G.SUSPECTS.martin.pos) === "[10,13]" &&
       JSON.stringify(G.SUSPECTS.agathe.pos) === "[17,13]",
       "v54 : chacun dans sa chambre (NO Louis, NE Édouard, SO Martin, SE Agathe)");

// zoom +/- : boutons et touches clavier
assert(Array.isArray(G.ZOOMS) && G.ZOOMS.length === 7 && G.ZOOMS[0] === 0, "7 niveaux de zoom relatifs (0 = vue adaptee)");
assert(G.game.zoom === 0, "zoom initial : vue d'ensemble");
G.handleKey("ZoomIn");
assert(G.game.zoom === 1, "bouton plus -> zoom x1 (camera suiveuse)");
G.handleKey("Equal");
assert(G.game.zoom === 2, "touche plus -> zoom x1.4");
G.handleKey("ZoomOut");
G.handleKey("Minus");
assert(G.game.zoom === 0, "bouton moins et touche - -> retour a la vue d'ensemble");

// mini-carte : masquee par defaut, affichable avec M
assert(G.game.showMap === false, "mini-carte masquee par defaut (ecran plus grand)");
G.handleKey("KeyM");
assert(G.game.showMap === true, "touche M affiche la mini-carte");
G.handleKey("KeyM");
assert(G.game.showMap === false, "touche M la masque a nouveau");

// bouton Balai (B) : chasse directe, sans passer par la fouille
const so = G.CRITTERS.find(c => c.key === "souris");
so.x = 17 * 32 + 16; so.y = 13 * 32 + 16; so.fleeT = 0;
G.game.player.x = so.x - 20; G.game.player.y = so.y;
G.handleKey("KeyB");
assert(so.scares === 1 && G.game.state === "arkintro",
       "1er coup de balai sur la souris -> boule de Noel magique (arkintro)");
so.fleeT = 0;
// ---- niveau bonus souris : casse-briques de Noel (arkanoid)
G.ark.introT = 2.0;
G.initArk();
G.game.state = "ark"; // (la boucle passe arkintro -> ark apres 1.8 s)
assert(G.game.state === "ark" && G.ark.bricks.length === 60 && G.ark.left === 60,
       "niveau arkanoid initialise (60 briques, 10 colonnes)");
assert(G.ark.hearts === 3 && G.ark.balls.length === 1 && G.ark.balls[0].stuck > 0,
       "3 coeurs, balle initiale collee a la raquette");
assert(G.ark.bricks.filter(b => b.kind === "g").length === 5 &&
       G.ark.bricks.filter(b => b.kind === "x").length === 8,
       "5 briques cadeaux et 8 briques explosives etoilees");
G.shootArk();
assert(G.ark.balls[0].stuck === 0 && G.ark.balls[0].vy < 0, "la balle est lancee (E/espace)");
// brique cadeau detruite par un tir -> bonus qui tombe (la 1re est pad2)
const gb = G.ark.bricks.find(b => b.kind === "g");
G.hitBrick(gb, "shot");
assert(G.ark.drops.length === 1 && G.ark.left === 59, "brique cadeau -> un bonus tombe");
G.ark.drops[0].x = G.ark.pad.x; G.ark.drops[0].y = G.MG_BOTTOM - 165;
G.updateArk();
assert(G.ark.drops.length === 0 && G.ark.pad2T > 0, "bonus raquette double attrape (25 s)");
// brique cadeau canon -> canon actif, puis tir
const cb = G.ark.bricks.find(b => b.bonus === "canon");
G.hitBrick(cb, "shot");
G.ark.drops[0].x = G.ark.pad.x; G.ark.drops[0].y = G.MG_BOTTOM - 165;
G.updateArk();
assert(G.ark.pad.gun >= 1, "bonus canon attrape");
const nbBul = G.ark.bullets.length;
G.ark.pad.cool = 0;
G.shootArk();
assert(G.ark.bullets.length === nbBul + 1, "canon : tir (E/B/espace)");
// brique explosive touchee par la balle -> multiballes
const nbBall = G.ark.balls.length;
const xb = G.ark.bricks.find(b => b.kind === "x");
G.hitBrick(xb, "ball");
assert(G.ark.balls.length === Math.min(6, nbBall + 2), "brique etoilee -> multiballes");
assert(G.ark.left < 59, "l'explosion a detruit les briques voisines");
// balle perdue -> un coeur en moins ; 0 coeur -> on recommence
G.ark.balls = [];
G.updateArk();
assert(G.ark.hearts === 2 && G.ark.balls.length === 1 && G.ark.balls[0].stuck > 0,
       "balle perdue : un coeur en moins, nouvelle balle collee");
G.ark.hearts = 1; G.ark.balls = [];
G.updateArk();
assert(G.ark.hearts === 3 && G.ark.left === 60 && G.ark.bricks.length === 60,
       "la souris rit : briques reconstruites, 3 coeurs");
// victoire -> indice bonus dans le journal
G.ark.bricks = []; G.ark.left = 0;
G.updateArk();
assert(G.game.state === "arkwin", "toutes les briques cassees -> arkwin");
G.finishArk();
assert(G.game.state === "play" && G.game.journal.some(l => l.includes("BONUS boules")),
       "indice de la souris ajoute au journal, retour a l'enquete");
assert(so.x === 17 * 32 + 16 && so.y === 13 * 32 + 16, "la souris est rentree chez elle");
so.scares = 0; so.fleeT = 0;

// ---- niveau bonus araignee : 1er coup de balai -> toile qui se tisse -> space invaders
const ar = G.CRITTERS.find(c => c.key === "araignee");
assert(G.CRITTERS.length === 3 && ar && ar.floor === 2, "3 animaux farceurs, araignee au grenier");
assert(!ar.gone && ar.scares === 0, "araignee presente au debut");
G.game.floor = 2;
ar.x = 10 * 32 + 16; ar.y = 10 * 32 + 16; ar.fleeT = 0;
G.game.player.x = ar.x - 20; G.game.player.y = ar.y - 10;
G.handleKey("KeyB");
assert(ar.scares === 1 && G.game.state === "invintro", "1er coup de balai sur l'araignee -> la toile se tisse (invintro)");
ar.fleeT = 0;
G.inv.introT = 2.0;
G.initInv();
G.game.state = "inv"; // (la boucle passe invintro -> inv apres 3.2 s)
assert(G.inv.aliens.length === 32 && G.inv.left === 32 && G.inv.hearts === 3,
       "toile de 32 araignees (reine, araignees, bebes), 3 coeurs");
assert(Object.keys(G.INV_BONUS).length === 3, "3 cadeaux bonus caches dans la toile");
// toucher une araignee porteuse -> cadeau qui tombe
const ali = G.inv.aliens.find(a => a.bonus === "double");
assert(G.hitAlien(ali, "test") && G.inv.left === 31 && G.inv.drops.length === 1,
       "araignee touchee -> un cadeau se détaché de la toile");
// attraper le cadeau -> tir double
G.inv.drops[0].x = G.inv.p.x; G.inv.drops[0].y = G.HEIGHT - 228;
G.updateInv();
assert(G.inv.gun === 1 && G.inv.gunT > 0, "cadeau rouge attrape -> tir double 12 s");
// tir double = 2 boules de neige
G.inv.cool = 0;
const beforeShots = G.inv.shots.length;
G.shootInv();
assert(G.inv.shots.length === beforeShots + 2, "tir double : 2 boules de neige");
// bouclier absorbe une goutte de soie, sinon un coeur en moins
G.inv.shield = true; G.inv.shieldT = 600;
G.inv.bombs.push({ x: G.inv.p.x, y: G.MG_BOTTOM - 58 });
G.updateInv();
assert(!G.inv.shield && G.inv.hearts === 3, "bouclier absorbe la goutte de soie");
G.inv.bombs.push({ x: G.inv.p.x, y: G.MG_BOTTOM - 58 });
G.updateInv();
assert(G.inv.hearts === 2, "sans bouclier : un coeur en moins");
// invasion : 0 coeur -> la toile recommence (32 araignees)
G.inv.hurtT = 0; G.inv.hearts = 1;
G.hitPlayer();
assert(G.inv.hearts === 3 && G.inv.left === 32, "0 coeur -> l'araignee rit, la toile recommence");
// bord d'ecran : rebond + descente vers le sol
G.inv.fx = 999;
G.updateInv();
assert(G.inv.dir === -1 && G.inv.fy > 0, "la toile rebondit au bord et descend");
// victoire
G.inv.aliens = []; G.inv.left = 0;
G.updateInv();
assert(G.game.state === "invwin", "toile entierement dechieree -> invwin");
G.finishInv();
assert(G.game.state === "play" && G.game.journal.some(l => l.includes("BONUS toiles")),
       "indice de l'araignee ajoute au journal, retour a l'enquete");
assert(ar.x === 10 * 32 + 16 && ar.y === 10 * 32 + 16, "l'araignee est rentree chez elle");

// ---------------------------------------------- v73 : jeu de l'araignée amélioré
G.initInv(); G.game.state = "inv";
const av73 = G.inv.aliens.find(a => a.alive);
G.hitAlien(av73, "test");
assert(G.inv.bursts.length === 1, "araignee v73 : la toile éclate quand on touche une araignee");
for (let i = 0; i < 40; i++) G.updateInv();
assert(G.inv.bursts.length === 0, "araignee v73 : l'éclat disparaît après ~0,45 s");
assert(G.INV.CW >= 64 && G.inv.p.w >= 62, "araignee v73 : éléments agrandis (cellules " + G.INV.CW + ", bonhomme " + G.inv.p.w + ")");
G.game.state = "play"; // rend la main au test suivant (étage 2 inchangé)
// E pres d'un animal : aucune fouille possible (seul le balai marche)
ar.scares = 0; ar.gone = false; ar.fleeT = 0;
ar.x = 10 * 32 + 16; ar.y = 11 * 32 + 16; // (10,11) : loin du cadeau cache (9,10)
G.game.player.x = ar.x - 20; G.game.player.y = ar.y - 10;
G.handleKey("KeyE");
assert(ar.scares === 0 && G.game.banner === "Rien à fouiller ici.",
       "E pres d'un animal : pas de fouille, banniere 'Rien a fouiller ici'");
// coups de balai 2 et 3 : cette fois elle deguerpit simplement
ar.scares = 1; ar.fleeT = 0;
for (let hit = 2; hit <= 3; hit++) {
  ar.x = 10 * 32 + 16; ar.y = 10 * 32 + 16; ar.fleeT = 0;
  G.game.player.x = ar.x - 20; G.game.player.y = ar.y - 10;
  G.handleKey("KeyB");
  assert(ar.scares === hit && G.game.state === "play", "araignee effrayee (coup " + hit + "), pas d'invasion");
}
assert(ar.gone === true, "apres 3 coups de balai, l'araignee deguerpit");
G.game.floor = 0;

// ---- niveau bonus Moustache : 1er coup de balai sur le chat -> boule de neige -> plateforme
const chat = G.CRITTERS.find(c => c.key === "chat");
chat.x = 12 * 32 + 16; chat.y = 11 * 32 + 16; chat.fleeT = 0; chat.scares = 0;
G.game.player.x = chat.x - 20; G.game.player.y = chat.y;
G.handleKey("KeyB");
assert(G.game.state === "platintro", "1er coup de balai sur le chat -> boule de neige (platintro)");
assert(chat.scares === 1, "le chat n'a subi qu'un seul coup");
G.plat.introT = 2.0;
G.initPlat();
G.game.state = "plat"; // (la boucle passe platintro -> plat apres 1.8 s)
assert(G.game.state === "plat" && G.plat.cats.length === 8 && G.plat.gifts.length === 8,
       "niveau bonus initialise (8 petits chats, 8 cadeaux, 3 coeurs)");
// ecraser un petit chat (stomp, comme un Goomba)
const pp = G.plat.p, pc = G.plat.cats[0];
pp.x = pc.x - 2; pp.y = pc.y - 40; pp.vy = 6;
G.updatePlat();
assert(pc.dead, "petit chat ecrase en sautant dessus");
// attraper un cadeau
const g0 = G.plat.gifts[0];
pp.x = g0.tx * 32 + 6; pp.y = g0.ty * 32 + 10; pp.vy = 0;
G.updatePlat();
assert(g0.got && G.plat.got === 1, "cadeau de Noel ramasse");
// etoile du bout -> victoire
pp.x = G.PLAT.star[0] * 32; pp.y = G.PLAT.star[1] * 32; pp.vy = 0;
G.updatePlat();
assert(G.game.state === "platwin", "etoile atteinte -> platwin");
G.finishPlat();
assert(G.game.state === "play" && G.game.journal.some(l => l.includes("BONUS")),
       "indice bonus ajoute au journal, retour a l'enquete");
const nbBonus = G.game.journal.filter(l => l.includes("[BONUS")).length;
assert(Object.keys(G.CLUES).length - G.game.cluesLeft.size === G.game.journal.length - nbBonus,
       "le compteur d'indices ignore les entrees [BONUS]");
// R pendant le bonus : reset complet
G.startPlatIntro();
G.handleKey("KeyR");
assert(G.game.state === "play" && G.plat.introT === 0 && G.plat.winT === 0 && G.game.journal.length === 0,
       "R pendant le bonus : remise a zero complete");

// journal
G.handleKey("KeyJ");
assert(G.game.state === "journal", "journal ouvert");
G.handleKey("KeyJ");
assert(G.game.state === "play", "journal fermé");

// fin de partie : fouiller SOUS la grande table -> mini-jeu pacman (Moustache)
G.game.floor = 2;
G.game.player.x = G.TABLE.x - 30; G.game.player.y = G.TABLE.y - 20;
assert(!G.game.fishFound, "l'aquarium est caché au début");
G.handleKey("KeyE");
assert(G.game.state === "pacintro", "fouiller sous la table -> mini-jeu pacman");
G.initPac();
assert(G.pac.fish.length === 6 && G.pac.hearts === 3, "pacman : 6 poissons à récupérer, 3 coeurs");
G.pac.freeze = 0;
for (const f of G.pac.fish) {
  if (f.got) continue;
  G.pac.p.x = G.PAC_X0 + f.cx * G.PAC_CELL + G.PAC_CELL / 2;
  G.pac.p.y = G.PAC_Y0 + f.cy * G.PAC_CELL + G.PAC_CELL / 2;
  G.pac.cat.x = -999; G.pac.cat.y = -999;   // chat écarté pour le test
  G.updatePac();
}
assert(G.game.state === "pacwin" && G.pac.got === 6, "les 6 poissons récupérés -> pacman gagné");
G.finishPac();
assert(G.game.state === "win" && G.game.fishFound, "pacman gagné -> win (poissons trouvés)");
assert(G.game.journal.some(l => l.includes("TROUVÉ")), "l'entrée [TROUVÉ] est notée au journal");
G.handleKey("KeyR");
assert(G.game.state === "play" && !G.game.fishFound && G.game.journal.length === 0 &&
       G.game.cluesLeft.size === Object.keys(G.CLUES).length, "reset complet");
// plus d'écran de déduction (touche A retirée)
G.handleKey("KeyA");
assert(G.game.state === "play", "plus d'écran « Où sont les poissons ? » (A retirée)");
G.game.floor = 0;

// ---------------------------------------------- v52 : pacman bouge vraiment
assert(G.PAC_CELL > 28, "plateau pacman agrandi (cellule " + G.PAC_CELL + " px)");
G.startPacIntro(); G.initPac(); G.pac.freeze = 0; G.game.state = "pac";
const px0 = G.pac.p.x;
G.pressed.add("ArrowRight");
for (let i = 0; i < 90 && G.game.state === "pac"; i++) G.updatePac();
G.pressed.clear();
assert(G.pac.p.x > px0 + G.PAC_CELL, "pacman avance réellement vers la droite (bug v51 corrigé)");
G.startPacIntro(); G.initPac(); G.pac.freeze = 0; G.game.state = "pac";
const py0 = G.pac.p.y;
G.pressed.add("ArrowDown");
for (let i = 0; i < 90 && G.game.state === "pac"; i++) G.updatePac();
G.pressed.clear();
assert(G.pac.p.y > py0 + G.PAC_CELL, "pacman descend réellement");
G.startPacIntro(); G.initPac(); G.pac.freeze = 0; G.game.state = "pac";
let catCells = new Set(), inWall = 0;
for (let i = 0; i < 1200 && G.game.state === "pac"; i++) {
  G.updatePac();
  const cx = Math.round((G.pac.cat.x - G.PAC_X0 - G.PAC_CELL / 2) / G.PAC_CELL);
  const cy = Math.round((G.pac.cat.y - G.PAC_Y0 - G.PAC_CELL / 2) / G.PAC_CELL);
  catCells.add(cx + "," + cy);
  const row = G.PACM[cy];
  if (!row || !row[cx] || row[cx] === "#") inWall++;
}
assert(catCells.size >= 8 && inWall === 0, "le chat patrouille (" + catCells.size + " cases, jamais dans un mur)");
G.reset(); G.game.floor = 0;

// ------------------------------------------------------------ audio + cadeaux cachés
assert(typeof G.setMusic === "function" && typeof G.sfxBubble === "function" &&
       typeof G.sfxSparkle === "function", "fonctions audio disponibles");
assert(G.SONGS && G.SONGS.jingle && G.SONGS.rdc && G.SONGS.etage1 && G.SONGS.etage2 &&
       G.SONGS.plat && G.SONGS.ark && G.SONGS.inv && G.SONGS.fish && G.SONGS.pac,
       "10 musiques : carillon, 3 ambiances d'étage, 4 mini-jeux, victoire");
assert(G.SONGS.pac.bpm === 150 && G.SONGS.pac.wave === "square" &&
       G.SONGS.pac.notes.length >= 24,
       "musique dédiée du mini-jeu pacman (rapide et joyeuse, v53)");
assert(G.SONGS.fish.notes.length >= 20 && G.SONGS.rdc.notes.length >= 20 &&
       G.SONGS.etage1.notes.length >= 20 && G.SONGS.etage2.notes.length >= 20,
       "mélodies bien chargées (victoire + 3 ambiances d'étage)");
assert(G.SONGS.rdc.bpm === 132 && G.SONGS.etage1.bpm === 138 && G.SONGS.etage2.bpm === 144,
       "une musique par étage, rapide et entraînante (bpm distincts)");
assert(G.SONGS.rdc.notes.join() !== G.SONGS.etage1.notes.join() &&
       G.SONGS.etage1.notes.join() !== G.SONGS.etage2.notes.join(),
       "les 3 musiques d'étage ont des mélodies différentes");
assert(typeof G.setMusicFloor === "function" && G.floorSong(0) === "rdc" &&
       G.floorSong(1) === "etage1" && G.floorSong(2) === "etage2",
       "transition musicale au changement d'étage (fondu + nouvelle chanson)");
G.setMusic("rdc");
assert(G.SONGS.plat.wave === "square" && G.SONGS.inv.wave === "sawtooth",
       "timbres des mini-jeux distincts");
assert(G.HIDDEN_GIFTS.length === 6, "6 petits cadeaux cachés à dénicher");
const gj = G.HIDDEN_GIFTS[0]; // jardin (1,6)
G.game.floor = gj.floor;
G.game.player.x = gj.pos[0] * 32 + 16 - 10; G.game.player.y = gj.pos[1] * 32 + 16 - 10;
G.handleKey("KeyE");
assert(G.game.giftsFound.has(gj.key) && G.game.journal.some(l => l.includes("CADEAU")),
       "cadeau caché du jardin trouvé en fouillant (E)");
assert(G.game.state === "play", "la trouvaille d'un cadeau continue l'enquête");
G.reset();
assert(G.game.giftsFound.size === 0, "reset : cadeaux remis en jeu");
G.game.floor = 0;

// ------------------------------------------------------------ bouton Son
G.toggleSound();
assert(G.game.muted === true, "bouton Son : son coupé");
G.toggleSound();
assert(G.game.muted === false && G.game.banner.includes("Son activé"),
       "bouton Son : son réactivé, bannière affichée");

// ------------------------------------------------------------ v53 : pacman plus facile + fin festive
assert(G.PAC_CAT_SP < G.PAC_SP, "v53 : Moustache plus lent que l'enquêteur");
assert(G.PAC_CELL > 18 && G.PAC_X0 >= 0 && G.PAC_Y0 >= 96,
       "v53 : plateau pacman agrandi, jamais sous les boutons");
assert(G.PAC_Y0 + G.PACM.length * G.PAC_CELL <= G.HEIGHT,
       "v53 : le plateau tient dans l'écran");

assert(G.VERSION === "v76", "version canonical v76");
for (const state of ["memintro", "snowintro", "cuisineintro"]) {
  G.reset();
  G.game.state = state;
  let drew = true;
  try { G.draw(); } catch (_) { drew = false; }
  assert(drew, `${state} : intro dessinée sans état non initialisé`);
}

G.reset();
G.game.floor = 0;
G.game.player.x = 9 * 32 + 6; G.game.player.y = 3 * 32 + 6;
G.handleKey("KeyE");
assert(G.game.state === "dialog" && G.game.journal.some(l => l.includes("cageots")),
       "une fouille de la cour est prioritaire sur la bataille de neige");
G.handleKey("KeyE");
G.game.floor = 2;
G.game.player.x = 14 * 32 + 6; G.game.player.y = 7 * 32 + 6;
G.handleKey("KeyE");
assert(G.game.state === "dialog" && G.game.journal.some(l => l.includes("coffre")),
       "une fouille de la salle de jeux est prioritaire sur le Memory");

G.reset(); G.initMem(); G.game.state = "mem";
assert(G.mem.cards.length === 12 && G.mem.cards.every(c => !c.done && !c.face),
       "Memory : 12 cartes réinitialisées");
assert(G.MEM_COLS === 3 && G.MEM_ROWS === 4 && G.MEM_CARD_W === 240 && G.MEM_CARD_H === 170 && G.MEM_ICON_SCALE === 3,
       "Memory v75 : grille 3×4, cartes 240×170 et dessins triplés");
const memRects = Array.from({ length: 12 }, (_, i) => G.memCardRect(i));
assert(new Set(memRects.map(r => r.x)).size === 3 && new Set(memRects.map(r => r.y)).size === 4,
       "Memory v75 : 3 colonnes et 4 rangées effectivement positionnées");
assert(memRects.every(r => r.x >= 0 && r.x + r.w <= G.WIDTH && r.y >= 100 && r.y + r.h <= G.MG_BOTTOM),
       "Memory v75 : toutes les grandes cartes restent dans la zone jouable");
assert(G.MEM_CARD_W * G.MEM_CARD_H >= 2.5 * 110 * 130,
       "Memory v75 : la surface des cartes est presque triplée");
assert(G.mem.preview === 3 && G.mem.elapsed === 0, "Memory v74 : aperçu de 3 secondes avant le chrono");
const mr = G.memCardRect(0);
G.memClick(mr.x + mr.w / 2, mr.y + mr.h / 2);
assert(G.mem.sel.length === 0, "Memory v74 : les cartes ne sont pas cliquables pendant l'aperçu");
G.updateMem(3.1);
assert(G.mem.preview === 0, "Memory v74 : l'aperçu se termine automatiquement");
G.memClick(mr.x + mr.w / 2, mr.y + mr.h / 2);
G.updateMem(1 / 60);
assert(G.mem.sel.length === 1 && G.mem.elapsed > 0, "Memory v74 : jeu et chrono actifs après l'aperçu");
G.mem.cards.forEach(c => { c.done = true; });
G.updateMem(1 / 60);
assert(G.game.state === "memwin" && G.memRating() === 3, "Memory v74 : victoire et évaluation en étoiles");
let memDrew = true;
try { G.draw(); } catch (_) { memDrew = false; }
assert(memDrew, "Memory v74 : écran de victoire dessiné");
G.handleKey("KeyR");
assert(G.game.state === "mem" && G.mem.preview === 3 && G.mem.moves === 0, "Memory v74 : R relance une nouvelle partie");

G.reset(); G.initSnow(); G.game.state = "snow";
const aim0 = G.snow.aim;
G.pressed.add("ArrowUp"); G.updateSnow(0.1, G.pressed); G.pressed.clear();
assert(G.snow.aim < aim0, "bataille de neige : le clavier modifie la visée");
G.snowShoot();
assert(G.snow.balls.length === 1 && G.snow.balls[0].owner === "me" && G.snow.shotActive,
       "bataille de neige : le tir du joueur part réellement");
G.snowShoot();
assert(G.snow.balls.length === 1, "bataille de neige : un seul tir actif par tour");
G.snow.balls[0].x = -1000; G.snow.balls[0].y = 0;
G.updateSnow(1 / 60, G.pressed);
assert(G.snow.turn === "foe" && !G.snow.shotActive,
       "bataille de neige : une boule perdue passe la main");
G.snow._foeThinking = true; G.snow._foeAt = G.snow.t - 1.3;
G.updateSnow(1 / 60, G.pressed);
assert(G.snow.balls.some(b => b.owner === "foe"), "bataille de neige : l'adversaire tire vraiment");

G.reset(); G.initSnow(); G.game.state = "snow";
G.snowChargeStart(); G.snow.t += 1; G.updateSnow(0, G.pressed);
assert(G.snow.power > 0.15, "bataille de neige : maintenir charge la puissance");
G.snowChargeEnd();
assert(G.snow.balls.length === 1 && !G.snow.charging, "bataille de neige : relâcher déclenche le tir");
G.reset(); G.initSnow(); G.game.state = "snow";
G.snowChargeStart();
windowListeners.pointerup.forEach(fn => fn());
assert(G.snow.balls.length === 1, "bataille de neige : le relâchement hors canvas termine le tir");
G.reset(); G.initSnow(); G.game.state = "snow";
G.snowChargeStart();
canvas.listeners.pointercancel[0]({ pointerId: 1 });
assert(!G.snow.charging && G.snow.balls.length === 0, "bataille de neige : une annulation ne tire pas");

// ---------------------------------------------- v73 : gameplay neige amélioré
G.reset(); G.initSnow(); G.game.state = "snow";
G.pressed.add("ArrowDown");
for (let i = 0; i < 200; i++) G.updateSnow(1 / 60, G.pressed);
G.pressed.clear();
assert(G.snow.aim > 1.2, "neige v73 : on peut viser tout en bas");
G.reset(); G.initSnow(); G.game.state = "snow";
G.pressed.add("ArrowUp");
for (let i = 0; i < 200; i++) G.updateSnow(1 / 60, G.pressed);
G.pressed.clear();
assert(G.snow.aim < -1.5, "neige v73 : on peut viser tout en haut");
G.reset(); G.initSnow(); G.game.state = "snow";
const hpAvantChute = G.snow.me.hp;
for (let k = 0; k < 4; k++) G.digCrater(G.snow.hm, G.snow.me.x, G.terrainYAt(G.snow.hm, G.snow.me.x) + 10, 62);
for (let i = 0; i < 240; i++) G.updateSnow(1 / 60, G.pressed);
assert(G.snow.me.hp === hpAvantChute - 1, "neige v73 : une chute de trop haut fait perdre une vie");

// ---------------------------------------------- v73 : voiture de la cour
G.reset(); G.game.state = "play"; G.game.floor = 0;
// loin de la voiture : E dans la cour lance toujours la bataille de neige
G.game.player.x = 11 * 32 + 6; G.game.player.y = 3 * 32 + 6;
G.handleKey("KeyE");
assert(G.game.state === "snowintro" && !G.game.inCar, "voiture : loin d'elle, E lance toujours la bataille de neige");
G.handleKey("Escape");
assert(G.game.state === "play", "voiture : Échap ramène en jeu");
// près de la voiture : E monte dedans (pouet pouet, moteur, phares)
G.game.player.x = G.CAR.x - 10; G.game.player.y = G.CAR.y - 10;
assert(G.nearCar(), "voiture : le joueur est bien détecté à côté");
G.handleKey("KeyE");
assert(G.game.inCar === true && G.game.state === "play", "voiture : E près d'elle fait monter dedans (pas un mini-jeu)");
// conduite : plus rapide qu'à pied (mesuré avant d'atteinder le mur ouest)
G.CAR.x = G.CAR.homeX; G.CAR.y = G.CAR.homeY; G.CAR.speed = 0;
const carX0 = G.CAR.x;
for (let i = 0; i < 25; i++) G.driveCar(-1, 0);
assert(G.CAR.x < carX0 - 100, "voiture : elle roule vite (" + Math.round(carX0 - G.CAR.x) + "px en 25 frames, contre ~87 à pied)");
assert(G.CAR.speed > 6, "voiture : vitesse de pointe " + G.CAR.speed.toFixed(1) + " > 3.5 à pied");
// confinée à la cour : impossible de rentrer dans la maison (mur sud y=160)
for (let i = 0; i < 400; i++) G.driveCar(0, 1);
assert(G.CAR.y <= G.COUR_PX.y1 - G.CAR.h / 2 + 0.01, "voiture : impossible d'entrer dans la maison (y=" + G.CAR.y.toFixed(1) + ")");
for (let i = 0; i < 400; i++) G.driveCar(1, 0);
assert(G.CAR.x <= G.COUR_PX.x1 - G.CAR.w / 2 + 0.01, "voiture : confinée à la cour à l'est (x=" + G.CAR.x.toFixed(1) + ")");
for (let i = 0; i < 400; i++) G.driveCar(-1, 0);
assert(G.CAR.x >= G.COUR_PX.x0 + G.CAR.w / 2 - 0.01, "voiture : confinée à la cour à l'ouest (x=" + G.CAR.x.toFixed(1) + ")");
// le joueur suit la voiture (caméra) puis redescend avec E
assert(Math.abs(G.game.player.x + 10 - G.CAR.x) < 0.01, "voiture : la caméra suit la voiture");
G.handleKey("KeyE");
assert(G.game.inCar === false, "voiture : E à nouveau fait descendre");
assert(G.game.player.x >= G.COUR_PX.x0 && G.game.player.x <= G.COUR_PX.x1, "voiture : on descend dans la cour");
// reset : la voiture retourne à sa place et on n'est plus dedans
G.game.inCar = true; G.CAR.x = 300;
G.reset();
assert(!G.game.inCar && G.CAR.x === G.CAR.homeX, "voiture : reset la regare à sa place");

// ---------------------------------------------- v76 : vie synchronisée + skis du jardin
const game = G.game;
const hpBarColor = G.hpBarColor;
assert(hpBarColor(1) === "#50e050" && hpBarColor(0.5) === "#ffd700" && hpBarColor(0.2) === "#ff4060", "v76 : les cœurs et la jauge de vie partagent les trois couleurs");

G.reset();
game.state = "play";
game.floor = 0;
assert(G.skisCanBe(G.SKIS.homeX, G.SKIS.homeY), "v76 : les skis reposent dans le jardin");
assert(!G.skisCanBe(13 * 32 + 16, 19 * 32 + 16), "v76 : les skis ne peuvent pas monter sur la terrasse");
assert(!G.skisCanBe(8 * 32 + 20, 22 * 32 + 16), "v76 : même les extrémités des skis et des bâtons restent dans le jardin");
game.player.x = G.SKIS.x - 10;
game.player.y = G.SKIS.y - 10;
assert(G.nearSkis(), "v76 : on peut chausser les skis à proximité");
G.handleKey("KeyE");
assert(game.onSkis && game.state === "play" && game.banner.includes("Waou"), "v76 : E chausse les skis avec le cri de départ");
const skiStartX = G.SKIS.x;
for (let i = 0; i < 25; i++) G.driveSkis(-1, 0);
assert(G.SKIS.x < skiStartX - 80 && G.SKIS.speed > 5, "v76 : les skis avancent rapidement et fluidement");
assert(Math.abs(game.player.x - (G.SKIS.x - 10)) < 0.01 && Math.abs(game.player.y - (G.SKIS.y - 10)) < 0.01, "v76 : le joueur suit les skis");
const glideSpeed = G.SKIS.speed;
const glideX = G.SKIS.x;
G.driveSkis(0, 0);
assert(G.SKIS.speed < glideSpeed && G.SKIS.speed > 0 && G.SKIS.x < glideX, "v76 : les skis glissent après le relâchement");
assert(G.SKIS.tracks.length > 0, "v76 : les skis laissent des traces");
G.SKIS.x = 13 * 32 + 16;
G.SKIS.y = 22 * 32 + 16;
G.SKIS.vx = G.SKIS.vy = 0;
for (let i = 0; i < 400; i++) G.driveSkis(0, -1);
assert(G.zoneNameAt(0, Math.floor(G.SKIS.x / 32), Math.floor(G.SKIS.y / 32)) === "Jardin" && G.SKIS.y >= 21 * 32 + G.SKIS_CLEARANCE, "v76 : poussé vers le haut, le ski s'arrête avant la terrasse");
for (let i = 0; i < 400; i++) G.driveSkis(1, 0);
assert(G.zoneNameAt(0, Math.floor(G.SKIS.x / 32), Math.floor(G.SKIS.y / 32)) === "Jardin" && G.SKIS.x <= 20 * 32 - G.SKIS_CLEARANCE, "v76 : les skis restent dans les limites est du jardin");
for (let i = 0; i < 400; i++) G.driveSkis(-1, 0);
assert(G.zoneNameAt(0, Math.floor(G.SKIS.x / 32), Math.floor(G.SKIS.y / 32)) === "Jardin" && G.SKIS.x >= 8 * 32 + G.SKIS_CLEARANCE, "v76 : les skis restent dans les limites ouest du jardin");
G.handleKey("KeyE");
assert(!game.onSkis && game.state === "play", "v76 : E retire les skis");
game.onSkis = true;
G.SKIS.x = 0;
G.SKIS.y = 0;
G.reset();
assert(!game.onSkis && G.SKIS.x === G.SKIS.homeX && G.SKIS.y === G.SKIS.homeY && G.SKIS.tracks.length === 0, "v76 : le reset remet les skis au jardin et efface les traces");
G.reset();
game.state = "play";
game.floor = 0;
G.SKIS.x = 13 * 32 + 16;
G.SKIS.y = 21 * 32 + G.SKIS_CLEARANCE;
game.player.x = G.SKIS.x - 10;
game.player.y = 20 * 32 + 16;
assert(!G.nearSkis(), "v76 : impossible de chausser les skis depuis la terrasse");
G.enterSkis();
assert(!game.onSkis && game.banner.includes("jardin"), "v76 : l'équipement depuis la terrasse est refusé");

const touchCss = fs.readFileSync("docs/style.css", "utf8");
assert(touchCss.includes("-webkit-touch-callout: none") && touchCss.includes("-webkit-user-drag: none"), "v76 : iPhone ne doit plus afficher le cadre de sélection");
assert(src.includes('document.addEventListener("contextmenu"') && src.includes('document.addEventListener("selectstart"'), "v76 : les menus et sélections tactiles longs sont bloqués");

// ---------------------------------------------- v73 : jauge animée + shows suspects
G.reset(); G.initSnow(); G.game.state = "snow";
G.snowChargeStart();
G.snow.t += 0.6; G.updateSnow(0, G.pressed);
const pj1 = G.snow.power;
G.snow.t += 0.6; G.updateSnow(0, G.pressed);
const pj2 = G.snow.power;
G.snow.t += 0.6; G.updateSnow(0, G.pressed);
const pj3 = G.snow.power;
assert(pj2 > pj1 && pj3 < pj2, "jauge v73 : la force oscille en temps réel (" + pj1.toFixed(2) + " -> " + pj2.toFixed(2) + " -> " + pj3.toFixed(2) + ")");
G.snowChargeEnd();
assert(G.snow.shotFlash > 0, "jauge v73 : flash « TIR ! » à la fin du lancer");

G.reset(); G.game.state = "play"; G.game.floor = 1;
G.resetShows(1000);
G.SHOWS.louis.nextAt = 999; G.SHOWS.louis.until = 0;
G.updateShows(1000);
assert(G.showActive("louis", 1000) && G.SHOWS.louis.until > 1000, "shows v73 : Louis dit « Allohomora ! » et lance son sort");
G.SHOWS.martin.nextAt = 999; G.SHOWS.martin.until = 0;
G.updateShows(1000);
assert(G.showActive("martin", 1000), "shows v73 : Martin se jette à terre et tire dans tous les sens");
G.SHOWS.agathe.nextAt = 999; G.SHOWS.agathe.until = 0;
G.updateShows(1000);
assert(G.showActive("agathe", 1000), "shows v73 : Agathe se met à danser");
G.SHOWS.edouard.nextAt = 999; G.SHOWS.edouard.until = 0;
G.updateShows(1000);
assert(G.showActive("edouard", 1000), "shows v73 : Édouard met son masque et fait de l'escrime");
G.game.floor = 0;
G.SHOWS.louis.until = 0; G.SHOWS.louis.nextAt = 999;
G.updateShows(1000);
assert(!G.showActive("louis", 1000), "shows v73 : pas de show quand on est sur un autre étage");

G.reset(); G.initCuisine(); G.game.state = "cuisine";
G.cuisine.line1.pos = 0.5; G.cuisine.line2.pos = 0;
G.cuisineHit();
assert(G.cuisine.score === 3 && G.cuisine.step === 1, "cuisine : un tir parfait marque 3 points");
G.initCuisine(); G.game.state = "cuisine";
G.cuisine.line1.pos = 0; G.cuisine.line2.pos = 0; G.cuisineHit();
assert(G.cuisine.misses === 1 && G.cuisine.step === 1, "cuisine : un mauvais toucher compte un raté");
G.initCuisine(); G.game.state = "cuisine";
G.cuisine.step = G.CUISINE_STEPS - 1; G.cuisine.line1.pos = 1; G.cuisine.line2.pos = 1;
G.updateCuisine(0);
assert(G.cuisine.step === G.CUISINE_STEPS && G.game.state === "cuisinewin",
       "cuisine : la progression ne dépasse jamais la dernière étape");

G.reset(); G.game.state = "title";
const tapEvent = { preventDefault: noop, stopPropagation: noop };
btnPlay.listeners.touchend[0](tapEvent);
btnPlay.listeners.click[0](tapEvent);
assert(G.game.state === "intro", "JOUER : touchend + click ne sautent pas l'introduction");
G.game.state = "title";
const pointerEvent = { clientX: 100, clientY: 100, pointerId: 1, preventDefault: noop };
canvas.listeners.pointerdown[0](pointerEvent);
canvas.listeners.click[0]({ preventDefault: noop });
assert(G.game.state === "intro", "canvas : pointerdown + click ne sautent pas l'introduction");
G.game.state = "cuisinewin";
canvas.listeners.pointerdown[0](pointerEvent);
assert(G.game.state === "play", "victoire cuisine : le toucher continue la partie");
G.reset();
assert(G.game.zoom === 0 && G.snow === null && G.mem.cards.length === 0 &&
       G.cuisine.step === 0 && G.pressed.size === 0,
       "reset : vue, entrées et tous les mini-jeux sont réinitialisés");

G.reset(); G.initArk(); G.game.state = "arkwin"; G.continueArk();
assert(G.ark.level === 2 && G.game.state === "ark" && G.ark.bricks.length === 48 && G.ark.total === 48,
       "Arkanoïd v74 : le niveau 1 débloque un niveau 2 de 48 briques");
assert(G.ark.bricks.filter(b => b.kind === "a").length === 12 && G.ark.basePad === 100,
       "Arkanoïd v74 : 12 briques blindées et raquette raccourcie");
const armor = G.ark.bricks.find(b => b.kind === "a"), armorLeft = G.ark.left;
G.hitBrick(armor, "shot");
assert(armor.hp === 1 && G.ark.left === armorLeft, "Arkanoïd v74 : premier impact sur une brique blindée");
G.hitBrick(armor, "shot");
assert(G.ark.left === armorLeft - 1, "Arkanoïd v74 : second impact détruit la brique blindée");
G.game.state = "ark";
let arkDrew = true;
try { G.draw(); } catch (e) { arkDrew = false; console.error(e); }
assert(arkDrew, "Arkanoïd v74 : niveau 2 dessiné");
G.ark.bricks = []; G.ark.left = 0; G.updateArk();
assert(G.game.state === "arkwin", "Arkanoïd v74 : le niveau 2 peut être terminé");
G.continueArk();
assert(G.game.state === "play" && G.game.journal.some(l => l.includes("BONUS boules")),
       "Arkanoïd v74 : la victoire du niveau 2 donne le bonus final");

G.reset(); G.initInv(); G.game.state = "invwin"; G.continueInv();
assert(G.inv.level === 2 && G.game.state === "inv" && G.inv.aliens.length === 40 && G.inv.total === 40,
       "Invasion v74 : le niveau 2 contient 40 araignées");
const queen = G.inv.aliens.find(a => a.kind === "reine");
G.hitAlien(queen, "shot");
assert(queen.alive && queen.hp === 1 && G.inv.left === 40, "Invasion v74 : la reine résiste au premier tir");
G.hitAlien(queen, "shot");
assert(!queen.alive && G.inv.left === 39, "Invasion v74 : la reine tombe au second tir");
G.game.state = "inv";
let invDrew = true;
try { G.draw(); } catch (e) { invDrew = false; console.error(e); }
assert(invDrew, "Invasion v74 : niveau 2 dessiné");
G.inv.aliens = []; G.inv.left = 0; G.updateInv();
assert(G.game.state === "invwin", "Invasion v74 : le niveau 2 peut être terminé");
G.continueInv();
assert(G.game.state === "play" && G.game.journal.some(l => l.includes("BONUS toiles")),
       "Invasion v74 : la victoire du niveau 2 donne le bonus final");

G.reset(); G.initPlat(); G.game.state = "platwin"; G.continuePlat();
assert(G.plat.level === 2 && G.game.state === "plat" && G.plat.cats.length === 10 && G.plat.gifts.length === 10 && G.platConfig() === G.PLAT2,
       "Plateforme v74 : second parcours avec 10 chats et 10 cadeaux");
G.plat.invulnT = 999;
const cp = G.PLAT2.checkpoint;
G.plat.p.x = cp[0] * 32; G.plat.p.y = (G.PLAT2.H - 1) * 32 - G.plat.p.h;
G.plat.p.vx = 0; G.plat.p.vy = 0; G.plat.p.onGround = true;
G.updatePlat();
assert(G.plat.checkpoint, "Plateforme v74 : le drapeau active le checkpoint");
const checkpointX = G.plat.safeX;
G.plat.invulnT = 0;
G.plat.p.y = (G.PLAT2.H + 3) * 32; G.plat.p.onGround = false;
G.updatePlat();
assert(G.plat.hearts === 2 && G.plat.p.x === checkpointX, "Plateforme v74 : une chute reperd un coeur au checkpoint");
G.game.state = "plat";
let platDrew = true;
try { G.draw(); } catch (e) { platDrew = false; console.error(e); }
assert(platDrew, "Plateforme v74 : niveau 2 dessiné");
G.game.state = "platwin"; G.continuePlat();
assert(G.game.state === "play" && G.game.journal.some(l => l.includes("BONUS etoile")),
       "Plateforme v74 : la victoire du niveau 2 donne le bonus final");
G.initPlat(1); G.game.state = "plat"; G.plat.hearts = 2; G.plat.got = 3; G.plat.invulnT = 999;
const healGift = G.plat.gifts[3];
G.plat.p.x = healGift.tx * 32 + 6; G.plat.p.y = healGift.ty * 32 + 10; G.plat.p.vy = 0;
G.updatePlat();
assert(G.plat.got === 4 && G.plat.hearts === 3, "Plateforme v74 : chaque tranche de 4 cadeaux peut rendre un coeur");
G.reset(); G.initPlat(2); G.game.state = "plat"; G.plat.invulnT = 99999;
G.pressed.add("ArrowRight");
let platformFrames = 0;
for (; platformFrames < 2000 && G.game.state === "plat"; platformFrames++) {
  if (G.plat.p.onGround && platformFrames % 10 === 0) G.pressed.add("ArrowUp");
  G.updatePlat(); G.pressed.delete("ArrowUp");
}
G.pressed.clear();
assert(G.game.state === "platwin" && G.plat.p.x >= G.PLAT2.star[0] * 32 - 34,
       "Plateforme v74 : le parcours complet du niveau 2 est terminable (" + platformFrames + " frames)");

G.reset(); G.initPac(); G.game.state = "pac"; G.pac.freeze = 0; G.pac.cat.x = -999; G.pac.cat.y = -999;
assert(G.pac.powerUps.length === 3, "Nage v74 : 3 super-bulles dans le labyrinthe");
const power = G.pac.powerUps[0], powerPos = G.pacCenter(power.cx, power.cy);
G.pac.p.x = powerPos.x; G.pac.p.y = powerPos.y;
G.updatePac();
assert(power.got && G.pac.power > 300 && G.pac.score >= 50, "Nage v74 : une super-bulle active la fuite de Moustache");
G.pac.cat.x = G.pac.p.x; G.pac.cat.y = G.pac.p.y; G.pac.catFreeze = 0;
G.updatePac();
assert(G.pac.score >= 350 && G.pac.catFreeze > 0 && G.pac.hearts === 3 && G.pac.power === 0,
       "Nage v74 : capturer Moustache pendant la super-bulle marque 300 points sans perte");
let pacDrew = true;
try { G.draw(); } catch (e) { pacDrew = false; console.error(e); }
assert(pacDrew, "Nage v74 : super-bulles et score dessinés");

G.reset();
const terrain1 = G.makeTerrain(1), terrain2 = G.makeTerrain(2);
assert(terrain1.some((v, i) => v !== terrain2[i]), "Neige v74 : le niveau 2 a un relief différent");
G.initSnow(); G.game.state = "snowwin"; G.snow.winner = "TU AS GAGNÉ ! 🎉";
assert(G.snowPlayerWon(), "Neige v74 : la victoire du joueur est reconnue");
let snowWinDrew = true;
try { G.draw(); } catch (e) { snowWinDrew = false; console.error(e); }
assert(snowWinDrew, "Neige v74 : écran de passage au niveau 2 dessiné");
G.continueSnow();
assert(G.snow.level === 2 && G.snow.maxHp === 4 && G.snow.me.hp === 4 && G.game.state === "snow",
       "Neige v74 : la tempête commence avec 4 coeurs");
G.snow.turn = "foe"; G.snow.shotActive = false; G.snow._foeThinking = true; G.snow._foeAt = G.snow.t - 0.8;
G.updateSnow(1 / 60, G.pressed);
assert(G.snow.balls.some(b => b.owner === "foe"), "Neige v74 : l'adversaire du niveau 2 réfléchit plus vite");
G.game.state = "snow";
let snowDrew = true;
try { G.draw(); } catch (e) { snowDrew = false; console.error(e); }
assert(snowDrew, "Neige v74 : tempête dessinée");
G.game.state = "snowwin"; G.snow.winner = "TU AS GAGNÉ ! 🎉"; G.continueSnow();
assert(G.game.state === "play", "Neige v74 : gagner la tempête termine le duel");
G.initSnow(2); G.game.state = "snowwin"; G.snow.winner = "L'ADVERSAIRE GAGNE !"; G.continueSnow();
assert(G.game.state === "snow" && G.snow.level === 2 && G.snow.me.hp === 4,
       "Neige v74 : une défaite relance le même niveau");

console.log(`\nOK: ${n} assertions passées`);
