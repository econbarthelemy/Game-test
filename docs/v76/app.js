"use strict";

const TILE = 32;
const MAP_W = 30, MAP_H = 34;
const HUD_H = 64;
// Ecran vertical (telephone en portrait) : la vue gagne en hauteur pour que le
// jeu occupe tout l'ecran ; paysage / desktop : vue classique 960x704.
const WIN_W = (typeof window !== "undefined" && window.innerWidth) || 960;
const WIN_H = (typeof window !== "undefined" && window.innerHeight) || 700;
const TALL_VIEW = WIN_H > WIN_W * 1.05;
const WIDTH = MAP_W * TILE;
const HEIGHT = MAP_H * TILE + HUD_H + (TALL_VIEW ? MAP_H * TILE : 0);

const TITLE = "Le Mystère de la Nuit de Noël — 3, rue Coli";
const FLOOR_NAMES = ["Rez-de-chaussée", "1er étage", "2e étage"];
const STAIR_UP = [12, 6];   // marcher vers le nord dans l'escalier = monter
const STAIR_DOWN = [12, 7]; // marcher vers le sud = descendre

const COLORS = {
  WHITE: "#f0f0f0", YELLOW: "#fad250", GREEN: "#78dc78", RED: "#e65a5a",
  BLUE: "#6ea0fa", PURPLE: "#be78e6", ORANGE: "#f0a046", GOLD: "#e8d5a0",
};
const BULB_COLORS = ["#e65a5a", "#fad250", "#78dc78", "#6ea0fa"];

// ------------------------------------------------------------- carte : murs
// Rects de tuiles [x, y, w, h] par étage.
const FLOOR_WALLS = [
  [[0, 0, 30, 1], [0, 33, 30, 1], [0, 0, 1, 34], [29, 0, 1, 34], [0, 5, 30, 1], [0, 18, 10, 1], [12, 18, 1, 1], [15, 18, 1, 1], [18, 18, 12, 1], [1, 1, 7, 4], [20, 1, 9, 4], [0, 6, 8, 12], [20, 6, 10, 12], [8, 6, 1, 12], [19, 6, 1, 12], [15, 6, 1, 11], [15, 17, 1, 1], [16, 9, 3, 1], [1, 21, 7, 12], [20, 21, 9, 12]],
  [[0, 0, 30, 6], [0, 18, 30, 16], [0, 6, 8, 12], [20, 6, 10, 12], [8, 6, 1, 12], [19, 6, 1, 12], [11, 6, 1, 3], [16, 6, 1, 4], [9, 10, 2, 1], [11, 10, 1, 1], [17, 10, 2, 1], [12, 11, 1, 7], [16, 11, 1, 2], [16, 14, 1, 4], [12, 14, 4, 1], [14, 15, 1, 3]],
  [[0, 0, 30, 6], [0, 18, 30, 16], [0, 6, 8, 12], [20, 6, 10, 12], [8, 6, 1, 12], [19, 6, 1, 12], [13, 6, 1, 6], [9, 12, 10, 1], [12, 13, 1, 5]]
];

// Portes (tuiles retirées des murs) par étage.
const FLOOR_DOORS = [
  new Set(["13,5", "15,7", "15,14"]),   // entree nord (couronne), garage (feuille), embrasure cuisine
  new Set(["11,8", "16,8", "11,10", "13,14", "15,14", "16,13"]),
  new Set(["13,8", "10,12", "16,12"])
];

// Pièces [x, y, w, h, nom] par étage (le premier qui correspond gagne).
const FLOOR_ZONES = [
  [
    { r: [0, 0, 30, 1], name: "Rue" },
    { r: [8, 1, 12, 4], name: "Cour" },
    { r: [9, 6, 3, 3], name: "Boudoir" },
    { r: [16, 6, 3, 3], name: "Garage" },
    { r: [13, 6, 2, 3], name: "Hall" },
    { r: [12, 6, 1, 3], name: "Escalier" },
    { r: [9, 9, 6, 9], name: "Salle à manger" },
    { r: [16, 10, 3, 8], name: "Cuisine" },
    { r: [1, 19, 28, 2], name: "Terrasse" },
    { r: [8, 21, 12, 12], name: "Jardin" },
  ],
  [
    { r: [9, 6, 2, 4], name: "Chambre de Louis" },
    { r: [17, 6, 2, 4], name: "Chambre d'Édouard" },
    { r: [9, 11, 3, 7], name: "Chambre de Martin" },
    { r: [17, 11, 2, 7], name: "Chambre d'Agathe" },
    { r: [12, 14, 2, 4], name: "Buanderie" },
    { r: [14, 14, 2, 4], name: "Salle de bain" },
    { r: [11, 6, 5, 4], name: "Palier" },
    { r: [12, 10, 5, 4], name: "Palier" },
    { r: [0, 0, 30, 6], name: "Toit" },
    { r: [0, 18, 30, 16], name: "Toit" },
  ],
  [
    { r: [9, 6, 4, 6], name: "Grenier" },
    { r: [14, 6, 5, 6], name: "Salle de jeux" },
    { r: [9, 13, 3, 5], name: "Salle de bain" },
    { r: [13, 13, 6, 5], name: "Chambre 5" },
    { r: [0, 0, 30, 6], name: "Toit" },
    { r: [0, 18, 30, 16], name: "Toit" },
  ]
];

const OUTSIDE = { "Jardin": 1, "Cour": 1, "Terrasse": 1 };

// ------------------------------------------------------------- personnages
const SUSPECTS = {
  pauline: {
    name: "Pauline", floor: 0, pos: [12, 13],
    look: { body: "#8a3a5a", hair: "#5a3a1e", skin: "#e8b98a" },
    testimony: "Pauline : « Je jouais du piano, juste à côté de la cuisine, quand Louis est passé en coup de vent avec le grand seau... Il disait qu'il allait \"sauver une créature\". »",
  },
  jean: {
    name: "Jean", floor: 0, pos: [10, 14],
    look: { body: "#2e4a72", hair: "#5a3a1e", skin: "#d8a878" },
    testimony: "Jean : « Je réchauffais mes pieds devant la cheminée. Par la fenêtre, j'ai vu des petites traces de pas dans la neige... elles allaient vers l'étang gelé du jardin. »",
  },
  martin: {
    name: "Martin", floor: 1, pos: [10, 13], patrol: true,
    look: { body: "#6a7a4a", hair: "#2a2018", skin: "#dfa878", hat: "#55642f", gun: true },
    testimony: "Martin : « De faction devant ma chambre, j'ai entendu un bruit de seau et des gouttes sur les marches. Un militaire ne se trompe pas : il y a eu un passage ! »",
  },
  agathe: {
    name: "Agathe", floor: 1, pos: [17, 13], sing: true, dance: true,
    look: { body: "#c22a6a", hair: "#e8c96a", skin: "#e8b98a" },
    testimony: "Agathe : « La la la~ Je chantais des cantiques dans ma chambre ! Entre deux couplets, j'ai entendu un glou-glou et une petite voix : \"ils auront plus chaud là-haut\"... »",
  },
  edouard: {
    name: "Édouard", floor: 1, pos: [17, 8], lunge: true,
    look: { body: "#e8e8f0", hair: "#2a2a30", skin: "#e8b98a", fleuret: true },
    testimony: "Édouard : « Riposte ! Je m'entraînais à l'escrime dans ma chambre. L'autre jour, dans la salle de jeux, j'ai failli tomber sur la boîte de l'aquarium, VIDE, avec une traînée d'eau qui filait vers le grenier ! »",
  },
  louis: {
    name: "Louis", floor: 1, pos: [10, 7],
    look: { body: "#2a2a3a", hair: "#1a1a20", skin: "#e8b98a", scarf: "#8a1a1a", glasses: true, wand: true },
    testimony: "Louis : « Vous avez trouvé... C'est moi ! Avec mon sortilège de Repelimoissons, j'ai mis les six poissons dans le vieil aquarium, caché SOUS la grande table du grenier. Ils seront au chaud pour Noël ! »",
  },
};

const CLUES = {
  etang: {
    name: "Étang gelé", floor: 0, pos: [11, 25], decor: true,
    text: "L'étang du jardin est gelé... mais la glace est brisée en un endroit, comme si quelqu'un avait creusé pour sortir quelque chose de l'eau !",
  },
  seau: {
    name: "Seau mouillé", floor: 0, pos: [17, 14],
    text: "Un grand seau traîne près de la cuisinière. Il est encore mouillé... et ça sent furieusement l'étang.",
  },
  traces: {
    name: "Traces mouillées", floor: 1, pos: [13, 8],
    text: "De petites traces de pas mouillées traversent le palier de l’étage... elles montent deux par deux les marches, droit vers le GRENIER !",
  },
  livre: {
    name: "Grimoire de sorts", floor: 1, pos: [9, 9],
    text: "Sur le bureau : « Soins des créatures aquatiques », un livre de sorts emprunté à la bibliothèque. La page « Garder l'eau tiède » est marquée.",
  },
  paillettes: {
    name: "Traînée de paillettes", floor: 1, pos: [10, 8],
    text: "Des paillettes de nourriture à poissons forment une traînée qui serpente... jusqu'à la GRANDE TABLE du grenier. Que cache-t-elle dessous ?"
  },
  aquarium: {
    name: "Boîte d'aquarium", floor: 2, pos: [16, 8],
    text: "Dans la salle de jeux : la boîte cadeau de Louis est vide, c'était un aquarium... Des gouttes d'eau forment une petite traînée vers le grenier !",
  },
};

// Fin de partie : choisir un LIEU (et non une personne).
// Animaux farceurs : à chasser au balai (B) — E ne fouille pas près d'eux, trois coups et ils déguerpissent !
const CRITTERS = [
  { key: "araignee", name: "L'araignée", floor: 2, home: [10, 10], radius: 3, speed: 14, scares: 0, gone: false,
    msgs: ["Paf ! L'araignée remonte par son fil : « Pas la guirlande ! »",
           "L'araignée se cache derrière le vieil aquarium...",
           "L'araignée s'est enfuie par la fenêtre de toit. Le grenier est tranquille !"] },
  { key: "souris", name: "La souris", floor: 0, home: [17, 13], radius: 3, speed: 18, scares: 0, gone: false,
    msgs: ["Hop ! La souris file vers le placard garage !",
           "La souris se faufile sous le plan de travail...",
           "La souris s'est réfugiée dans sa cachette. La cuisine est calme."] },
  { key: "chat", name: "Moustache le chat", floor: 0, home: [12, 11], radius: 6, speed: 22, scares: 0, gone: false,
    msgs: ["Moustache bondit et renverse une boule de Noël : « Miaou, c'est ma faute ? »",
           "Moustache vous fixe... puis plonge sous le sapin.",
           "Moustache va se coucher sur le fauteuil, vaincu. Rendez le balai à Léon."] },
];
for (const c of CRITTERS) {
  c.x = c.home[0] * TILE + 16; c.y = c.home[1] * TILE + 16;
  c.tx = c.home[0]; c.ty = c.home[1]; c.retarget = 0; c.fleeT = 0; c.fleeDx = 0; c.fleeDy = 0;
}

function resetCritters() {
  for (const c of CRITTERS) {
    c.scares = 0; c.gone = false;
    c.x = c.home[0] * TILE + 16; c.y = c.home[1] * TILE + 16;
    c.tx = c.home[0]; c.ty = c.home[1]; c.retarget = 0; c.fleeT = 0;
  }
}

function updateCritters(dt) {
  for (const c of CRITTERS) {
    if (c.gone) continue;
    if (c.fleeT > 0) { // il décanille !
      c.fleeT -= dt;
      c.x += c.fleeDx * 160 * dt;
      c.y += c.fleeDy * 160 * dt;
      continue;
    }
    c.retarget -= dt;
    const ddx = c.tx * TILE + 16 - c.x, ddy = c.ty * TILE + 16 - c.y;
    if (c.retarget <= 0 || (Math.abs(ddx) < 2 && Math.abs(ddy) < 2)) {
      c.retarget = 1.2 + Math.random() * 1.6;
      for (let i = 0; i < 12; i++) {
        const nx = c.home[0] + Math.floor(Math.random() * (2 * c.radius + 1)) - c.radius;
        const ny = c.home[1] + Math.floor(Math.random() * (2 * c.radius + 1)) - c.radius;
        if (!isWallTileF(c.floor, nx, ny) && !isDoorTileF(c.floor, nx, ny)) { c.tx = nx; c.ty = ny; break; }
      }
    } else {
      const d = Math.hypot(ddx, ddy) || 1;
      c.x += (ddx / d) * c.speed * dt;
      c.y += (ddy / d) * c.speed * dt;
    }
  }
}

function chaseCritter() {
  const px = game.player.x + 10, py = game.player.y + 10;
  for (const c of CRITTERS) {
    if (c.gone || c.floor !== game.floor) continue;
    if (Math.hypot(c.x - px, c.y - py) > 56) continue;
    c.scares++;
    const dx = c.x - px, dy = c.y - py, d = Math.hypot(dx, dy) || 1;
    c.fleeDx = dx / d; c.fleeDy = dy / d; c.fleeT = 0.7;
    game.banner = c.scares >= 3 ? "🧹 " + c.msgs[2] : "Coup de balai ! " + c.msgs[c.scares - 1];
    sfxBroom();
    if (c.scares >= 3) c.gone = true;
    if (c.key === "chat" && c.scares === 1) startPlatIntro();
    if (c.key === "souris" && c.scares === 1) startArkIntro();
    if (c.key === "araignee" && c.scares === 1) startInvIntro();
    return true;
  }
  return false;
}

function drawCritters(g, t) {
  for (const c of CRITTERS) {
    if (c.gone || c.floor !== game.floor) continue;
    const x = c.x, y = c.y;
    if (c.key === "araignee") {
      g.strokeStyle = "rgba(240,240,255,0.45)";
      g.beginPath(); g.moveTo(x, y - 52); g.lineTo(x, y - 5); g.stroke();
      g.strokeStyle = "#141216";
      for (const [sx] of [[-1], [1]]) {
        for (let l = 0; l < 4; l++) {
          g.beginPath();
          g.moveTo(x + sx * 2, y);
          g.lineTo(x + sx * (5 + l), y - 4 + l * 3);
          g.stroke();
        }
      }
      g.fillStyle = "#1c1a22";
      g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#e65a5a";
      g.fillRect(x - 3, y - 2, 2, 2); g.fillRect(x + 1, y - 2, 2, 2);
    } else if (c.key === "souris") {
      g.strokeStyle = "#c89aa0";
      g.beginPath(); g.moveTo(x - 6, y); g.quadraticCurveTo(x - 14, y - 3, x - 12, y - 8); g.stroke();
      g.fillStyle = "#9a9aa6";
      g.beginPath(); g.ellipse(x, y, 7, 4.5, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#b6b6c2";
      g.beginPath(); g.arc(x - 2, y - 5, 2.5, 0, Math.PI * 2); g.arc(x + 2, y - 5, 2.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#e89ab0";
      g.fillRect(x + 6, y - 1, 2, 2);
    } else {
      g.strokeStyle = "#c07a2a";
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(x - 8, y + 3); g.quadraticCurveTo(x - 18, y - 2, x - 16, y - 10); g.stroke();
      g.lineWidth = 1;
      g.fillStyle = "#e09a3a";
      g.beginPath(); g.ellipse(x, y + 2, 10, 6, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(x + 8, y - 4, 5.5, 0, Math.PI * 2); g.fill();
      g.beginPath();
      g.moveTo(x + 4, y - 8); g.lineTo(x + 5, y - 14); g.lineTo(x + 8, y - 9); g.closePath();
      g.moveTo(x + 9, y - 9); g.lineTo(x + 12, y - 14); g.lineTo(x + 13, y - 8); g.closePath();
      g.fill();
      g.strokeStyle = "#b5701e";
      g.beginPath(); g.moveTo(x - 4, y - 1); g.lineTo(x - 4, y + 5); g.moveTo(x + 1, y - 2); g.lineTo(x + 1, y + 4); g.stroke();
      g.fillStyle = "#7ade7a";
      g.fillRect(x + 7, y - 6, 2, 2); g.fillRect(x + 10, y - 6, 2, 2);
    }
    const px = game.player.x + 10, py = game.player.y + 10;
    if (Math.hypot(x - px, y - py) < 90 && game.state === "play") {
      g.fillStyle = "#fad250";
      g.font = "bold 9px ui-monospace, Menlo, monospace";
      g.textAlign = "center";
      g.fillText("🧹 (B)", x, y - 18);
      g.textAlign = "left";
    }
  }
}

// La grande table du grenier : l'aquarium est caché dessous (fouillez avec E).
const TABLE = { x: 10.4 * TILE, y: 8 * TILE + 6 };
const SOLUTION = "Les six petits poissons nagent dans le vieil aquarium caché sous la grande table du grenier ! Louis les a sortis de l'étang gelé avec son seau pour les sauver du froid... et il a oublié de le dire à tout le monde.";

const START = [13, 3]; // dans la cour, devant la porte d'entrée

// ------------------------------------------------------------- décor : guirlandes
const GARLANDS = [
  { floor: 0, pts: [[12, 5], [13, 5], [14, 5]] },          // porte d'entree
  { floor: 0, pts: [[9, 9], [10, 9], [11, 9], [12, 9]] },  // salle a manger
  { floor: 0, pts: [[13, 6], [14, 6]] },                   // hall
  { floor: 1, pts: [[13, 6], [14, 6], [15, 6]] },
  { floor: 1, pts: [[9, 11], [10, 11], [11, 11]] },
  { floor: 1, pts: [[13, 11], [14, 11], [15, 11]] },
  { floor: 2, pts: [[9, 6], [10, 6], [11, 6]] },
  { floor: 2, pts: [[14, 6], [15, 6], [16, 6], [17, 6]] },
];

// Fenetres [floor, tx, ty] : boudoir au nord (plus petite que les baies),
// facade nord et sud aux etages. AUCUNE fenetre est/ouest (mitoyens).
const WINDOW_POS = [
  [0, 9, 5],
  [1, 9, 5], [1, 17, 5], [1, 9, 18], [1, 17, 18],
  [2, 10, 5], [2, 16, 5], [2, 10, 18], [2, 16, 18],
];
const LIT_WINDOWS = [
  new Set(["9,5"]),
  new Set(["17,5", "9,18"]),
  new Set(["16,5", "10,18"]),
];

const LIGHTS_F = [
  [
    { pos: [11.5 * TILE, 12.5 * TILE], r: 130, warm: 0.9, speed: 9, phase: 0 },
    { pos: [9.7 * TILE, 11 * TILE], r: 80, warm: 1.0, speed: 11, phase: 1.3 },
    { pos: [17 * TILE, 13.5 * TILE], r: 80, warm: 0.7, speed: 7, phase: 2.1 },
    { pos: [13.5 * TILE, 7 * TILE], r: 70, warm: 0.7, speed: 6, phase: 0.7 },
    { pos: [17 * TILE, 7.5 * TILE], r: 60, warm: 0.5, speed: 5, phase: 3.0 },
    { pos: [9.8 * TILE, 7 * TILE], r: 55, warm: 0.6, speed: 6, phase: 2.6 },
    { pos: [13 * TILE, 2.5 * TILE], r: 85, warm: 0.35, speed: 5, phase: 1.8 },
    { pos: [23 * TILE, 3 * TILE], r: 85, warm: 0.35, speed: 5, phase: 4.2 },
    { pos: [13 * TILE, 28.5 * TILE], r: 80, warm: 0.3, speed: 4, phase: 2.9 },
  ],
  [
    { pos: [9.8 * TILE, 7.5 * TILE], r: 85, warm: 0.8, speed: 7, phase: 0 },
    { pos: [14 * TILE, 8 * TILE], r: 90, warm: 0.65, speed: 6, phase: 1.1 },
    { pos: [17.8 * TILE, 7.5 * TILE], r: 85, warm: 0.8, speed: 8, phase: 2.3 },
    { pos: [10 * TILE, 14 * TILE], r: 95, warm: 0.8, speed: 8, phase: 0.5 },
    { pos: [14 * TILE, 14 * TILE], r: 90, warm: 0.65, speed: 6, phase: 3.2 },
    { pos: [17.8 * TILE, 14 * TILE], r: 85, warm: 0.8, speed: 7, phase: 1.9 },
  ],
  [
    { pos: [10.5 * TILE, 8.5 * TILE], r: 90, warm: 0.25, speed: 5, phase: 0 },
    { pos: [16 * TILE, 8.5 * TILE], r: 85, warm: 0.5, speed: 8, phase: 1.4 },
    { pos: [10 * TILE, 15 * TILE], r: 45, warm: 0.4, speed: 7, phase: 0.9 },
    { pos: [15.5 * TILE, 15 * TILE], r: 50, warm: 0.5, speed: 6, phase: 3.4 },
  ],
];

// ------------------------------------------------------------- canevas

const VERSION = "v76";
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
// Hi-DPI : rendu net sur ecrans Retina (plafonne a 2 pour garder la fluidite mobile)
const DPR = Math.min(2, window.devicePixelRatio || 1);
canvas.width = WIDTH * DPR;
canvas.height = HEIGHT * DPR;

// ------------------------------------------------------------- utilitaires

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// helper roundRect (compatible navigateurs sans ctx.roundRect)
function rr(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const gg = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return `rgb(${r},${gg},${b})`;
}

function isWallTileF(f, tx, ty) {
  for (const [x, y, w, h] of FLOOR_WALLS[f]) {
    if (tx >= x && tx < x + w && ty >= y && ty < y + h) return true;
  }
  return false;
}

function isDoorTileF(f, tx, ty) {
  return FLOOR_DOORS[f].has(`${tx},${ty}`);
}

function zoneNameAt(f, tx, ty) {
  for (const z of FLOOR_ZONES[f]) {
    const [x, y, w, h] = z.r;
    if (tx >= x && tx < x + w && ty >= y && ty < y + h) return z.name;
  }
  return FLOOR_NAMES[f];
}

function isBorderHedge(f, tx, ty) {
  return f === 0 && (tx === 0 || ty === 0 || tx === MAP_W - 1 || ty === MAP_H - 1);
}

// ------------------------------------------------------------- rendu : tuiles

function snowTile(g, x, y, rng) {
  g.fillStyle = shade("#dfe6ef", 0.96 + rng() * 0.08);
  g.fillRect(x, y, TILE, TILE);
  for (let i = 0; i < 7; i++) {
    g.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.75)" : "rgba(178,193,214,0.5)";
    g.beginPath();
    g.arc(x + rng() * TILE, y + rng() * TILE, 1 + rng() * 1.8, 0, Math.PI * 2);
    g.fill();
  }
  // cristaux de givre scintillants
  g.strokeStyle = "rgba(255,255,255,0.85)";
  for (let i = 0; i < 2; i++) {
    const sx = x + 5 + rng() * (TILE - 10), sy = y + 5 + rng() * (TILE - 10);
    g.beginPath();
    g.moveTo(sx - 2, sy); g.lineTo(sx + 2, sy);
    g.moveTo(sx, sy - 2); g.lineTo(sx, sy + 2);
    g.stroke();
  }
  // ombre bleutee du soir sur la neige
  g.fillStyle = "rgba(140,160,200,0.08)";
  g.fillRect(x, y + TILE - 6, TILE, 6);
}

function courtTile(g, x, y, rng) {
  g.fillStyle = shade("#8d867a", 0.94 + rng() * 0.12);
  g.fillRect(x, y, TILE, TILE);
  // plaques de neige pietinee
  g.fillStyle = "rgba(235,240,248,0.55)";
  g.fillRect(x, y, TILE, 5);
  if (rng() > 0.55) {
    g.fillStyle = "rgba(225,232,242,0.42)";
    g.beginPath();
    g.ellipse(x + 6 + rng() * 20, y + 10 + rng() * 16, 6 + rng() * 5, 3 + rng() * 3, rng() * 3, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 7; i++) {
    g.fillStyle = rng() > 0.5 ? "rgba(160,152,140,0.5)" : "rgba(110,104,94,0.5)";
    g.beginPath();
    g.arc(x + rng() * TILE, y + 6 + rng() * (TILE - 8), 1.2 + rng() * 1.6, 0, Math.PI * 2);
    g.fill();
  }
}

function pathTile(g, x, y, rng) {
  g.fillStyle = shade("#9a9080", 0.95 + rng() * 0.1);
  g.fillRect(x, y, TILE, TILE);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = rng() > 0.5 ? "rgba(210,215,225,0.6)" : "rgba(120,112,100,0.5)";
    g.beginPath();
    g.arc(x + 3 + rng() * (TILE - 6), y + 3 + rng() * (TILE - 6), 1 + rng() * 1.6, 0, Math.PI * 2);
    g.fill();
  }
}

function roofTile(g, x, y, tx, ty, rng) {
  g.fillStyle = shade("#565064", 0.92 + rng() * 0.16);
  g.fillRect(x, y, TILE, TILE);
  g.strokeStyle = "rgba(20,18,28,0.8)";
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(x, y + 16.5); g.lineTo(x + TILE, y + 16.5);
  g.moveTo(x + ((ty % 2) * 16) + 0.5, y); g.lineTo(x + ((ty % 2) * 16) + 0.5, y + 16);
  g.stroke();
  g.fillStyle = "rgba(255,255,255,0.05)";
  g.fillRect(x, y, TILE, 2);
}

function woodTile(g, x, y, rng, base) {
  // deux planches par tuile : teintes variees, lumiere du bord, joint ombre
  for (let i = 0; i < 2; i++) {
    const px = x + i * 16;
    g.fillStyle = shade(base, 0.88 + rng() * 0.24);
    g.fillRect(px, y, 16, TILE);
    const gr = g.createLinearGradient(px, 0, px + 16, 0);
    gr.addColorStop(0, "rgba(255,220,170,0.12)");
    gr.addColorStop(0.55, "rgba(255,220,170,0.02)");
    gr.addColorStop(1, "rgba(20,10,4,0.16)");
    g.fillStyle = gr;
    g.fillRect(px, y, 16, TILE);
    // veines du bois
    g.strokeStyle = "rgba(255,220,170,0.10)";
    for (let v = 0; v < 2; v++) {
      const gy = y + 3 + v * 13 + Math.floor(rng() * 5);
      g.beginPath();
      g.moveTo(px + 1, gy);
      g.quadraticCurveTo(px + 7, gy + 2.5, px + 16, gy - 1.5);
      g.stroke();
    }
    // joint sombre entre planches
    g.fillStyle = "rgba(24,12,4,0.5)";
    g.fillRect(px + 15, y, 1, TILE);
  }
  // separation entre longueurs de planches
  const seam = y + 10 + Math.floor(rng() * 13);
  g.fillStyle = "rgba(24,12,4,0.35)";
  g.fillRect(x, seam, TILE, 1);
  // noeud du bois
  if (rng() > 0.7) {
    const kx = x + 4 + rng() * 22, ky = y + 5 + rng() * 20;
    g.strokeStyle = "rgba(40,22,8,0.55)";
    g.beginPath(); g.arc(kx, ky, 2.2, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(kx, ky, 0.9, 0, Math.PI * 2); g.stroke();
  }
  // reflet doux du haut de tuile
  g.fillStyle = "rgba(255,240,210,0.05)";
  g.fillRect(x, y, TILE, 2);
}

function checkerTile(g, x, y, tx, ty, light, dark) {
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      const px = x + i * 16, py = y + j * 16;
      const lightCell = (tx + ty + i + j) % 2 === 0;
      g.fillStyle = lightCell ? light : dark;
      g.fillRect(px, py, 16, 16);
      // carrelage brillant : reflet en haut, ombre en bas, bords biseautes
      const gr = g.createLinearGradient(px, py, px, py + 16);
      gr.addColorStop(0, lightCell ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.10)");
      gr.addColorStop(0.55, "rgba(255,255,255,0.02)");
      gr.addColorStop(1, "rgba(0,0,0,0.18)");
      g.fillStyle = gr;
      g.fillRect(px, py, 16, 16);
      g.fillStyle = "rgba(255,255,255,0.13)";
      g.fillRect(px, py, 16, 1);
      g.fillStyle = "rgba(0,0,0,0.18)";
      g.fillRect(px, py + 15, 16, 1);
    }
  }
  g.strokeStyle = "rgba(50,46,40,0.7)";
  g.lineWidth = 1;
  g.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
  g.beginPath();
  g.moveTo(x + 16.5, y); g.lineTo(x + 16.5, y + TILE);
  g.moveTo(x, y + 16.5); g.lineTo(x + TILE, y + 16.5);
  g.stroke();
}

function bathTile(g, x, y, tx, ty) {
  checkerTile(g, x, y, tx, ty, "#cfd8dd", "#aebcc4");
}

function stoneTile(g, x, y, tx, ty, rng) {
  g.fillStyle = shade("#5f5e68", 0.94 + rng() * 0.12);
  g.fillRect(x, y, TILE, TILE);
  // granit : taches minerales
  for (let i = 0; i < 5; i++) {
    g.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.09)";
    g.beginPath();
    g.arc(x + rng() * TILE, y + rng() * TILE, 1 + rng() * 2.2, 0, Math.PI * 2);
    g.fill();
  }
  // pierres biseautees : arete claire en haut, ombre en bas
  g.fillStyle = "rgba(255,255,255,0.10)";
  g.fillRect(x, y, TILE, 1.5);
  g.fillStyle = "rgba(0,0,0,0.25)";
  g.fillRect(x, y + 14.5, TILE, 1.5);
  g.strokeStyle = "rgba(40,38,48,0.8)";
  g.lineWidth = 1;
  const off = (ty % 2) * 16;
  g.beginPath();
  g.moveTo(x + ((off + 16) % 32) + 0.5, y);
  g.lineTo(x + ((off + 16) % 32) + 0.5, y + 16);
  g.moveTo(x + 0.5, y + 16);
  g.lineTo(x + TILE + 0.5, y + 16);
  g.stroke();
}

function wallTile(g, x, y, tx, ty, rng) {
  g.fillStyle = shade("#5a5560", 0.94 + rng() * 0.12);
  g.fillRect(x, y, TILE, TILE);
  // papier peint : motif damask discret dans la partie haute
  const dx = x + 16, dy = y + 9;
  g.strokeStyle = "rgba(255,255,255,0.05)";
  g.beginPath();
  g.moveTo(dx, dy - 4);
  g.quadraticCurveTo(dx + 4, dy - 1, dx, dy + 3);
  g.quadraticCurveTo(dx - 4, dy - 1, dx, dy - 4);
  g.stroke();
  for (let i = 0; i < TILE; i += 8) {
    g.fillStyle = "rgba(255,255,255,0.035)";
    g.fillRect(x + i + ((ty * 3) % 4), y, 2, TILE);
  }
  for (let i = 0; i < 3; i++) {
    g.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)";
    g.fillRect(x + Math.floor(rng() * (TILE - 2)), y + 2 + Math.floor(rng() * 14), 2, 2);
  }
  // boiseries (wainscoting) : lambris dans la partie basse du mur
  g.fillStyle = "#4a3826";
  g.fillRect(x, y + 18, TILE, TILE - 18);
  g.fillStyle = "rgba(255,220,170,0.12)";
  g.fillRect(x, y + 18, TILE, 2);            // moulure haute
  g.fillStyle = "rgba(0,0,0,0.28)";
  g.fillRect(x, y + 20, TILE, 1);
  g.strokeStyle = "rgba(20,10,2,0.5)";
  g.strokeRect(x + 5.5, y + 23.5, TILE - 11, 5);  // panneau creuse
  // plinthe
  g.fillStyle = "#33271a";
  g.fillRect(x, y + TILE - 4, TILE, 4);
  g.fillStyle = "rgba(255,230,180,0.10)";
  g.fillRect(x, y + TILE - 4, TILE, 1);
  // joint vertical des lattes (partie haute seulement)
  g.strokeStyle = "rgba(30,28,38,0.6)";
  g.beginPath();
  g.moveTo(x + (((ty * 2) % 2) * 16 + 16) % 32 + 0.5, y);
  g.lineTo(x + (((ty * 2) % 2) * 16 + 16) % 32 + 0.5, y + 18);
  g.stroke();
}

function hedgeTile(g, x, y, rng) {
  g.fillStyle = shade("#2b4a30", 0.9 + rng() * 0.2);
  g.fillRect(x, y, TILE, TILE);
  g.fillStyle = "rgba(235,240,248,0.55)";
  g.fillRect(x, y, TILE, 7);
  for (let i = 0; i < 10; i++) {
    g.fillStyle = rng() > 0.5 ? "rgba(90,150,90,0.3)" : "rgba(12,32,18,0.4)";
    g.beginPath();
    g.arc(x + rng() * TILE, y + 6 + rng() * (TILE - 6), 2 + rng() * 3, 0, Math.PI * 2);
    g.fill();
  }
  // volume 3/4 : face avant plus sombre, arete claire sous la neige
  g.fillStyle = "rgba(0,0,0,0.34)";
  g.fillRect(x, y + TILE - 9, TILE, 9);
  g.fillStyle = "rgba(235,240,248,0.20)";
  g.fillRect(x, y + TILE - 9, TILE, 1);
}

function doorTile(g, x, y, wreath) {
  g.fillStyle = "#5d4326";
  g.fillRect(x, y, TILE, TILE);
  g.strokeStyle = "rgba(25,14,4,0.6)";
  for (let i = 6; i < TILE; i += 8) {
    g.beginPath();
    g.moveTo(x + i, y); g.lineTo(x + i, y + TILE);
    g.stroke();
  }
  // deux panneaux moulures avec arete claire
  g.strokeStyle = "rgba(20,10,2,0.55)";
  g.strokeRect(x + 6.5, y + 4.5, TILE - 13, 8);
  g.strokeRect(x + 6.5, y + 19.5, TILE - 13, 8);
  g.fillStyle = "rgba(255,220,170,0.12)";
  g.fillRect(x + 7, y + 5, TILE - 14, 1);
  g.fillRect(x + 7, y + 20, TILE - 14, 1);
  g.fillStyle = "#3a2a14";
  g.fillRect(x, y, 3, TILE);
  g.fillRect(x + TILE - 3, y, 3, TILE);
  g.fillStyle = "#caa04a"; // poignee laiton
  g.beginPath();
  g.arc(x + TILE - 7, y + 16, 1.6, 0, Math.PI * 2);
  g.fill();
  if (wreath) {
    g.strokeStyle = "#2e6a34";
    g.lineWidth = 5;
    g.beginPath();
    g.arc(x + 16, y + 14, 7, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = "#c22a2a";
    g.fillRect(x + 12, y + 20, 8, 4);
    g.fillStyle = "#fad250";
    g.fillRect(x + 14, y + 12, 4, 4);
    g.lineWidth = 1;
  }
}

function stairTile(g, x, y, up) {
  g.fillStyle = "#4e3a24";
  g.fillRect(x, y, TILE, TILE);
  for (let i = 0; i < 4; i++) {
    g.fillStyle = shade("#8a6a44", 1 + i * 0.09);
    g.fillRect(x + 2, y + 4 + i * 7, TILE - 4, 6);
  }
  g.fillStyle = "#e8d5a0";
  g.beginPath();
  if (up) {
    g.moveTo(x + 16, y + 7); g.lineTo(x + 10, y + 15); g.lineTo(x + 22, y + 15);
  } else {
    g.moveTo(x + 16, y + 25); g.lineTo(x + 10, y + 17); g.lineTo(x + 22, y + 17);
  }
  g.closePath();
  g.fill();
}

// ------------------------------------------------------------- rendu : mobilier de Noël

function drawRug(g, tx, ty, tw, th, color, border) {
  const x = tx * TILE + 6, y = ty * TILE + 6, w = tw * TILE - 12, h = th * TILE - 12;
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
  g.strokeStyle = border;
  g.lineWidth = 2;
  g.strokeRect(x + 4, y + 4, w - 8, h - 8);
  g.lineWidth = 1;
  g.strokeStyle = "rgba(255,255,255,0.15)";
  g.strokeRect(x + 9, y + 9, w - 18, h - 18);
  g.lineWidth = 2;
}

function drawWindow(g, tx, ty, lit) {
  const x = tx * TILE + 5, y = ty * TILE + 6, w = TILE - 10, h = TILE - 12;
  g.fillStyle = "#3a3230";
  g.fillRect(x - 2, y - 2, w + 4, h + 4);
  if (lit) {
    const grad = g.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, "#f7d98a");
    grad.addColorStop(1, "#c89a4a");
    g.fillStyle = grad;
  } else {
    g.fillStyle = "#1c2438";
  }
  g.fillRect(x, y, w, h);
  g.strokeStyle = "#3a3230";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h);
  g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2);
  g.stroke();
  g.lineWidth = 1;
  if (!lit) {
    g.strokeStyle = "rgba(200,220,245,0.4)";
    g.beginPath();
    g.moveTo(x + 2, y + h - 2); g.lineTo(x + w - 6, y + 2);
    g.stroke();
  } else {
    g.fillStyle = "rgba(255,230,160,0.25)";
    g.fillRect(x, y, w, 4);
  }
  // appui de fenêtre + halo chaud
  g.fillStyle = "#4a4048";
  g.fillRect(x - 4, y + h + 2, w + 8, 3);
  if (lit) {
    g.fillStyle = "rgba(255,220,150,0.08)";
    g.fillRect(x - 8, y - 6, w + 16, h + 14);
  }
}

function drawFireplace(g) {
  // cheminée du RDC : fond ouest de la salle à manger, contre le mur x8
  const x = 9 * TILE, y = 10 * TILE + 6, w = 30, h = 2 * TILE + 4;
  // pierres taillées, joints de briques décalés
  g.fillStyle = "#6e6a76";
  g.fillRect(x, y, w, h);
  g.strokeStyle = "rgba(30,28,38,0.55)";
  for (let by = y + 8; by < y + h - 6; by += 8) {
    g.beginPath(); g.moveTo(x + 2, by + 0.5); g.lineTo(x + w - 2, by + 0.5); g.stroke();
    const off = ((by / 8) % 2) * 12;
    for (let bx = x + 8 + off; bx < x + w - 6; bx += 24) {
      g.beginPath(); g.moveTo(bx + 0.5, by); g.lineTo(bx + 0.5, by + 8); g.stroke();
    }
  }
  g.strokeStyle = "rgba(30,28,38,0.7)";
  g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  g.fillStyle = "#8a6d3b";                 // manteau (côté salle)
  g.fillRect(x + w, y - 4, 6, h + 8);
  g.fillStyle = "#14100c";                 // âtre
  g.fillRect(x + 8, y + 12, w - 14, h - 24);
  g.fillStyle = "#8a3018"; // braises
  g.fillRect(x + 11, y + h - 18, 13, 5);
  // chaussette de Noël accrochée
  g.fillStyle = "#c22a2a";
  g.fillRect(x + w + 1, y + 8, 12, 8);
  g.fillRect(x + w + 1, y + 16, 6, 5);
  g.fillStyle = "#f0ede6";
  g.fillRect(x + w, y + 6, 14, 4);
}

function drawSapin(g, cx, baseY, h) {
  g.fillStyle = "rgba(0,0,0,0.35)";
  g.beginPath();
  g.ellipse(cx + 3, baseY + 4, h * 0.32, 6, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#5d4326";
  g.fillRect(cx - 4, baseY - 10, 8, 12);
  const tiers = [
    { w: h * 0.62, y: baseY - 10 },
    { w: h * 0.5, y: baseY - 10 - h * 0.3 },
    { w: h * 0.36, y: baseY - 10 - h * 0.58 },
  ];
  for (const t of tiers) {
    g.fillStyle = "#1e5a30";
    g.beginPath();
    g.moveTo(cx - t.w / 2, t.y);
    g.lineTo(cx + t.w / 2, t.y);
    g.lineTo(cx, t.y - h * 0.36);
    g.closePath();
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.12)";
    g.beginPath();
    g.moveTo(cx - t.w / 2, t.y);
    g.lineTo(cx, t.y - h * 0.36);
    g.lineTo(cx, t.y);
    g.closePath();
    g.fill();
  }
  const topY = baseY - 10 - h * 0.9;
  g.fillStyle = "#fad250";
  g.beginPath();
  g.moveTo(cx, topY - 8);
  g.lineTo(cx + 3, topY - 2);
  g.lineTo(cx + 8, topY);
  g.lineTo(cx + 2, topY + 3);
  g.lineTo(cx + 4, topY + 9);
  g.lineTo(cx, topY + 5);
  g.lineTo(cx - 4, topY + 9);
  g.lineTo(cx - 2, topY + 3);
  g.lineTo(cx - 8, topY);
  g.lineTo(cx - 3, topY - 2);
  g.closePath();
  g.fill();
  const balls = [["#e65a5a", -10, -16], ["#6ea0fa", 9, -22], ["#fad250", -5, -30], ["#be78e6", 6, -38], ["#e65a5a", -2, -46]];
  for (const [c, dx, dy] of balls) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(cx + dx * (h / 90), baseY - 12 + dy * (h / 90), 2.6, 0, Math.PI * 2);
    g.fill();
  }
}

function drawGift(g, x, y, w, h, color, ribbon) {
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.fillRect(x + 2, y + 3, w, h);
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
  g.fillStyle = ribbon;
  g.fillRect(x + w / 2 - 1.5, y, 3, h);
  g.fillRect(x, y + h / 2 - 1.5, w, 3);
  g.beginPath();
  g.arc(x + w / 2 - 3, y - 1, 3, 0, Math.PI * 2);
  g.arc(x + w / 2 + 3, y - 1, 3, 0, Math.PI * 2);
  g.fill();
}

function drawSnowman(g, cx, cy) {
  g.fillStyle = "rgba(0,0,0,0.25)";
  g.beginPath();
  g.ellipse(cx + 3, cy + 14, 16, 5, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#eef2f8";
  g.beginPath();
  g.arc(cx, cy + 5, 11, 0, Math.PI * 2);
  g.arc(cx, cy - 8, 8, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#2a2a30";
  g.beginPath();
  g.arc(cx - 2.5, cy - 10, 1.2, 0, Math.PI * 2);
  g.arc(cx + 2.5, cy - 10, 1.2, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#e08a2a";
  g.beginPath();
  g.moveTo(cx, cy - 8); g.lineTo(cx + 7, cy - 6); g.lineTo(cx, cy - 5);
  g.closePath();
  g.fill();
  g.fillStyle = "#8a3030";
  g.fillRect(cx - 7, cy - 2, 14, 2.5);
  g.fillStyle = "#2a2a30";
  g.fillRect(cx - 9, cy - 17, 18, 2.5);
  g.fillRect(cx - 6, cy - 24, 12, 8);
}

function drawPond(g, cx, cy) {
  g.fillStyle = "rgba(0,0,0,0.2)";
  g.beginPath();
  g.ellipse(cx + 3, cy + 4, 52, 30, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#bcd2e2";
  g.beginPath();
  g.ellipse(cx, cy, 50, 28, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#9dbdd4";
  g.beginPath();
  g.ellipse(cx - 6, cy - 2, 40, 21, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "rgba(70,100,130,0.7)";
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(cx - 30, cy + 6); g.lineTo(cx - 12, cy - 4); g.lineTo(cx + 2, cy + 6); g.lineTo(cx + 20, cy - 8);
  g.stroke();
  g.beginPath();
  g.moveTo(cx - 12, cy - 4); g.lineTo(cx - 16, cy - 14);
  g.stroke();
  // trou brisé dans la glace
  g.fillStyle = "#3a6a8a";
  g.beginPath();
  g.ellipse(cx + 22, cy + 8, 10, 6, 0.4, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#e8f2fa";
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(cx + 22, cy + 8, 10, 6, 0.4, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 1;
}

function drawLampPost(g, tx, ty) {
  const cx = tx * TILE + 16, cy = ty * TILE + 20;
  g.fillStyle = "rgba(0,0,0,0.35)";
  g.fillRect(cx - 2, cy, 5, 22);
  g.fillStyle = "#2a2a30";
  g.fillRect(cx - 2, cy - 26, 4, 48);
  g.fillStyle = "#1c1c22";
  g.fillRect(cx - 6, cy - 34, 12, 12);
  g.fillStyle = "#f0c860";
  g.fillRect(cx - 4, cy - 32, 8, 8);
  g.fillStyle = "#2a2a30";
  g.fillRect(cx - 7, cy - 36, 14, 3);
  g.fillStyle = "rgba(240,200,96,0.25)";
  g.beginPath();
  g.arc(cx, cy - 28, 14, 0, Math.PI * 2);
  g.fill();
}

function drawTableFete(g, cx, cy) {
  // table ovale noble : bois sombre, liseres dores, chemin de table
  // bordeaux, chandelier a trois bougies, six chaises (3 au nord, 3 au sud)
  g.fillStyle = "rgba(0,0,0,0.32)";
  g.beginPath(); g.ellipse(cx + 5, cy + 10, 76, 38, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#2e2013";                          // pied central
  g.fillRect(cx - 7, cy - 6, 14, 30);
  g.fillStyle = "#241a10";
  g.beginPath(); g.ellipse(cx, cy + 26, 26, 8, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#4a3018";                          // plateau ovale
  g.beginPath(); g.ellipse(cx, cy, 75, 37, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#5d3d20";
  g.beginPath(); g.ellipse(cx, cy - 2, 71, 33, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#caa04a";                        // liseres dores
  g.lineWidth = 2;
  g.beginPath(); g.ellipse(cx, cy - 1, 74, 35.5, 0, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#6a1f24";                          // chemin de table
  g.fillRect(cx - 22, cy - 34, 44, 66);
  g.fillStyle = "rgba(0,0,0,0.18)";
  g.fillRect(cx + 14, cy - 34, 6, 66);
  g.fillStyle = "#caa04a";                          // chandelier dore
  g.fillRect(cx - 2, cy - 16, 4, 12);
  g.beginPath(); g.ellipse(cx, cy - 4, 10, 3, 0, 0, Math.PI * 2); g.fill();
  for (const [bx, by] of [[-8, -18], [0, -22], [8, -18]]) {
    g.fillStyle = "#e8e2d2"; g.fillRect(cx + bx - 1.5, cy + by, 3, 9);
    g.fillStyle = "#f0a046"; g.fillRect(cx + bx - 1, cy + by - 4, 2, 4);
  }
  for (const dx of [-46, 0, 46]) {                  // assiettes de porcelaine
    g.fillStyle = "#f0ede6";
    g.beginPath(); g.ellipse(cx + dx, cy + 16, 9, 4.5, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#caa04a"; g.lineWidth = 1;
    g.beginPath(); g.ellipse(cx + dx, cy + 16, 9, 4.5, 0, 0, Math.PI * 2); g.stroke();
  }
  g.fillStyle = "#3a2a16";                          // chaises bois sombre
  for (const dx of [-44, 0, 44]) {
    g.fillRect(cx + dx - 8, cy - 52, 16, 16);
    g.fillStyle = "#54401f"; g.fillRect(cx + dx - 6, cy - 50, 12, 6);
    g.fillStyle = "#3a2a16";
    g.fillRect(cx + dx - 8, cy + 34, 16, 16);
    g.fillStyle = "#54401f"; g.fillRect(cx + dx - 6, cy + 36, 12, 6);
    g.fillStyle = "#3a2a16";
  }
}

function drawStove(g, x, y) {
  const w = 54, h = 46;
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.fillRect(x + 4, y + 6, w, h);
  g.fillStyle = "#45454e";
  g.fillRect(x, y, w, h);
  g.fillStyle = "#2e2e36";
  g.fillRect(x + 6, y + 8, w - 12, h - 16);
  g.fillStyle = "#1a1a20";
  g.beginPath();
  g.arc(x + 18, y + 16, 9, 0, Math.PI * 2);
  g.arc(x + 38, y + 16, 9, 0, Math.PI * 2);
  g.fill();
  // marmite
  g.fillStyle = "#3a3a44";
  g.fillRect(x + 10, y - 12, 24, 14);
  g.fillStyle = "#55555e";
  g.fillRect(x + 8, y - 14, 28, 4);
  g.fillStyle = "#c8c8d0";
  g.fillRect(x + 30, y - 8, 10, 3);
}

function drawCounter(g, x, y, w, h) {
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.fillRect(x + 4, y + 6, w, h);
  g.fillStyle = "#6b4a2f";
  g.fillRect(x, y, w, h);
  g.fillStyle = "#8a8378";
  g.fillRect(x, y, w, 8);
}

function drawBathtub(g, x, y) {
  const w = 74, h = 40;
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.fillRect(x + 4, y + 6, w, h);
  g.fillStyle = "#e8ecf0";
  g.fillRect(x, y, w, h);
  g.fillStyle = "#9dbdd4";
  g.fillRect(x + 6, y + 6, w - 12, h - 14);
  g.fillStyle = "rgba(255,255,255,0.5)";
  g.fillRect(x + 10, y + 8, w - 20, 4);
  g.fillStyle = "#c8c8d0";
  g.fillRect(x + w - 14, y - 6, 4, 8);
}

function drawBed(g, x, y, w, h, blanket) {
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.fillRect(x + 5, y + 7, w, h);
  // pieds en bois
  g.fillStyle = "#3e2c18";
  g.fillRect(x + 2, y + h - 6, 5, 8);
  g.fillRect(x + w - 7, y + h - 6, 5, 8);
  // cadre + tete de lit
  g.fillStyle = "#4e3a24";
  g.fillRect(x, y, w, h);
  g.fillStyle = "#5d4326";
  g.fillRect(x, y - 6, w, 10);
  g.fillStyle = "rgba(255,220,170,0.12)";
  g.fillRect(x, y - 6, w, 2);
  // matelas avec modelé
  const gr = g.createLinearGradient(x, y, x, y + h);
  gr.addColorStop(0, "#e8e2d8");
  gr.addColorStop(1, "#cdc6ba");
  g.fillStyle = gr;
  g.fillRect(x + 3, y + 3, w - 6, h - 6);
  // couverture avec revers et pli
  g.fillStyle = blanket;
  g.fillRect(x + 3, y + h * 0.42, w - 6, h * 0.53);
  g.fillStyle = shade(blanket, 1.3);
  g.fillRect(x + 3, y + h * 0.42, w - 6, 5);
  g.fillStyle = shade(blanket, 0.8);
  g.fillRect(x + 3, y + h * 0.75, w - 6, 2);
  // oreiller
  const pw = Math.min(26, w * 0.32);
  g.fillStyle = "#f2ede4";
  g.fillRect(x + 7, y + 6, pw, 12);
  g.fillStyle = "rgba(0,0,0,0.08)";
  g.fillRect(x + 7, y + 16, pw, 2);
}

function drawNightstand(g, x, y) {
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.fillRect(x + 3, y + 5, 24, 24);
  g.fillStyle = "#6e5230";
  g.fillRect(x, y, 24, 24);
  g.fillStyle = "#5d4326";
  g.fillRect(x, y + 11, 24, 2);
  g.fillStyle = "#caa04a";
  g.fillRect(x + 10, y + 5, 4, 2);
}

function drawShelf(g, x, y, w, h, seed) {
  const rng = mulberry32(seed);
  g.fillStyle = "#3e2c18";
  g.fillRect(x, y, w, h);
  const spineColors = ["#8a3030", "#3a5a8a", "#3a6a3a", "#8a6d3b", "#6a3a6a", "#a06a2a"];
  if (w >= h) {
    for (let row = 0; row < 2; row++) {
      let bx = x + 3;
      while (bx < x + w - 8) {
        const bw = 4 + rng() * 4;
        g.fillStyle = spineColors[Math.floor(rng() * spineColors.length)];
        g.fillRect(bx, y + 4 + row * (h / 2), bw, h / 2 - 8);
        bx += bw + 1.5;
      }
      g.fillStyle = "rgba(0,0,0,0.35)";
      g.fillRect(x, y + h / 2 - 1, w, 2);
    }
  } else {
    for (let col = 0; col < 2; col++) {
      let by = y + 3;
      while (by < y + h - 8) {
        const bh = 4 + rng() * 4;
        g.fillStyle = spineColors[Math.floor(rng() * spineColors.length)];
        g.fillRect(x + 4 + col * (w / 2), by, w / 2 - 8, bh);
        by += bh + 1.5;
      }
      g.fillStyle = "rgba(0,0,0,0.35)";
      g.fillRect(x + w / 2 - 1, y, 2, h);
    }
  }
  g.strokeStyle = "#2a1c0e";
  g.lineWidth = 2;
  g.strokeRect(x, y, w, h);
}

function drawDesk(g, x, y, w, h) {
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.fillRect(x + 4, y + 6, w, h);
  g.fillStyle = "#5d4326";
  g.fillRect(x, y, w, h);
  g.fillStyle = "#6e5230";
  g.fillRect(x + 3, y + 3, w - 6, h - 6);
  g.fillStyle = "#e8e2d2";
  g.fillRect(x + 10, y + 9, w - 26, h - 16);
  g.strokeStyle = "rgba(60,50,30,0.6)";
  g.beginPath();
  g.moveTo(x + w / 2, y + 9); g.lineTo(x + w / 2, y + h - 7);
  g.stroke();
}

function drawArmchair(g, x, y) {
  const w = 30, h = 30;
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.fillRect(x + 4, y + 6, w, h);
  g.fillStyle = "#6e2a30";
  g.fillRect(x, y, w, h);
  g.fillStyle = "#8f3a3e";
  g.fillRect(x + 4, y + 6, w - 8, h - 10);
  g.fillStyle = "#5e1e22";
  g.fillRect(x, y, w, 5);
}

function drawCouch(g, x, y) {
  const w = 26, h = 80;
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.fillRect(x + 4, y + 6, w, h);
  // caisse + modelé du tissu
  g.fillStyle = "#6a2428";
  g.fillRect(x, y, w, h);
  const cg = g.createLinearGradient(x, y, x + w, y);
  cg.addColorStop(0, "rgba(255,255,255,0.10)");
  cg.addColorStop(0.5, "rgba(255,255,255,0.02)");
  cg.addColorStop(1, "rgba(0,0,0,0.22)");
  g.fillStyle = cg;
  g.fillRect(x, y, w, h);
  // coussins d'assise
  g.fillStyle = "#8f3a3e";
  g.fillRect(x + 5, y + 8, w - 10, 30);
  g.fillRect(x + 5, y + 44, w - 10, 30);
  g.fillStyle = "rgba(0,0,0,0.25)";
  g.fillRect(x + 5, y + 39, w - 10, 3);
  // accoudoirs
  g.fillStyle = "#5e1e22";
  g.fillRect(x, y, 5, h);
  g.fillRect(x + w - 5, y, 5, h);
  // plaid
  g.fillStyle = "#2e5a34";
  g.fillRect(x + 6, y + 18, w - 12, 8);
}

function drawBoxes(g, tx, ty, seed) {
  const rng = mulberry32(seed);
  const x = tx * TILE + 3, y = ty * TILE + 6;
  const ws = [[24, 18], [18, 14], [14, 12]];
  let dy = 0;
  for (const [w, h] of ws) {
    const ox = x + rng() * 4;
    g.fillStyle = shade("#a08050", 0.9 + rng() * 0.2);
    g.fillRect(ox, y + dy, w, h);
    g.strokeStyle = "rgba(80,60,30,0.7)";
    g.strokeRect(ox + 0.5, y + dy + 0.5, w - 1, h - 1);
    g.strokeStyle = "rgba(180,160,120,0.6)";
    g.beginPath();
    g.moveTo(ox, y + dy + h / 2);
    g.lineTo(ox + w, y + dy + h / 2);
    g.stroke();
    dy += h + 2;
  }
}

function drawToys(g, tx, ty, seed) {
  const rng = mulberry32(seed);
  const bx = tx * TILE + 6, by = ty * TILE + 8;
  const cols = ["#e65a5a", "#6ea0fa", "#fad250", "#78dc78", "#be78e6"];
  for (let i = 0; i < 5; i++) {
    g.fillStyle = cols[i % cols.length];
    const x = bx + (i % 3) * 9, y = by + Math.floor(i / 3) * 10;
    if (rng() > 0.5) {
      g.beginPath();
      g.arc(x + 4, y + 4, 4, 0, Math.PI * 2);
      g.fill();
    } else {
      g.fillRect(x, y, 8, 8);
    }
  }
}

function drawAquariumEmpty(g, cx, cy) {
  // support + vitre vide (l'aquarium offert à Léon, encore vide)
  g.fillStyle = "#5d4326";
  g.fillRect(cx - 24, cy + 8, 48, 8);
  g.fillStyle = "rgba(190,225,240,0.35)";
  g.fillRect(cx - 22, cy - 16, 44, 24);
  g.strokeStyle = "#8ab0c0";
  g.lineWidth = 2;
  g.strokeRect(cx - 22, cy - 16, 44, 24);
  g.beginPath();
  g.moveTo(cx, cy - 16); g.lineTo(cx, cy + 8);
  g.stroke();
  g.lineWidth = 1;
}

function drawAquariumBig(g, cx, cy) {
  // le vieil aquarium du grenier (les poissons sont dessinés par-dessus, animés)
  g.fillStyle = "#5d4326";
  g.fillRect(cx - 30, cy + 16, 60, 8);
  g.fillStyle = "rgba(150,200,220,0.9)";
  g.fillRect(cx - 28, cy - 20, 56, 36);
  g.fillStyle = "rgba(190,225,240,0.45)";
  g.fillRect(cx - 28, cy - 20, 56, 10);
  // gravier + algues
  g.fillStyle = "#a08a5a";
  g.fillRect(cx - 28, cy + 8, 56, 8);
  g.fillStyle = "#2e6a34";
  g.fillRect(cx - 20, cy - 6, 4, 14);
  g.fillRect(cx + 14, cy - 10, 4, 18);
  g.strokeStyle = "#bcd8e8";
  g.lineWidth = 2;
  g.strokeRect(cx - 28, cy - 20, 56, 36);
  g.lineWidth = 1;
}

function drawHiddenTable(g, cx, cy) {
  // la grande table du grenier : le vieil aquarium est caché dessous !
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.beginPath(); g.ellipse(cx, cy + 32, 42, 6, 0, 0, Math.PI * 2); g.fill();
  // pieds
  g.fillStyle = "#5d4326";
  g.fillRect(cx - 32, cy + 2, 7, 30);
  g.fillRect(cx + 25, cy + 2, 7, 30);
  // plateau + nappe rougeâtre à motifs dorés
  g.fillStyle = "#7a2a2a";
  g.fillRect(cx - 42, cy - 12, 84, 12);
  g.fillStyle = "#8f3535";
  g.fillRect(cx - 42, cy - 12, 84, 4);
  g.fillStyle = "#fad250";
  for (const dx of [-28, -8, 14, 30]) g.fillRect(cx + dx, cy - 9, 5, 3);
  // dessous du plateau
  g.fillStyle = "#4a3420";
  g.fillRect(cx - 40, cy, 80, 4);
  // nappe courte sur les côtés
  g.fillStyle = "#7a2a2a";
  g.fillRect(cx - 42, cy + 4, 8, 12);
  g.fillRect(cx + 34, cy + 4, 8, 12);
}

function drawSpotMarkers(g, t) {
  // petit point d'interrogation dore pulsant au-dessus de chaque endroit
  // pas encore fouille (sur l'etage courant)
  for (const spot of SEARCH_SPOTS) {
    if (spot.floor !== game.floor || game.searched.has(spot.key)) continue;
    const bob = Math.sin(t / 280 + spot.pos[0] * 1.7) * 3;
    const cx = spot.pos[0] * TILE + 16, cy = spot.pos[1] * TILE - 10 + bob;
    g.globalAlpha = 0.72 + 0.28 * Math.sin(t / 240);
    g.fillStyle = "#fad250";
    g.beginPath(); g.arc(cx, cy, 8, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#181420";
    g.font = "bold 11px Georgia, serif";
    g.textAlign = "center";
    g.fillText("?", cx, cy + 4);
    g.textAlign = "left";
    g.globalAlpha = 1;
  }
}

function drawPainting(g, tx, ty, seed) {
  const rng = mulberry32(seed);
  const x = tx * TILE + 5, y = ty * TILE + 8, w = 22, h = 16;
  g.fillStyle = "#caa04a";
  g.fillRect(x - 2, y - 2, w + 4, h + 4);
  g.fillStyle = "#2a2418";
  g.fillRect(x, y, w, h);
  g.fillStyle = rng() > 0.5 ? "#3a5a6a" : "#5a3a2a";
  g.fillRect(x + 2, y + 2, w - 4, h - 6);
  g.fillStyle = "rgba(255,255,255,0.12)";
  g.fillRect(x + 2, y + 2, w - 4, 3);
}

function drawWreath(g, tx, ty) {
  const cx = tx * TILE + 16, cy = ty * TILE + 14;
  g.strokeStyle = "#2e6a34";
  g.lineWidth = 6;
  g.beginPath();
  g.arc(cx, cy, 9, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = "#c22a2a";
  g.fillRect(cx - 5, cy + 6, 10, 5);
  g.fillStyle = "#fad250";
  g.fillRect(cx - 2, cy + 7, 4, 3);
  for (const [dx, dy] of [[-6, -4], [5, -5], [0, -9], [-7, 3], [7, 3]]) {
    g.fillStyle = "#e65a5a";
    g.beginPath();
    g.arc(cx + dx, cy + dy, 1.6, 0, Math.PI * 2);
    g.fill();
  }
  g.lineWidth = 1;
}

function drawRoofBeams(g) {
  g.strokeStyle = "rgba(40,30,20,0.8)";
  g.lineWidth = 5;
  for (const ty of [6.6, 16.4]) {
    g.beginPath();
    g.moveTo(9 * TILE, ty * TILE);
    g.lineTo(19 * TILE, ty * TILE);
    g.stroke();
  }
  g.lineWidth = 3;
  for (const tx of [9.5, 13.5, 17.5]) {
    g.beginPath();
    g.moveTo(tx * TILE, 6.7 * TILE);
    g.lineTo(tx * TILE + 20, 16.3 * TILE);
    g.stroke();
  }
  g.lineWidth = 1;
}

// ------------------------------------------------------------- fond pré-rendu (3 étages)

const mkLayer = () => {
  const c = document.createElement("canvas");
  c.width = WIDTH * DPR;             // fonds pre-rendus en haute resolution
  c.height = MAP_H * TILE * DPR;     // taille de la CARTE (jamais de la vue)
  return c;
};
const bgCanvases = [0, 1, 2].map(mkLayer); // couche SOL + mobilier
const bgWalls = [0, 1, 2].map(mkLayer);    // couche MURS (compositee translucide)
const bgFaces = [0, 1, 2].map(mkLayer);    // couche FACES : murs HAUTS (par-dessus les personnages)

// Ouverture beante (etage des chambres) : chambranle bois clair, seuil et
// battant ouvert - le passage est evident, meme en petit sur l'ecran.
function openDoorTile(g, x, y) {
  // Ouverture intérieure cohérente avec les murs fins clairs : bois chaud
  // clair, seuil discret. Les montants orientés sont ajoutés en post-traitement.
  g.fillStyle = "#c9a876";
  g.fillRect(x, y, TILE, TILE);
  g.fillStyle = "rgba(255,250,240,0.22)";
  g.fillRect(x + 3, y + 3, TILE - 6, TILE - 6);
  g.fillStyle = "rgba(120,85,45,0.28)";
  g.fillRect(x, y, TILE, 3);
  g.fillStyle = "#a8834e";
  g.fillRect(x + 2, y + TILE - 6, TILE - 4, 4);
  g.fillStyle = "rgba(255,255,255,0.25)";
  g.fillRect(x + 2, y + TILE - 6, TILE - 4, 1);
}

// murs : haies, faces sud avec extrusion 3D, dalles vues de plongee.
// Dessines sur la COUCHE MURS (bgWalls), compositee translucide a l'affichage :
// on devine ce qui se trouve derriere les murs.
function wallTileFor(g, f, tx, ty, rng) {
  const x = tx * TILE, y = ty * TILE;
  if (f === 0 && ty === 0) { rueTile(g, x, y, rng); return; }  // côté rue
  if (isBorderHedge(f, tx, ty)) { hedgeTile(g, x, y, rng); return; }
  const facadeN = ty === 5, facadeS = ty === 18;
  const interior = !facadeN && !facadeS && ty >= 6 && ty <= 17 && tx >= 9 && tx <= 18;
  if (interior) {
    // mur intérieur FIN (16 px) : dalle centrée ; les bandes de sol des
    // pièces voisines sont ajoutées en fin de buildBackground
    g.save();
    g.beginPath(); g.rect(x + 8, y, 16, TILE); g.clip();
    roofTile(g, x, y, tx, ty, rng);
    g.fillStyle = "rgba(240,232,216,0.5)"; g.fillRect(x + 8, y, 16, TILE);
    g.restore();
    g.fillStyle = "rgba(255,255,255,0.22)"; g.fillRect(x + 8, y, 2, TILE);
    g.fillStyle = "rgba(60,50,40,0.30)"; g.fillRect(x + 22, y, 2, TILE);
    return;
  }
  roofTile(g, x, y, tx, ty, rng);
  if (facadeN) {   // facade nord cote rue : briques rouges
    g.fillStyle = "rgba(150,62,42,0.55)"; g.fillRect(x, y, TILE, TILE);
    g.strokeStyle = "rgba(240,228,214,0.4)";
    g.beginPath();
    for (let yy = y + 8; yy < y + TILE; yy += 8) { g.moveTo(x, yy + 0.5); g.lineTo(x + TILE, yy + 0.5); }
    g.stroke();
  } else if (facadeS) {  // facade sud : enduit blanc
    g.fillStyle = "rgba(242,237,226,0.72)"; g.fillRect(x, y, TILE, TILE);
    g.fillStyle = "rgba(120,110,95,0.25)"; g.fillRect(x, y + TILE - 3, TILE, 3);
  }
  if (tx + 1 < MAP_W && !isWallTileF(f, tx + 1, ty)) {
    g.fillStyle = "rgba(255,235,190,0.13)"; g.fillRect(x + TILE - 3, y, 3, TILE);
  }
  if (tx - 1 >= 0 && !isWallTileF(f, tx - 1, ty)) {
    g.fillStyle = "rgba(0,0,0,0.30)"; g.fillRect(x, y, 3, TILE);
  }
}

function wallFaceTile(g, f, tx, ty, rng) {
  const x = tx * TILE, y = ty * TILE;
  const H = 52, top = y + TILE - H;
  // facades pleine largeur (nord briques rouges, sud enduit blanc) ;
  // murs interieurs : peinture blanche/beige, DEUX FOIS PLUS FINS (16 px)
  const facadeN = ty === 5, facadeS = ty === 18;
  const w = (facadeN || facadeS) ? TILE : 16;
  const x0 = (facadeN || facadeS) ? x : x + 8;
  let cTop, cMid, cBot;
  if (facadeN) { cTop = "#a34a34"; cMid = "#93412e"; cBot = "#83382a"; }
  else if (facadeS) { cTop = "#f4efe4"; cMid = "#ece6d8"; cBot = "#dcd4c4"; }
  else { cTop = "#f0eadd"; cMid = "#e7e0d1"; cBot = "#d7cebd"; }
  const wg = g.createLinearGradient(0, top, 0, y + TILE);
  wg.addColorStop(0, cTop); wg.addColorStop(0.5, cMid); wg.addColorStop(1, cBot);
  g.fillStyle = wg;
  g.fillRect(x0, top, w, H);
  if (facadeN) {
    // briques rouges : joints clairs horizontaux + alternance verticale
    g.strokeStyle = "rgba(240,228,214,0.55)";
    g.beginPath();
    for (let yy = top + 8; yy < y + TILE; yy += 8) { g.moveTo(x0, yy + 0.5); g.lineTo(x0 + w, yy + 0.5); }
    for (let r = 0, yy = top; yy < y + TILE; yy += 8, r++)
      for (let xx = x0 + ((r % 2) ? 8 : 16); xx < x0 + w; xx += 16) { g.moveTo(xx + 0.5, yy); g.lineTo(xx + 0.5, Math.min(yy + 8, y + TILE)); }
    g.stroke();
    g.fillStyle = "rgba(255,235,220,0.16)"; g.fillRect(x0, top, 2, H);
    g.fillStyle = "rgba(70,22,12,0.30)"; g.fillRect(x0 + w - 2, top, 2, H);
  } else {
    // enduit / peinture : modelé doux + plinthe beige foncee
    g.fillStyle = "rgba(255,255,255,0.4)"; g.fillRect(x0, top, 2, H);
    g.fillStyle = "rgba(110,98,80,0.20)"; g.fillRect(x0 + w - 2, top, 2, H);
    g.fillStyle = "#c6bba4"; g.fillRect(x0, y + TILE - 4, w, 4);
    g.fillStyle = "rgba(255,255,255,0.3)"; g.fillRect(x0, y + TILE - 4, w, 1);
  }
  g.fillStyle = shade("#565064", 0.94 + rng() * 0.12);  // dalle au sommet
  g.fillRect(x0, top - 12, w, 12);
  g.fillStyle = "rgba(255,240,200,0.25)"; g.fillRect(x0, top - 12, w, 2);
  g.fillStyle = "rgba(0,0,0,0.32)"; g.fillRect(x0, top - 2, w, 2);
  const sh = g.createLinearGradient(0, top - 30, 0, top - 12);
  sh.addColorStop(0, "rgba(8,6,16,0)");
  sh.addColorStop(1, "rgba(8,6,16,0.45)");
  g.fillStyle = sh;
  g.fillRect(x0, top - 30, w, 18);
}


// piano droit noir poli contre le mur qui separe salle a manger et
// cuisine : clavier tourne vers l'ouest, Pauline joue face au mur
function drawPiano(g, x, y) {
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.fillRect(x + 5, y + 6, 22, 64);
  g.fillStyle = "#141110";                    // laque noire polie
  g.fillRect(x, y, 22, 64);
  g.fillStyle = "#221d1a";
  g.fillRect(x + 2, y + 2, 18, 60);
  g.strokeStyle = "#caa04a";                  // liseres dores
  g.lineWidth = 1.5;
  g.strokeRect(x + 1.5, y + 1.5, 19, 61);
  g.beginPath(); g.moveTo(x + 1.5, y + 22); g.lineTo(x + 20.5, y + 22); g.stroke();
  g.fillStyle = "#f0ece0";                    // clavier vertical (cote ouest)
  g.fillRect(x + 1, y + 24, 7, 36);
  g.fillStyle = "#1a1a1a";
  for (let k = 0; k < 8; k++) g.fillRect(x + 1, y + 27 + k * 4.5, 7, 1.6);
  g.fillStyle = "#caa04a";                    // pieds
  g.fillRect(x + 2, y + 64, 4, 5);
  g.fillRect(x + 16, y + 64, 4, 5);
  g.fillStyle = "#e8e2d2";                    // partition
  g.fillRect(x + 9, y - 6, 12, 9);
  g.strokeStyle = "#8a6a2a"; g.lineWidth = 1;
  g.strokeRect(x + 9.5, y - 5.5, 11, 8);
}

// jeu d'echecs de Jean (il joue seul contre lui-meme)
function drawChess(g, x, y) {
  g.fillStyle = "#7a5230";
  g.fillRect(x, y, 26, 18);
  g.fillStyle = "#5d3a20";
  g.fillRect(x, y, 26, 3);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      g.fillStyle = (i + j) % 2 ? "#e8dcc0" : "#6a4a2a";
      g.fillRect(x + 3 + i * 5, y + 4 + j * 3, 5, 3);
    }
  g.fillStyle = "#f0ead8";
  for (const [qx, qy] of [[5, 6], [10, 6], [15, 7], [8, 10]]) {
    g.beginPath(); g.arc(x + qx, y + qy, 1.6, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = "#2a2a30";
  for (const [qx, qy] of [[20, 6], [13, 9], [17, 11]]) {
    g.beginPath(); g.arc(x + qx, y + qy, 1.6, 0, Math.PI * 2); g.fill();
  }
}

// Agathe chante : bulle "lalalala" + notes de musique qui defilent
function drawNote(g, x, y, r) {
  g.beginPath(); g.ellipse(x, y, r, r * 0.72, -0.4, 0, Math.PI * 2); g.fill();
  g.fillRect(x + r - 1, y - r * 3, 1.4, r * 3);
  g.beginPath();
  g.moveTo(x + r, y - r * 3);
  g.quadraticCurveTo(x + r + 4, y - r * 2.4, x + r + 1, y - r * 1.6);
  g.quadraticCurveTo(x + r + 2, y - r * 2.2, x + r, y - r * 1.2);
  g.closePath(); g.fill();
}
function drawSingNotes(g, cx, cy, t) {
  const sec = t / 1000;
  const txt = Math.floor(sec * 2) % 2 ? "lalala~" : "lalalala";
  g.font = "8px ui-monospace, monospace";
  const w = g.measureText(txt).width + 8;
  const bx = cx + 8, by = cy - 36;
  g.fillStyle = "rgba(255,255,255,0.88)";
  g.beginPath(); g.roundRect(bx, by, w, 12, 5); g.fill();
  g.beginPath(); g.moveTo(bx + 4, by + 12); g.lineTo(bx + 1, by + 17); g.lineTo(bx + 9, by + 12); g.closePath(); g.fill();
  g.fillStyle = "#5a2a5a";
  g.textAlign = "center"; g.fillText(txt, bx + w / 2, by + 9); g.textAlign = "left";
  for (let i = 0; i < 3; i++) {
    const pr = (sec * 0.6 + i / 3) % 1;
    const ny = cy - 26 - pr * 22;
    const nx = cx + 14 + Math.sin((pr + i) * 6) * 5;
    g.fillStyle = `rgba(140,70,140,${(0.9 * (1 - pr)).toFixed(2)})`;
    drawNote(g, nx, ny, 3);
  }
}

// position d'un suspect (Martin fait la ronde : va-et-vient deterministe)
function suspectPos(data, tsec) {
  if (data.patrol) return [data.pos[0], data.pos[1] + Math.sin(tsec * 0.7) * 0.9];
  return data.pos;
}

// --- v39 : extérieur (rue au nord, terrasse et jardin au sud) -------------

function rueTile(g, x, y, rng) {
  // asphalte de la rue (côté nord) avec plaques de neige
  g.fillStyle = shade("#3c3c44", 0.95 + rng() * 0.1);
  g.fillRect(x, y, TILE, TILE);
  g.strokeStyle = "rgba(16,16,20,0.65)";
  g.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
  for (let i = 0; i < 5; i++) {
    g.fillStyle = "rgba(238,243,250,0.5)";
    g.beginPath();
    g.arc(x + rng() * TILE, y + rng() * TILE, 1 + rng() * 2.4, 0, Math.PI * 2);
    g.fill();
  }
}

function terrasseTile(g, x, y, rng) {
  // lames de bois exotique (terrasse sud)
  const tone = 0.92 + rng() * 0.16;
  g.fillStyle = shade("#6e4a2c", tone);
  g.fillRect(x, y, TILE, TILE);
  g.fillStyle = shade("#54371e", tone);
  g.fillRect(x, y + 14, TILE, 3);
  g.fillStyle = "rgba(255,225,180,0.16)";
  g.fillRect(x, y, TILE, 2);
  if (rng() > 0.72) {
    g.fillStyle = "rgba(242,248,255,0.5)";
    g.beginPath();
    g.ellipse(x + 6 + rng() * 20, y + 6 + rng() * 20, 4 + rng() * 5, 2 + rng() * 3, rng() * 3, 0, Math.PI * 2);
    g.fill();
  }
}

function jardinTile(g, x, y, rng) {
  // herbe sous la neige : brins qui dépassent du manteau blanc
  snowTile(g, x, y, rng);
  for (let i = 0; i < 3; i++) {
    const gx = x + 4 + rng() * (TILE - 8), gy = y + 8 + rng() * (TILE - 14);
    g.strokeStyle = "rgba(96,128,74,0.6)";
    g.beginPath();
    g.moveTo(gx, gy + 4); g.lineTo(gx + 1.5, gy);
    g.moveTo(gx + 3, gy + 5); g.lineTo(gx + 4.5, gy + 1);
    g.stroke();
  }
}

function drawShrub(g, x, y) {
  // joli petit arbuste sous la neige (jardin sud)
  g.fillStyle = "rgba(0,0,0,0.25)";
  g.beginPath(); g.ellipse(x + 9, y + 13, 9, 3, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#2e5a34";
  g.beginPath();
  g.arc(x + 9, y + 7, 7, 0, Math.PI * 2);
  g.arc(x + 4, y + 10, 5, 0, Math.PI * 2);
  g.arc(x + 14, y + 10, 5, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "rgba(242,248,255,0.85)";
  g.beginPath(); g.arc(x + 9, y + 3, 5, 0, Math.PI * 2); g.fill();
}

function drawPingPong(g, cx, cy) {
  // table de ping-pong de la cour (côté rue)
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.fillRect(cx - 26, cy - 10, 56, 30);
  g.fillStyle = "#5d4326";
  g.fillRect(cx - 27, cy + 8, 5, 10); g.fillRect(cx + 22, cy + 8, 5, 10);
  g.fillStyle = "#2e6a3a";
  g.fillRect(cx - 30, cy - 16, 60, 26);
  g.fillStyle = "#3f8a4c";
  g.fillRect(cx - 30, cy - 16, 60, 4);
  g.fillStyle = "rgba(242,248,255,0.55)";
  g.fillRect(cx - 30, cy - 16, 60, 2);
  g.fillStyle = "#e8e2d2";
  g.fillRect(cx - 2, cy - 24, 4, 14);
  g.fillStyle = "#c22a2a";
  g.beginPath(); g.arc(cx - 38, cy + 6, 4.5, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#6ea0fa";
  g.beginPath(); g.arc(cx + 38, cy + 4, 4.5, 0, Math.PI * 2); g.fill();
}

function drawWoodPile(g, x, y) {
  // tas de bûches (cour, côté rue)
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 4 - r; i++) {
      const bx = x + i * 11 + r * 5.5, by = y + 16 - r * 7;
      g.fillStyle = "#8a6238";
      g.beginPath(); g.arc(bx + 5, by, 5, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#c8a86a";
      g.beginPath(); g.arc(bx + 5, by, 3, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#6a4a28";
      g.beginPath(); g.arc(bx + 5, by, 1.4, 0, Math.PI * 2); g.stroke();
    }
  }
  g.fillStyle = "rgba(242,248,255,0.75)";
  g.fillRect(x + 2, y - 4, 34, 3);
}

function drawBayWindow(g, tx, ty, lit) {
  // grande baie vitree de 2 tuiles (facade sud) : traversee vers la terrasse
  const x = tx * TILE, y = ty * TILE, w = TILE * 2;
  g.fillStyle = "#4a3826";
  g.fillRect(x + 1, y - 2, w - 2, TILE - 6);
  g.fillStyle = lit ? "rgba(250,222,150,0.95)" : "rgba(150,190,230,0.82)";
  g.fillRect(x + 4, y + 1, w - 8, TILE - 12);
  g.strokeStyle = "rgba(30,24,16,0.8)";
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(x + w / 3, y + 1); g.lineTo(x + w / 3, y + TILE - 11);
  g.moveTo(x + (2 * w) / 3, y + 1); g.lineTo(x + (2 * w) / 3, y + TILE - 11);
  g.moveTo(x + 4, y + (TILE - 10) / 2); g.lineTo(x + w - 4, y + (TILE - 10) / 2);
  g.stroke();
  g.fillStyle = "rgba(255,255,255,0.28)";
  g.beginPath();
  g.moveTo(x + 8, y + TILE - 12); g.lineTo(x + 20, y + 1);
  g.lineTo(x + 27, y + 1); g.lineTo(x + 15, y + TILE - 12);
  g.closePath(); g.fill();
  g.fillStyle = "#33271a";
  g.fillRect(x - 1, y + TILE - 8, w + 2, 4);
  g.fillStyle = "#5d4326";                    // seuil de bois franchissable
  g.fillRect(x + 3, y + TILE - 9, w - 6, 3);
}

function floorTileFor(g, f, tx, ty, rng) {
  const x = tx * TILE, y = ty * TILE;
  // portes AVANT le test mur : les tuiles-portes sont contenues dans les
  // rects de murs. Portes interieures = ouvertures beantes ; la porte
  // d'entree (nord) garde sa couronne, la porte du garage sa feuille,
  // l'embrasure de la cuisine est une ouverture sans porte.
  if (isDoorTileF(f, tx, ty)) {
    if (f === 0 && tx === 13 && ty === 5) { doorTile(g, x, y, true); return; }
    if (f === 0 && tx === 15 && ty === 7) { doorTile(g, x, y, false); return; }
    openDoorTile(g, x, y);
    return;
  }
  if (isWallTileF(f, tx, ty)) { wallTileFor(g, f, tx, ty, rng); return; }
  if (tx === STAIR_UP[0] && ty === STAIR_UP[1]) { stairTile(g, x, y, true); return; }
  if (tx === STAIR_DOWN[0] && ty === STAIR_DOWN[1]) { stairTile(g, x, y, false); return; }
  const name = zoneNameAt(f, tx, ty);
  if (name === "Rue") rueTile(g, x, y, rng);
  else if (name === "Cour") courtTile(g, x, y, rng);
  else if (name === "Terrasse") terrasseTile(g, x, y, rng);
  else if (name === "Jardin") jardinTile(g, x, y, rng);
  else if (name === "Toit") roofTile(g, x, y, tx, ty, rng);
  else if (name === "Cuisine") checkerTile(g, x, y, tx, ty, "#8a8378", "#6e685e");
  else if (name === "Salle de bain") bathTile(g, x, y, tx, ty);
  else if (name === "Palier" || name === "Hall" || name === "Escalier" || name === "Garage") stoneTile(g, x, y, tx, ty, rng);
  else if (name === "Grenier" || name === "Salle de jeux") woodTile(g, x, y, rng, "#5a4428");
  else woodTile(g, x, y, rng, "#6b4a2f");
}

function buildBackground(f) {
  const g = bgCanvases[f].getContext("2d");
  const gw = bgWalls[f].getContext("2d");
  const gf = bgFaces[f].getContext("2d");
  g.scale(DPR, DPR);   // on dessine en unites jeu, le canevas est en pixels physiques
  gw.scale(DPR, DPR);
  gf.scale(DPR, DPR);
  const rng = mulberry32(20241201 + f * 77);
  const rngW = mulberry32(20241201 + f * 77 + 999);
  const rngF = mulberry32(20241201 + f * 77 + 555);

  for (let ty = 0; ty < MAP_H; ty++) {
    for (let tx = 0; tx < MAP_W; tx++) {
      if (isWallTileF(f, tx, ty) && !isDoorTileF(f, tx, ty)) {
        if (ty > 0 && ty + 1 < MAP_H && !isWallTileF(f, tx, ty + 1)) wallFaceTile(gf, f, tx, ty, rngF);
        else wallTileFor(gw, f, tx, ty, rngW);
      }
      else floorTileFor(g, f, tx, ty, rng);
    }
  }

  // cloisons fines (16 px) : le sol des pièces voisines continue dans les
  // bandes latérales (copie depuis la couche de base, déjà dessinée)
  for (let ty = 0; ty < MAP_H; ty++) {
    for (let tx = 0; tx < MAP_W; tx++) {
      if (!isWallTileF(f, tx, ty) || isDoorTileF(f, tx, ty)) continue;
      if (ty === 5 || ty === 18 || ty < 6 || ty > 17 || tx < 9 || tx > 18) continue;
      const x = tx * TILE, y = ty * TILE;
      for (const [dx, dy, bx, by, bw2, bh] of [
          [1, 0, x + 24, y, 8, TILE], [-1, 0, x, y, 8, TILE],
          [0, 1, x, y + 24, TILE, 8], [0, -1, x, y, TILE, 8]]) {
        const nx = tx + dx, ny = ty + dy;
        if (nx < 0 || nx >= MAP_W || ny < 0 || ny >= MAP_H) continue;
        if (isWallTileF(f, nx, ny) && !isDoorTileF(f, nx, ny)) continue;
        const sxp = nx * TILE + (dx === -1 ? 24 : 0);
        const syp = ny * TILE + (dy === -1 ? 24 : 0);
        gw.drawImage(bgCanvases[f], sxp * DPR, syp * DPR, bw2 * DPR, bh * DPR,
                     bx, by, bw2, bh);
      }
    }
  }

  // occlusion ambiante : ombre douce au pied des murs (profondeur)
  for (let ty = 0; ty < MAP_H; ty++) {
    for (let tx = 0; tx < MAP_W; tx++) {
      if (isWallTileF(f, tx, ty)) continue;
      if (isWallTileF(f, tx, ty - 1)) {
        const gr = g.createLinearGradient(0, ty * TILE, 0, ty * TILE + 16);
        gr.addColorStop(0, "rgba(8,6,16,0.44)");
        gr.addColorStop(1, "rgba(8,6,16,0)");
        g.fillStyle = gr;
        g.fillRect(tx * TILE, ty * TILE, TILE, 16);
      }
      if (isWallTileF(f, tx - 1, ty)) {
        const gr = g.createLinearGradient(tx * TILE, 0, tx * TILE + 12, 0);
        gr.addColorStop(0, "rgba(8,6,16,0.38)");
        gr.addColorStop(1, "rgba(8,6,16,0)");
        g.fillStyle = gr;
        g.fillRect(tx * TILE, ty * TILE, 12, TILE);
      }
    }
  }

  // fenêtres sur la couche murs (elles suivent la transparence)
  for (const [wf, tx, ty] of WINDOW_POS) {
    if (wf === f) drawWindow(gf, tx, ty, LIT_WINDOWS[f].has(`${tx},${ty}`));
  }

  if (f === 0) {
    // --- extérieur : rue au nord, cour, terrasse et jardin au sud ---
    // allée déneigée : de la cour à la porte d'entrée
    for (const [tx, ty] of [[13, 2], [13, 3], [13, 4]]) pathTile(g, tx * TILE, ty * TILE, rng);
    // cour (entre la rue et la maison) : table de ping-pong, bois, lampadaires, sapin
    drawPingPong(g, 17.2 * TILE, 2.7 * TILE);
    drawWoodPile(g, 9.2 * TILE, 1.7 * TILE);
    drawLampPost(g, 8, 3);
    drawLampPost(g, 19, 3);
    drawSapin(g, 10.2 * TILE, 4.4 * TILE, 66);
    drawGift(g, 11.4 * TILE, 4 * TILE, 16, 12, "#3a5a8a", "#e65a5a");
    // terrasse + jardin (sud) : étang, arbustes sous la neige, sapins, bonhomme de neige
    drawPond(g, 11 * TILE + 16, 25 * TILE + 16);
    drawSapin(g, 18.4 * TILE, 22.6 * TILE, 70);
    drawSapin(g, 9 * TILE, 30.5 * TILE, 76);
    drawSnowman(g, 16.6 * TILE + 16, 28 * TILE);
    drawShrub(g, 9 * TILE, 27 * TILE);
    drawShrub(g, 17.5 * TILE, 24.5 * TILE);
    drawShrub(g, 10.5 * TILE, 30.5 * TILE);
    drawShrub(g, 15 * TILE, 31 * TILE);
    drawShrub(g, 12.5 * TILE, 22.5 * TILE);
    drawShrub(g, 17 * TILE, 29.5 * TILE);
    drawLampPost(g, 13, 31);
    drawGift(g, 9.4 * TILE, 31.5 * TILE, 20, 14, "#3a5a8a", "#fad250");

    // --- rez-de-chaussée ---
    // boudoir (nord-ouest, ouvert sur la salle à manger) : canapé, fauteuil
    drawCouch(g, 9.15 * TILE, 6.1 * TILE);
    drawArmchair(g, 9.6 * TILE, 7.3 * TILE);
    drawPainting(gf, 10, 5, 41);
    // garage (nord-est) : cartons, établi, chaudière, vélo, haltères
    drawBoxes(g, 17, 6, 71);
    drawCounter(g, 16.2 * TILE, 7.6 * TILE, 50, 20);
    g.fillStyle = "#8a3030";
    g.fillRect(18.2 * TILE, 6.3 * TILE, 22, 30);
    g.fillStyle = "#c8c8d0";
    g.fillRect(18.5 * TILE, 6.2 * TILE, 4, 8); g.fillRect(19.4 * TILE, 6.2 * TILE, 4, 8);
    g.strokeStyle = "#3a4a5a"; g.lineWidth = 2;
    g.beginPath();
    g.arc(16.6 * TILE, 8.6 * TILE, 7, 0, Math.PI * 2);
    g.arc(17.4 * TILE, 8.6 * TILE, 7, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.moveTo(16.6 * TILE, 8.6 * TILE); g.lineTo(16.9 * TILE, 8.1 * TILE);
    g.lineTo(17.4 * TILE, 8.6 * TILE); g.closePath(); g.stroke();
    g.lineWidth = 1;
    g.fillStyle = "#2a2a30"; g.fillRect(17.9 * TILE, 8.2 * TILE, 26, 3);
    g.fillStyle = "#3a3a44"; g.fillRect(17.8 * TILE, 7.9 * TILE, 5, 9); g.fillRect(18.6 * TILE, 7.9 * TILE, 5, 9);
    // hall : tapis + console + couronne sur la porte d'entrée
    drawRug(g, 13, 7, 2, 2, "#8a3030", "#e8d5a0");
    g.fillStyle = "#5d4326";
    g.fillRect(13.2 * TILE, 8.3 * TILE, 24, 10);
    drawWreath(gf, 13, 5);
    // salle à manger : table + chaises, sapin, cheminée (fond ouest)
    drawTableFete(g, 12.5 * TILE, 13.7 * TILE);
    drawSapin(g, 9.6 * TILE, 9.9 * TILE, 88);
    drawGift(g, 11.2 * TILE, 10.5 * TILE, 14, 10, "#be78e6", "#fad250");
    drawFireplace(g);
    // (piano de Pauline et échiquier de Jean sont dessines avec les personnages,
    //  dans drawSuspectExtra — pas de doublon dans le decor)
    drawPainting(gf, 11, 5, 43);
    // cuisine : cuisinière + marmite, plan de travail, table
    drawStove(g, 16.3 * TILE, 10.4 * TILE);
    drawCounter(g, 16.3 * TILE, 12.4 * TILE, 52, 20);
    g.fillStyle = "#7a5230";
    g.fillRect(17.1 * TILE, 15 * TILE, 44, 22);
    g.fillStyle = "#c8a86a";
    g.fillRect(17.3 * TILE, 15.2 * TILE, 18, 12);
    // les 3 longues baies vitrées du sud (2 SAM + 1 cuisine), couche FACES
    drawBayWindow(gf, 10, 18, true);
    drawBayWindow(gf, 13, 18, false);
    drawBayWindow(gf, 16, 18, true);
  } else if (f === 1) {
    // --- 1er étage : 4 chambres + bibliothèque autour du palier ---
    // Chambre de Louis (nord-ouest, theme Harry Potter)
    drawBed(g, 9.05 * TILE, 6.15 * TILE, 46, 84, "#3a6a3a");
    drawDesk(g, 9.2 * TILE, 9.05 * TILE, 50, 20);
    drawRug(g, 9, 7, 1, 1, "#5a1a1a", "#e8c96a");
    drawPainting(gf, 10, 6, 71);
    drawShelf(g, 9.15 * TILE, 7.5 * TILE, 40, 18, 81);
    g.fillStyle = "#8a2a8a"; g.fillRect(9.35 * TILE, 7.55 * TILE, 5, 9);
    g.fillStyle = "#2a8a8a"; g.fillRect(9.62 * TILE, 7.55 * TILE, 5, 9);
    g.fillStyle = "#caa04a"; g.fillRect(9.89 * TILE, 7.55 * TILE, 5, 9);
    g.fillStyle = "#1c2026";
    g.beginPath(); g.arc(10.55 * TILE, 9.35 * TILE, 10, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#0c0e12"; g.lineWidth = 2; g.stroke(); g.lineWidth = 1;
    g.fillStyle = "#4a9a3a";
    g.beginPath(); g.ellipse(10.55 * TILE, 9.27 * TILE, 6.5, 3, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#2a1a3a";
    g.beginPath(); g.moveTo(9.5 * TILE, 8.4 * TILE); g.lineTo(9.8 * TILE, 7.7 * TILE); g.lineTo(10.1 * TILE, 8.4 * TILE); g.closePath(); g.fill();
    g.fillRect(9.35 * TILE, 8.35 * TILE, 26, 5);
    g.fillStyle = "#e8c96a"; g.fillRect(9.35 * TILE, 8.42 * TILE, 26, 2);
    // palier (escalier en (12,6)/(12,7)) : tapis, console, tableaux
    drawRug(g, 12, 7, 3, 2, "#5a3a2a", "#caa04a");
    drawPainting(gf, 13, 10, 51);
    drawPainting(gf, 15, 10, 53);
    g.fillStyle = "#5d4326";
    g.fillRect(14.35 * TILE, 8.55 * TILE, 40, 12);
    g.fillStyle = "#8a5a30"; g.fillRect(15.4 * TILE, 9.2 * TILE, 14, 14);
    g.fillStyle = "#2e6a34";
    g.beginPath(); g.arc(15.47 * TILE, 9.05 * TILE, 10, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#14301a"; g.lineWidth = 2; g.stroke(); g.lineWidth = 1;
    // Chambre d'Edouard (nord-est, theme escrime)
    drawBed(g, 17.15 * TILE, 6.3 * TILE, 46, 78, "#7a3a8a");
    drawRug(g, 17, 9, 1, 1, "#2a2a4a", "#e8e8f0");
    drawPainting(gf, 18, 7, 72);
    g.fillStyle = "#3a2a18"; g.fillRect(18.35 * TILE, 6.4 * TILE, 8, 70);
    for (let i = 0; i < 3; i++) {
      g.strokeStyle = "#d8d8e8"; g.lineWidth = 2;
      g.beginPath(); g.moveTo(18.55 * TILE + i * 7, 6.5 * TILE); g.lineTo(18.55 * TILE + i * 7, 8.6 * TILE); g.stroke();
      g.fillStyle = "#caa04a"; g.fillRect(18.51 * TILE + i * 7, 8.55 * TILE, 7, 4);
    }
    g.lineWidth = 1;
    g.fillStyle = "#e8e2d2"; g.beginPath(); g.arc(17.4 * TILE, 6.6 * TILE, 11, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#c23a3a"; g.lineWidth = 2;
    g.beginPath(); g.arc(17.4 * TILE, 6.6 * TILE, 7, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "#c23a3a"; g.beginPath(); g.arc(17.4 * TILE, 6.6 * TILE, 3, 0, Math.PI * 2); g.fill();
    g.lineWidth = 1;
    drawNightstand(g, 17.5 * TILE, 8.9 * TILE);
    // Chambre de Martin (sud-ouest, theme militaire)
    drawBed(g, 9.3 * TILE, 11.3 * TILE, 82, 46, "#2e4a72");
    drawRug(g, 9, 16, 2, 1, "#3a4a2a", "#8a9a5a");
    drawPainting(gf, 11, 12, 73);
    g.fillStyle = "#55642f"; g.fillRect(9.3 * TILE, 16.3 * TILE, 56, 24);
    g.strokeStyle = "#1c2410"; g.lineWidth = 2; g.strokeRect(9.3 * TILE, 16.3 * TILE, 56, 24);
    g.fillStyle = "#2c3318"; g.fillRect(9.45 * TILE, 16.3 * TILE, 8, 24); g.fillRect(10.45 * TILE, 16.3 * TILE, 8, 24);
    g.lineWidth = 1;
    g.fillStyle = "#5d4326"; g.fillRect(11.6 * TILE, 11.4 * TILE, 4, 60);
    g.fillStyle = "#2a3a8a"; g.fillRect(11.64 * TILE, 11.45 * TILE, 8, 18);
    g.fillStyle = "#e8e2d2"; g.fillRect(11.64 * TILE + 8, 11.45 * TILE, 8, 18);
    g.fillStyle = "#c23a3a"; g.fillRect(11.64 * TILE + 16, 11.45 * TILE, 8, 18);
    g.fillStyle = "#4a5a2a";
    g.beginPath(); g.arc(10.95 * TILE, 12.85 * TILE, 7, Math.PI, 0); g.fill();
    drawNightstand(g, 10.85 * TILE, 12.9 * TILE);
    drawRug(g, 10, 14, 2, 1, "#2a3a5a", "#caa04a");
    // Buanderie (cote Martin) : machine a laver, bac a laver
    g.fillStyle = "#e8e8ec"; g.fillRect(12.1 * TILE, 14.35 * TILE, 28, 44);
    g.strokeStyle = "#1a120a"; g.lineWidth = 2; g.strokeRect(12.1 * TILE, 14.35 * TILE, 28, 44);
    g.fillStyle = "#3a4a6a"; g.beginPath(); g.arc(12.1 * TILE + 14, 14.35 * TILE + 26, 10, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#9ab8d8"; g.beginPath(); g.arc(12.1 * TILE + 14, 14.35 * TILE + 26, 6, 0, Math.PI * 2); g.fill();
    g.lineWidth = 1;
    g.fillStyle = "#7a5230"; g.fillRect(13.15 * TILE, 16.35 * TILE, 40, 20);
    g.fillStyle = "#6aa8d8"; g.fillRect(13.25 * TILE, 16.5 * TILE, 32, 10);
    // Salle de bain (cote Agathe) : baignoire, lavabo, miroir, serviette
    drawBathtub(g, 14.15 * TILE, 15.0 * TILE);
    g.fillStyle = "#e8e8ec"; g.fillRect(15.4 * TILE, 16.3 * TILE, 18, 16);
    g.fillStyle = "#bcd8e8";
    g.beginPath(); g.ellipse(15.4 * TILE + 9, 16.3 * TILE + 4, 7, 4, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#bcd8e8"; g.fillRect(15.5 * TILE, 14.35 * TILE, 14, 18);
    g.fillStyle = "#c22a6a"; g.fillRect(14.4 * TILE, 16.5 * TILE, 10, 14);
    // Chambre d'Agathe (sud-est, danse et chant)
    drawBed(g, 17.15 * TILE, 11.3 * TILE, 46, 78, "#8a3a3a");
    drawRug(g, 17, 16, 1, 1, "#6a2a4a", "#e86a9a");
    drawPainting(gf, 18, 12, 74);
    drawDesk(g, 17.25 * TILE, 15.3 * TILE, 42, 20);
    g.fillStyle = "#caa04a"; g.fillRect(17.2 * TILE, 13.35 * TILE, 30, 6);
    g.fillStyle = "#bcd8e8";
    g.beginPath(); g.ellipse(17.35 * TILE, 12.85 * TILE, 9, 13, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#caa04a"; g.lineWidth = 2; g.stroke(); g.lineWidth = 1;
    g.strokeStyle = "#8a6a44"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(17.15 * TILE, 11.6 * TILE); g.lineTo(18.75 * TILE, 11.6 * TILE); g.stroke(); g.lineWidth = 1;
    g.fillStyle = "#c22a6a";
    g.beginPath(); g.moveTo(17.35 * TILE, 11.65 * TILE); g.lineTo(17.6 * TILE, 11.65 * TILE); g.lineTo(17.55 * TILE, 12.6 * TILE); g.lineTo(17.4 * TILE, 12.6 * TILE); g.closePath(); g.fill();
    g.fillStyle = "#e8c96a";
    g.beginPath(); g.moveTo(17.75 * TILE, 11.65 * TILE); g.lineTo(18.0 * TILE, 11.65 * TILE); g.lineTo(17.95 * TILE, 12.6 * TILE); g.lineTo(17.8 * TILE, 12.6 * TILE); g.closePath(); g.fill();
    g.fillStyle = "#7a4ac2";
    g.beginPath(); g.moveTo(18.15 * TILE, 11.65 * TILE); g.lineTo(18.4 * TILE, 11.65 * TILE); g.lineTo(18.35 * TILE, 12.6 * TILE); g.lineTo(18.2 * TILE, 12.6 * TILE); g.closePath(); g.fill();
  } else {
    // 2e étage : poutres du toit
    drawRoofBeams(g);
    // grenier (ouest) : cartons, fauteuil, la GRANDE TABLE (aquarium caché dessous)
    drawBoxes(g, 9, 6, 71);
    drawBoxes(g, 11, 6, 72);
    drawBoxes(g, 12, 11, 73);
    drawArmchair(g, 11.3 * TILE, 9.6 * TILE);
    drawHiddenTable(g, 10.4 * TILE, 8 * TILE + 6);
    // salle de jeux (est) : coffre à jouets, tapis, aquarium VIDE sur sa table
    drawToys(g, 17, 6, 61);
    g.fillStyle = "#8a6a44";
    g.fillRect(14.4 * TILE, 9.2 * TILE, 52, 20);
    g.fillStyle = "#5d4326";
    g.fillRect(14.4 * TILE, 9.2 * TILE, 52, 5);
    drawAquariumEmpty(g, 15.5 * TILE + 16, 9.2 * TILE + 16);
    drawRug(g, 15, 7, 2, 1, "#2a4a6a", "#6ea0fa");
    // salle de bain : baignoire
    drawBathtub(g, 9.3 * TILE, 13.3 * TILE);
    // chambre 5 : lit + table de nuit + bureau
    drawBed(g, 13.3 * TILE, 13.3 * TILE, 80, 42, "#a06a2a");
    drawNightstand(g, 15.4 * TILE, 13.5 * TILE);
    drawDesk(g, 16.3 * TILE, 16.5 * TILE, 46, 22);
  }

  // encadrements de portes cohérents avec les murs fins clairs : montants bois
  // chauds et fins, sans halo lumineux (orientation selon le mur)
  for (const key of FLOOR_DOORS[f]) {
    const dtx = +key.split(",")[0], dty = +key.split(",")[1];
    const x = dtx * TILE, y = dty * TILE;
    const vert = isWallTileF(f, dtx, dty - 1) && isWallTileF(f, dtx, dty + 1);
    g.fillStyle = "#9a7548";
    if (vert) {
      g.fillRect(x + 6, y, TILE - 12, 3);
      g.fillRect(x + 6, y + TILE - 3, TILE - 12, 3);
    } else {
      g.fillRect(x, y + 6, 3, TILE - 12);
      g.fillRect(x + TILE - 3, y + 6, 3, TILE - 12);
    }
    g.fillStyle = "rgba(255,244,220,0.40)";
    if (vert) { g.fillRect(x + 6, y, TILE - 12, 1); }
    else { g.fillRect(x, y + 6, 1, TILE - 12); }
  }
}

buildBackground(0);
buildBackground(1);
buildBackground(2);

// --------------------------------------------- caméra immersive & mini-carte

// vue pleine taille : la mini-carte et le HUD sont des surimpressions
// translucides -> tout le canvas sert à l'image du jeu
const VIEW_W = WIDTH;               // 960 : toute la largeur
const VIEW_H = HEIGHT;              // 704 : toute la hauteur

// ---- une pièce à la fois : la vue montre uniquement la pièce courante
function roomAt(f, tx, ty) {
  for (const z of FLOOR_ZONES[f]) {
    if (z.name === "Toit") continue;
    const [x, y, w, h] = z.r;
    if (tx >= x && tx < x + w && ty >= y && ty < y + h) return { r: z.r, name: z.name };
  }
  return null;
}

// ---- decouverte progressive (brouillard de guerre) ---------------------
function revealAround() {
  const [tx, ty] = playerTile();
  const set = game.explored[game.floor];
  for (let dx = -2; dx <= 2; dx++) {
    for (let dy = -2; dy <= 2; dy++) {
      if (dx * dx + dy * dy > 6) continue;
      const x = tx + dx, y = ty + dy;
      if (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H) set.add(x + "," + y);
    }
  }
}

function updateRoom() {
  revealAround();
  const [tx, ty] = playerTile();
  const room = roomAt(game.floor, tx, ty);
  if (room && (!game.room || game.roomFloor !== game.floor ||
               room.r.join(",") !== game.room.r.join(","))) {
    const sameFloor = game.roomFloor === game.floor;
    game.room = room;
    game.roomFloor = game.floor;
    game.roomSwitch = Date.now();
    if (sameFloor) { sfxDoor(); fxPuff(game.player.x + 10, game.player.y + 10, "220,225,240", 4); }
  }
}

// niveaux de zoom RELATIFS a la vue adaptee : le premier "+" zoome toujours
// (en portrait la vue adaptee est deja ~x2.1 ; des niveaux absolus faisaient
// que le premier "+" dezoomait)
const ZBASE = TALL_VIEW ? VIEW_H / (MAP_H * TILE)
                      : Math.min(VIEW_W / (MAP_W * TILE), VIEW_H / (MAP_H * TILE));
const ZOOMS = [0, ZBASE * 1.4, ZBASE * 1.9, ZBASE * 2.4, ZBASE * 3.0, ZBASE * 3.8, ZBASE * 4.8];
function zoomLabel() {
  const z = ZOOMS[game.zoom];
  return z === 0 ? "Zoom : vue adaptée à l'écran" : "Zoom x" + z + " — la caméra suit l'enquêteur";
}

function roomView() {
  // dézoom complet par défaut (tout l'étage visible) ; boutons +/− pour zoomer :
  // au-delà, la caméra suit l'enquêteur en douceur (bornée à la carte)
  const mapw = MAP_W * TILE, maph = MAP_H * TILE;
  let z = ZOOMS[game.zoom] || 0;
  if (z === 0) {
    // vue adaptée : sur un écran vertical on remplit la hauteur et la caméra
    // suit l'enquêteur en largeur ; sinon vue classique (tout l'étage tient)
    z = TALL_VIEW ? VIEW_H / maph : Math.min(VIEW_W / mapw, VIEW_H / maph);
  }
  const s = z;
  const px = game.player.x + 10, py = game.player.y + 10;
  if (!game.cam || game.camFloor !== game.floor) {
    game.cam = { x: px, y: py };
    game.camFloor = game.floor;
  }
  game.cam.x += (px - game.cam.x) * 0.14;
  game.cam.y += (py - game.cam.y) * 0.14;
  // la carte (640 px de haut) est plus basse que l'ecran (704 px) :
  // on borne le cadrage a la carte et on centre le reste
  const vw = Math.min(VIEW_W / s, mapw);
  const vh = Math.min(VIEW_H / s, maph);
  const cx = Math.min(Math.max(game.cam.x, vw / 2), mapw - vw / 2);
  const cy = Math.min(Math.max(game.cam.y, vh / 2), maph - vh / 2);
  return { s, ox: VIEW_W / 2 - cx * s, oy: VIEW_H / 2 - cy * s };
}

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

const MINI_S = 3; // 3 px par tuile -> mini-carte 90x102

function miniTileColor(f, tx, ty) {
  if (isDoorTileF(f, tx, ty)) return "#8a6d3b";
  if ((tx === STAIR_UP[0] && ty === STAIR_UP[1]) ||
      (tx === STAIR_DOWN[0] && ty === STAIR_DOWN[1])) return "#fad250";
  if (isWallTileF(f, tx, ty)) return isBorderHedge(f, tx, ty) ? "#2b5a34" : "#38333f";
  const zn = zoneNameAt(f, tx, ty);
  if (zn === "Rue") return "#2e2e36";
  if (zn === "Terrasse") return "#7a5230";
  if (zn === "Jardin") return "#dfe7f0";
  if (zn === "Cour") return "#8d867a";
  if (zn === "Toit") return "#262230";
  if (zn === "Salle de bain") return "#c2ced6";
  if (zn === "Couloir" || zn === "Palier" || zn === "Hall" || zn === "Escalier") return "#5f5c6a";
  if (zn === "Cuisine" || zn === "Salle à manger") return "#a08464";
  if (zn === "Grenier" || zn === "Salle de jeux") return "#6e5230";
  return "#7a5c3a";
}

function buildMinimap(f) {
  const c = document.createElement("canvas");
  c.width = MAP_W * MINI_S;
  c.height = MAP_H * MINI_S;
  const g = c.getContext("2d");
  for (let ty = 0; ty < MAP_H; ty++) {
    for (let tx = 0; tx < MAP_W; tx++) {
      g.fillStyle = miniTileColor(f, tx, ty);
      g.fillRect(tx * MINI_S, ty * MINI_S, MINI_S, MINI_S);
    }
  }
  return c;
}

const miniMaps = [buildMinimap(0), buildMinimap(1), buildMinimap(2)];

function drawSidebar(t) {
  // panneau latéral : mini-carte de l'étage + état de l'enquête
  // mini-carte en surimpression (haut, droite), fond translucide
  const w = 128;
  const x0 = WIDTH - w - 8;
  const mw = MAP_W * MINI_S, mh = MAP_H * MINI_S;
  const mx = x0 + (w - mw) / 2, my = 40;
  ctx.fillStyle = "rgba(8,7,12,0.78)";
  ctx.fillRect(x0 - 6, 10, w + 12, my + mh + 74);
  ctx.strokeStyle = "#8a6d3b";
  ctx.strokeRect(x0 - 5.5, 10.5, w + 11, my + mh + 73);

  ctx.textAlign = "center";
  ctx.font = "11px ui-monospace, Menlo, monospace";
  ctx.fillStyle = "#f0e8d8";
  ctx.fillText(FLOOR_NAMES[game.floor], x0 + w / 2, 26);

  // mini-carte (120x80), pièce actuelle surlignée
  ctx.fillStyle = "rgba(8,7,12,0.85)";
  ctx.fillRect(mx - 4, my - 4, mw + 8, mh + 8);

  ctx.drawImage(miniMaps[game.floor], mx, my);
  // mini-carte : seules les zones explorees sont dessinees
  const exM = game.explored[game.floor];
  ctx.fillStyle = "rgba(5,6,14,0.82)";
  for (let ty2 = 0; ty2 < MAP_H; ty2++)
    for (let tx2 = 0; tx2 < MAP_W; tx2++)
      if (!exM.has(tx2 + "," + ty2)) ctx.fillRect(mx + tx2 * MINI_S, my + ty2 * MINI_S, MINI_S, MINI_S);
  const room = game.room;
  if (room) {
    const [rx, ry, rw2, rh2] = room.r;
    ctx.fillStyle = "rgba(250,210,80,0.25)";
    ctx.fillRect(mx + rx * MINI_S, my + ry * MINI_S, rw2 * MINI_S, rh2 * MINI_S);
    ctx.strokeStyle = "#fad250";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(mx + rx * MINI_S + 0.5, my + ry * MINI_S + 0.5,
                   rw2 * MINI_S - 1, rh2 * MINI_S - 1);
    ctx.lineWidth = 1;
  }
  // animaux farceurs (points violets)
  for (const c of CRITTERS) {
    if (c.gone || c.floor !== game.floor) continue;
    ctx.fillStyle = "#be78e6";
    ctx.fillRect(mx + (c.x / TILE) * MINI_S - 1, my + (c.y / TILE) * MINI_S - 1, 4, 4);
  }
  // indices restants (or clignotant)
  const blink = 0.5 + 0.5 * Math.sin(t / 200);
  for (const [key, c] of Object.entries(CLUES)) {
    if (!game.cluesLeft.has(key) || c.decor) continue;
    ctx.fillStyle = hexA("#fad250", 0.4 + 0.6 * blink);
    ctx.fillRect(mx + c.pos[0] * MINI_S - 1, my + c.pos[1] * MINI_S - 1, 6, 6);
  }
  // suspects (couleur de leurs habits)
  for (const s of Object.values(SUSPECTS)) {
    if (s.floor !== game.floor) continue;
    ctx.fillStyle = s.look.body;
    ctx.beginPath();
    ctx.arc(mx + s.pos[0] * MINI_S + 2, my + s.pos[1] * MINI_S + 2, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // enquêteur : point blanc pulsant + anneau rouge
  const px = mx + ((game.player.x + 10) / TILE) * MINI_S;
  const py = my + ((game.player.y + 10) / TILE) * MINI_S;
  const pr = 2.6 + Math.sin(t / 150);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#e65a5a";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(px, py, pr + 2.5 + Math.sin(t / 300), 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1;

  // pièce actuelle + état de l'enquête
  ctx.font = "bold 12px ui-monospace, Menlo, monospace";
  ctx.fillStyle = "#78dc78";
  ctx.fillText(room ? room.name : "", x0 + w / 2, my + mh + 22);
  ctx.font = "11px ui-monospace, Menlo, monospace";
  ctx.fillStyle = "#d8c9a0";
  ctx.fillText(`Indices : ${Object.keys(CLUES).length - game.cluesLeft.size}/${Object.keys(CLUES).length}`,
               x0 + w / 2, my + mh + 44);
  ctx.fillText(`Témoins : ${game.heard.size}/${Object.keys(SUSPECTS).length}`,
               x0 + w / 2, my + mh + 60);
  ctx.textAlign = "left";
}

function drawStarGlow(g, cx, cy, t, r) {
  const pulse = 0.6 + 0.4 * Math.sin(t / 350);
  const grad = g.createRadialGradient(cx, cy, 0, cx, cy, r);
  grad.addColorStop(0, `rgba(255,225,130,${0.5 * pulse})`);
  grad.addColorStop(1, "rgba(255,225,130,0)");
  g.fillStyle = grad;
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = `rgba(255,240,180,${0.8 * pulse})`;
  g.lineWidth = 1.2;
  const l = 5 + 3 * pulse;
  g.beginPath();
  g.moveTo(cx - l, cy); g.lineTo(cx + l, cy);
  g.moveTo(cx, cy - l); g.lineTo(cx, cy + l);
  g.stroke();
  g.lineWidth = 1;
}

function drawTwinkles(g, t) {
  g.globalCompositeOperation = "lighter";
  if (game.floor === 0) {
    // étoiles scintillantes au sommet des sapins (salon + jardin)
    drawStarGlow(g, 10.6 * TILE, 12.4 * TILE - 10 - 92 * 0.9, t, 16);   // sapin de la salle a manger
    drawStarGlow(g, 27.5 * TILE, 4 * TILE - 10 - 76 * 0.9, t, 12);      // sapin de la cour
    drawStarGlow(g, 2.5 * TILE, 23 * TILE - 10 - 70 * 0.9, t, 12);      // jardin sud
    drawStarGlow(g, 26.5 * TILE, 24 * TILE - 10 - 60 * 0.9, t, 12);     // jardin sud
  }
  // halos colorés autour des ampoules des guirlandes — chenillard animé
  for (const gar of GARLANDS) {
    if (gar.floor !== game.floor) continue;
    const n = gar.pts.length;
    gar.pts.forEach(([x, y], i) => {
      const phase = ((i - Math.floor(t / 280)) % 3 + 3) % 3;
      const bx = x * TILE + 16, by = y * TILE + 10;
      if (phase === 0) {
        const col = BULB_COLORS[i % BULB_COLORS.length];
        const r = 9 + 2 * Math.sin(t / 200 + i);
        const grad = g.createRadialGradient(bx, by, 0, bx, by, r);
        grad.addColorStop(0, hexA(col, 0.55));
        grad.addColorStop(1, hexA(col, 0));
        g.fillStyle = grad;
        g.beginPath(); g.arc(bx, by, r, 0, Math.PI * 2); g.fill();
      } else if (phase === 1) {
        const col = BULB_COLORS[(i + 1) % BULB_COLORS.length];
        const r = 5;
        const grad = g.createRadialGradient(bx, by, 0, bx, by, r);
        grad.addColorStop(0, hexA(col, 0.3));
        grad.addColorStop(1, hexA(col, 0));
        g.fillStyle = grad;
        g.beginPath(); g.arc(bx, by, r, 0, Math.PI * 2); g.fill();
      }
    });
  }
  g.globalCompositeOperation = "source-over";
}

// ------------------------------------------------------------- éclairage

const lightCanvas = document.createElement("canvas");
lightCanvas.width = WIDTH;
lightCanvas.height = MAP_H * TILE;

function drawLighting(f, t, px, py) {
  const g = lightCanvas.getContext("2d");
  const lights = LIGHTS_F[f];
  g.globalCompositeOperation = "source-over";
  g.clearRect(0, 0, WIDTH, MAP_H * TILE);
  // obscurite en deux tons : dense vers le plafond, plus douce vers le bas
  const dk = g.createLinearGradient(0, 0, 0, MAP_H * TILE);
  if (f === 0) { dk.addColorStop(0, "rgba(5,7,22,0.56)"); dk.addColorStop(1, "rgba(6,8,24,0.42)"); }
  else { dk.addColorStop(0, "rgba(7,5,18,0.62)"); dk.addColorStop(1, "rgba(8,6,20,0.46)"); }
  g.fillStyle = dk;
  g.fillRect(0, 0, WIDTH, MAP_H * TILE);

  g.globalCompositeOperation = "destination-out";
  const hole = (x, y, r, strength) => {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(255,255,255,${strength})`);
    grad.addColorStop(0.6, `rgba(255,255,255,${strength * 0.55})`);
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  for (const L of lights) {
    const r = L.r * (1 + 0.07 * Math.sin(t / 100 + L.phase));
    hole(L.pos[0], L.pos[1], r, 0.95);
  }
  hole(px, py, 150, 0.95);
  hole(px, py, 260, 0.35);

  ctx.drawImage(lightCanvas, 0, 0);

  // halos colories : feu incandescent, guirlande doree, clair de lune froid
  ctx.globalCompositeOperation = "lighter";
  for (const L of lights) {
    const r = L.r * (1 + 0.07 * Math.sin(t / 100 + L.phase));
    const col = L.warm >= 0.7 ? "255,140,50" : L.warm >= 0.4 ? "255,185,85" : "170,205,255";
    const grad = ctx.createRadialGradient(L.pos[0], L.pos[1], 0, L.pos[0], L.pos[1], r * 0.7);
    grad.addColorStop(0, `rgba(${col},${0.06 + 0.16 * L.warm})`);
    grad.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(L.pos[0], L.pos[1], r * 0.7, 0, Math.PI * 2);
    ctx.fill();
    if (L.warm >= 0.7) { // coeur incandescent des lampes tres chaudes
      const core = ctx.createRadialGradient(L.pos[0], L.pos[1], 0, L.pos[0], L.pos[1], r * 0.24);
      core.addColorStop(0, "rgba(255,210,130,0.22)");
      core.addColorStop(1, "rgba(255,210,130,0)");
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(L.pos[0], L.pos[1], r * 0.24, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // halo chaud de la torche du joueur
  const ph = ctx.createRadialGradient(px, py, 0, px, py, 150);
  ph.addColorStop(0, "rgba(255,200,120,0.13)");
  ph.addColorStop(1, "rgba(255,200,120,0)");
  ctx.fillStyle = ph;
  ctx.beginPath();
  ctx.arc(px, py, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
}

// vignette + grain pre-rendus une seule fois (post-FX gratuits a l'image)
const vignetteCanvas = document.createElement("canvas");
vignetteCanvas.width = VIEW_W;
vignetteCanvas.height = VIEW_H;
(function buildVignette() {
  const g = vignetteCanvas.getContext("2d");
  const grad = g.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.3, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.75);
  grad.addColorStop(0, "rgba(5,5,15,0)");
  grad.addColorStop(1, "rgba(5,5,15,0.45)");
  g.fillStyle = grad;
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  // fin grain de "peinture"
  for (let i = 0; i < 2400; i++) {
    g.fillStyle = i % 2 ? "rgba(255,220,170,0.014)" : "rgba(10,8,24,0.018)";
    g.fillRect(Math.random() * VIEW_W, Math.random() * VIEW_H, 1.4, 1.4);
  }
})();

function drawVignette() {
  ctx.drawImage(vignetteCanvas, 0, 0, VIEW_W, VIEW_H);
  // tres leger voile chaud, comme un interieur eclaire a la bougie
  ctx.fillStyle = "rgba(255,175,90,0.028)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawCharacter(g, cx, cy, look, facing, lunge) {
  lunge = lunge || 0;
  const eo = facing * 1.5;
  // ombre portee douce (gradient radial)
  const sh = g.createRadialGradient(cx, cy + 10, 1, cx, cy + 10, 13);
  sh.addColorStop(0, "rgba(0,0,0,0.42)");
  sh.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = sh;
  g.beginPath();
  g.ellipse(cx, cy + 10, 13, 5.5, 0, 0, Math.PI * 2);
  g.fill();

  // corps : degrade de tissu + contour
  const bgd = g.createLinearGradient(cx - 9, cy - 8, cx + 9, cy + 8);
  bgd.addColorStop(0, shade(look.body, 1.15));
  bgd.addColorStop(0.55, look.body);
  bgd.addColorStop(1, shade(look.body, 0.68));
  g.fillStyle = bgd;
  g.beginPath();
  g.roundRect(cx - 9, cy - 8, 18, 16, 5);
  g.fill();
  g.strokeStyle = "rgba(15,10,20,0.55)";
  g.lineWidth = 1.2;
  g.stroke();
  g.lineWidth = 1;
  if (look.scarf) { // echarpe (Louis)
    g.fillStyle = look.scarf;
    g.fillRect(cx - 9, cy - 4, 18, 3);
    g.fillStyle = shade(look.scarf, 0.8);
    g.fillRect(cx + 6, cy - 2, 4, 6);
  }

  // tete : modele du visage
  const skg = g.createRadialGradient(cx - 2, cy - 16, 1, cx, cy - 14, 8);
  skg.addColorStop(0, shade(look.skin, 1.08));
  skg.addColorStop(1, shade(look.skin, 0.88));
  g.fillStyle = skg;
  g.beginPath();
  g.arc(cx, cy - 14, 7, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "rgba(15,10,20,0.4)";
  g.stroke();

  g.fillStyle = look.hair;
  if (look.bald) { // tres peu de cheveux : deux petits touffs
    g.fillRect(cx - 7, cy - 16, 2, 3);
    g.fillRect(cx + 5, cy - 16, 2, 3);
  } else {
    g.beginPath();
    g.arc(cx, cy - 16, 7, Math.PI * 0.95, Math.PI * 2.05);
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.10)"; // reflet des cheveux
    g.beginPath();
    g.arc(cx - 2, cy - 18, 3.5, Math.PI, Math.PI * 1.9);
    g.fill();
  }

  if (look.hat) {
    g.fillStyle = look.hat;
    g.beginPath();
    g.ellipse(cx, cy - 19, 10, 3.5, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.arc(cx, cy - 21, 6, Math.PI, 0);
    g.fill();
    g.fillStyle = "rgba(245,245,240,0.9)"; // pompon du bonnet
    g.beginPath();
    g.arc(cx, cy - 27, 2.4, 0, Math.PI * 2);
    g.fill();
  }

  // joues + yeux + bouche
  g.fillStyle = "rgba(226,120,100,0.28)";
  g.beginPath();
  g.arc(cx - 4.6 + eo * 0.5, cy - 11.5, 1.7, 0, Math.PI * 2);
  g.arc(cx + 4.6 + eo * 0.5, cy - 11.5, 1.7, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#1a1a1a";
  g.beginPath();
  g.arc(cx - 2.5 + eo, cy - 14, 1.2, 0, Math.PI * 2);
  g.arc(cx + 2.5 + eo, cy - 14, 1.2, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "rgba(255,255,255,0.85)"; // reflet dans les yeux
  g.fillRect(cx - 3 + eo, cy - 15, 1, 1);
  g.fillRect(cx + 2 + eo, cy - 15, 1, 1);
  g.strokeStyle = "rgba(90,50,40,0.7)";
  g.beginPath();
  g.arc(cx + eo * 0.5, cy - 11.5, 2, 0.15 * Math.PI, 0.85 * Math.PI);
  g.stroke();
  if (look.glasses) { // lunettes rondes (Louis)
    g.strokeStyle = "#151515";
    g.beginPath();
    g.arc(cx - 2.5 + eo, cy - 14, 2.7, 0, Math.PI * 2);
    g.moveTo(cx + 2.5 + eo, cy - 14);
    g.arc(cx + 2.5 + eo, cy - 14, 2.7, 0, Math.PI * 2);
    g.stroke();
  }
  if (look.wand) { // baguette magique (Louis)
    g.strokeStyle = "#4a3018";
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx + 6, cy + 4); g.lineTo(cx + 13, cy - 7); g.stroke();
    g.lineWidth = 1;
    g.fillStyle = "rgba(250,230,140,0.95)";
    g.beginPath(); g.arc(cx + 14, cy - 8, 1.6, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(250,230,140,0.6)";
    g.beginPath();
    g.moveTo(cx + 14, cy - 12); g.lineTo(cx + 14, cy - 5);
    g.moveTo(cx + 10, cy - 8); g.lineTo(cx + 18, cy - 8);
    g.stroke();
  }
  if (look.gun) { // mitraillette (Martin)
    g.fillStyle = "#3c3c44";
    g.fillRect(cx + 1, cy + 1, 13, 3);
    g.fillRect(cx - 4, cy + 1, 5, 4);
    g.fillRect(cx + 4, cy + 4, 3, 6);
    g.fillStyle = "#565660";
    g.fillRect(cx + 1, cy, 8, 1);
  }
  if (look.fleuret) { // fleuret (Edouard) - s'allonge pendant la fente
    const ext = 10 + lunge * 9;
    g.strokeStyle = "#c8c8d4";
    g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(cx + 6, cy + 1); g.lineTo(cx + 6 + ext, cy - 5 - lunge * 2); g.stroke();
    g.lineWidth = 1;
    g.fillStyle = "#8a8a96";
    g.beginPath(); g.arc(cx + 6, cy + 1, 2.6, 0, Math.PI * 2); g.fill();
  }
}

function drawPlayer(g, p, facing) {
  // manteau rouge de Noël + bonnet vert
  drawCharacter(g, p.x + 10, p.y + 10, { body: "#8a3030", hair: "#3a2a1a", skin: "#e8b98a", hat: "#2e5a34" }, facing);
  g.fillStyle = "#f0ede6";
  g.fillRect(p.x + 4, p.y + 2, 12, 2);
  g.fillStyle = "#caa04a";
  g.fillRect(p.x + 2, p.y + 4, 3, 2);
  g.fillRect(p.x + 15, p.y + 4, 3, 2);
}

function drawClueObject(g, key, cx, cy) {
  if (key === "seau") {
    g.fillStyle = "#55555e";
    g.fillRect(cx - 7, cy - 4, 14, 10);
    g.strokeStyle = "#77777f";
    g.beginPath();
    g.arc(cx, cy - 4, 7, Math.PI, 0);
    g.stroke();
    g.fillStyle = "#6ea0fa";
    g.fillRect(cx - 5, cy - 3, 10, 3);
  } else if (key === "traces") {
    g.fillStyle = "rgba(150,190,220,0.9)";
    for (const [dx, dy] of [[-6, -4], [4, -1], [-5, 3], [5, 5]]) {
      g.beginPath();
      g.ellipse(cx + dx, cy + dy, 3, 2, 0.5, 0, Math.PI * 2);
      g.fill();
    }
  } else if (key === "livre") {
    g.fillStyle = "#3a5a8a";
    g.fillRect(cx - 8, cy - 5, 16, 11);
    g.fillStyle = "#e8e2d2";
    g.fillRect(cx - 6, cy - 3, 12, 7);
    g.fillStyle = "#fad250";
    g.fillRect(cx + 2, cy - 3, 3, 7);
  } else if (key === "paillettes") {
    for (const [dx, dy] of [[-5, -3], [3, -5], [6, 2], [-2, 5], [1, 0]]) {
      g.fillStyle = "rgba(250,210,80,0.95)";
      g.beginPath();
      g.arc(cx + dx, cy + dy, 1.6, 0, Math.PI * 2);
      g.fill();
    }
  } else if (key === "aquarium") {
    g.fillStyle = "#c8a86a";
    g.fillRect(cx - 10, cy - 6, 20, 13);
    g.fillStyle = "#e8e2d2";
    g.fillRect(cx - 8, cy - 4, 16, 9);
    g.fillStyle = "#6ea0fa";
    g.fillRect(cx - 8, cy - 4, 16, 3);
    g.strokeStyle = "rgba(60,50,30,0.7)";
    g.strokeRect(cx - 10, cy - 6, 20, 13);
  }
}

function drawClue(g, key, t) {
  const data = CLUES[key];
  if (data.decor) return; // l'étang est dessiné dans le décor
  const cx = data.pos[0] * TILE + 16, cy = data.pos[1] * TILE + 16;
  const pulse = 0.5 + 0.5 * Math.sin(t / 300);
  g.fillStyle = `rgba(250,210,80,${0.12 + 0.1 * pulse})`;
  g.beginPath();
  g.arc(cx, cy, 22 + 4 * pulse, 0, Math.PI * 2);
  g.fill();
  drawClueObject(g, key, cx, cy);
  const sy = cy - 18 - 4 * Math.sin(t / 250);
  g.fillStyle = `rgba(255,240,180,${0.5 + 0.5 * pulse})`;
  g.beginPath();
  g.arc(cx + 10, sy, 1.8, 0, Math.PI * 2);
  g.fill();
}

function drawFish(g, t) {
  // l'aquarium, déniché SOUS la grande table du grenier (une fois fouillé)
  if (game.floor !== 2 || !game.fishFound) return;
  const cx = TABLE.x, cy = TABLE.y + 16;
  g.fillStyle = "rgba(150,200,220,0.85)";
  g.fillRect(cx - 26, cy - 8, 52, 22);
  g.fillStyle = "#a08a5a";
  g.fillRect(cx - 26, cy + 8, 52, 6);
  g.strokeStyle = "#bcd8e8";
  g.lineWidth = 2;
  g.strokeRect(cx - 26, cy - 8, 52, 22);
  g.lineWidth = 1;
  const cols = ["#e65a5a", "#f0a046", "#fad250", "#78dc78", "#6ea0fa", "#be78e6"];
  for (let i = 0; i < 6; i++) {
    const fx = cx - 20 + ((Math.sin(t / 900 + i * 1.7) * 0.5 + 0.5) * 40);
    const fy = cy + 2 + Math.sin(t / 700 + i * 2.3) * 5;
    const dir = Math.cos(t / 900 + i * 1.7) > 0 ? 1 : -1;
    g.fillStyle = cols[i];
    g.beginPath();
    g.ellipse(fx, fy, 4.5, 2.6, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(fx - 4 * dir, fy);
    g.lineTo(fx - 8 * dir, fy - 3);
    g.lineTo(fx - 8 * dir, fy + 3);
    g.closePath();
    g.fill();
  }
  // bulles
  g.fillStyle = "rgba(220,240,250,0.6)";
  for (let i = 0; i < 3; i++) {
    const by = cy + 12 - ((t / 30 + i * 14) % 18);
    g.beginPath();
    g.arc(cx + 10 - i * 9, by, 1.6, 0, Math.PI * 2);
    g.fill();
  }
}

const flakes = [];
for (let i = 0; i < 200; i++) {
  flakes.push({
    x: Math.random() * WIDTH,
    y: Math.random() * (MAP_H * TILE),
    spd: 0.4 + Math.random() * 0.9,
    drift: Math.random() * 2 * Math.PI,
    sz: 1 + Math.random() * 2,
  });
}

function drawSnow(g, t) {
  if (game.floor !== 0) return;
  const wind = Math.sin(t / 3000) * 0.5;
  for (const fl of flakes) {
    fl.y += fl.spd;
    fl.x += Math.sin(t / 700 + fl.drift) * 0.6 + wind;
    if (fl.y > MAP_H * TILE) { fl.y = -4; fl.x = Math.random() * WIDTH; }
    if (fl.x < 0) fl.x += WIDTH; else if (fl.x >= WIDTH) fl.x -= WIDTH;
    const tx = Math.floor(fl.x / TILE), ty = Math.floor(fl.y / TILE);
    const zn = zoneNameAt(0, tx, ty);
    if (OUTSIDE[zn]) {
      g.fillStyle = fl.sz > 2 ? "rgba(245,250,255,0.75)" : "rgba(240,246,252,0.85)";
      g.beginPath();
      g.arc(fl.x, fl.y, fl.sz * 0.8, 0, Math.PI * 2);
      g.fill();
    }
  }
}

function drawGarlands(g, t) {
  for (const gar of GARLANDS) {
    if (gar.floor !== game.floor) continue;
    const pts = gar.pts;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      const ax = x1 * TILE + 16, ay = y1 * TILE + 10;
      const bx = x2 * TILE + 16, by = y2 * TILE + 10;
      g.strokeStyle = "rgba(60,50,30,0.8)";
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(ax, ay);
      g.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + 6, bx, by);
      g.stroke();
      g.fillStyle = BULB_COLORS[(i + Math.floor(t / 450)) % BULB_COLORS.length];
      g.beginPath();
      g.arc((ax + bx) / 2, (ay + by) / 2 + 6, 2.4, 0, Math.PI * 2);
      g.fill();
    }
    const last = pts[pts.length - 1];
    g.fillStyle = BULB_COLORS[(pts.length + Math.floor(t / 450)) % BULB_COLORS.length];
    g.beginPath();
    g.arc(last[0] * TILE + 16, last[1] * TILE + 10, 2.4, 0, Math.PI * 2);
    g.fill();
  }
  g.lineWidth = 1;
}

function drawFireAnim(g, t) {
  if (game.floor !== 0) return;
  const x = 9 * TILE + 14, y = 11 * TILE + 8;   // âtre de la cheminée (SAM ouest)
  const flames = [[-8, 10, "rgba(240,120,40,0.9)"], [0, 14, "rgba(250,180,60,0.9)"], [8, 9, "rgba(240,120,40,0.9)"]];
  for (let i = 0; i < flames.length; i++) {
    const [dx, h, color] = flames[i];
    const sway = 2 * Math.sin(t / 90 + i * 2);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x + dx - 4 + sway, y);
    g.lineTo(x + dx + 4 + sway, y);
    g.lineTo(x + dx + sway, y - h);
    g.closePath();
    g.fill();
  }
}

// bougies vacillantes sur les tables et près de la cheminée (v63)
function drawCandles(g, t) {
  const spots = [];
  if (game.floor === 0) {
    spots.push([11 * TILE + 8, 14 * TILE + 6, 14, 0],
               [13 * TILE + 24, 14 * TILE + 6, 14, 1.3],
               [8 * TILE + 20, 11 * TILE + 2, 10, 2.1],
               [16 * TILE + 4, 10 * TILE + 24, 16, 0.7],
               [17 * TILE + 28, 10 * TILE + 24, 16, 3.5]);
  } else if (game.floor === 1) {
    spots.push([13 * TILE + 16, 7 * TILE + 28, 12, 0.5],
               [12 * TILE + 4, 12 * TILE + 20, 10, 2.2]);
  } else if (game.floor === 2) {
    spots.push([10 * TILE + 20, 8 * TILE + 30, 12, 1.1],
               [15 * TILE + 8, 7 * TILE + 24, 14, 2.8]);
  }
  g.save();
  g.globalCompositeOperation = "lighter";
  for (const [cx, cy, h, ph] of spots) {
    const wob = Math.sin(t / 90 + cx * 0.01 + ph) * 1.5 + Math.sin(t / 43 + cy * 0.013 + ph) * 0.8;
    const fh = h * (0.85 + 0.3 * Math.sin(t / 77 + cx + ph));
    g.fillStyle = "#f5f0dc";
    g.fillRect(cx - 2, cy - h, 5, h);
    g.fillStyle = "#d2c8af";
    g.fillRect(cx - 2, cy - 2, 5, 2);
    g.fillStyle = "rgba(255,180,60,0.9)";
    g.beginPath(); g.ellipse(cx + wob, cy - h - fh / 2, 4, fh / 2 + 2, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "rgba(255,240,180,0.95)";
    g.beginPath(); g.ellipse(cx + wob, cy - h - fh * 0.3, 2, fh * 0.3 + 1, 0, 0, Math.PI * 2); g.fill();
    const gr = 14 + 4 * Math.sin(t / 110 + cx + ph);
    const grad = g.createRadialGradient(cx, cy - h, 0, cx, cy - h, gr);
    grad.addColorStop(0, "rgba(255,200,100,0.35)");
    grad.addColorStop(1, "rgba(255,200,100,0)");
    g.fillStyle = grad;
    g.beginPath(); g.arc(cx, cy - h, gr, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

// ------------------------------------------------------------- logique

const solidsF = FLOOR_WALLS.map((rects, f) => {
  const out = [];
  for (const [x, y, w, h] of rects) {
    for (let tx = x; tx < x + w; tx++) {
      for (let ty = y; ty < y + h; ty++) {
        if (!isDoorTileF(f, tx, ty)) out.push([tx * TILE, ty * TILE, TILE, TILE]);
      }
    }
  }
  return out;
});

const game = {
  player: { x: START[0] * TILE + 6, y: START[1] * TILE + 6, w: 20, h: 20, speed: 3.5 },
  floor: 0,
  stairLock: false,
  glow: 0,
  lastDy: 0,
  zoom: 0,
  showMap: false,
  cluesLeft: new Set(Object.keys(CLUES)),
  explored: [new Set(), new Set(), new Set()],
  journal: [],
  heard: new Set(),
  state: "title",
  introT: 0,
  banner: "Retrouvez les six petits poissons disparus ! Fouillez (E), interrogez, puis suivez les indices.",
  dialog: null,
  fishFound: false,
  giftsFound: new Set(),
  searched: new Set(),
  muted: false,
  stepT: 0,
  facing: 1,
  inCar: false,
  onSkis: false,
  room: null,
  roomFloor: 0,
  roomSwitch: 0,
  view: null,
};
try { if (typeof localStorage !== "undefined" && localStorage.getItem("noel-mute") === "1") game.muted = true; } catch (_) {}

// ------------------------------------------------- ecran-titre + intro BD

function startIntro() {
  const bp = document.getElementById("btnPlay");
  if (bp) bp.style.display = "none";
  const touch = document.getElementById("touch");
  if (touch) touch.style.display = "block";
  game.state = "intro";
  game.introT = 0;
  initAudio();
  setMusic("jingle"); // petit carillon à l'ouverture
}

function endIntro() {
  const bp = document.getElementById("btnPlay");
  if (bp) bp.style.display = "none";
  const touch = document.getElementById("touch");
  if (touch) touch.style.display = "block";
  // Cutscene : l'enqueteur arrive de lui-meme depuis l'exterieur (rue au nord)
  // et marche jusqu'a la cour, devant la porte d'entree.
  game.state = "arrival";
  game.introT = 0;
  game.floor = 0;
  game.player.x = START[0] * TILE + 6;
  game.player.y = -5 * TILE;
  game.cam = null;
  game.banner = "";
  game.stepT = 0;
  setMusicFloor(0);
}

function skipArrival() {
  if (game.state !== "arrival") return;
  game.player.x = START[0] * TILE + 6;
  game.player.y = START[1] * TILE + 6;
  game.state = "play";
  game.banner = "Retrouvez les six petits poissons disparus ! Fouillez (E), interrogez, puis suivez les indices.";
  setMusicFloor(game.floor);
}

function updateArrival() {
  const targetY = START[1] * TILE + 6;
  game.player.x = START[0] * TILE + 6;
  game.player.y += 2.4;
  game.facing = 1;
  game.stepT -= 1 / 60;
  if (game.stepT <= 0) { stepFx(); game.stepT = 0.27; }
  updateRoom();
  updateFx(1 / 60);
  if (game.player.y >= targetY) skipArrival();
}

// sprites de flocons a 6 branches pre-rendus (canvas 128 px, dessin x2 pour
// rester nets en Hi-DPI) ; affiches en 18/32/46 px selon la profondeur
let flakeSprites = null;
function buildFlakeSprites() {
  flakeSprites = [0, 1, 2].map(() => {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const cg = c.getContext("2d");
    cg.translate(64, 64);
    cg.strokeStyle = "#f0f6ff";
    cg.lineWidth = 7;
    cg.lineCap = "round";
    for (let a = 0; a < 6; a++) {
      const ang = (a * Math.PI) / 3;
      const dx = Math.cos(ang), dy = Math.sin(ang);
      cg.beginPath(); cg.moveTo(0, 0); cg.lineTo(dx * 44, dy * 44); cg.stroke();
      const bx = dx * 27, by = dy * 27;
      for (const sgn of [-1, 1]) {
        const ba = ang + sgn * Math.PI / 3.2;
        cg.beginPath(); cg.moveTo(bx, by);
        cg.lineTo(bx + Math.cos(ba) * 16, by + Math.sin(ba) * 16); cg.stroke();
      }
    }
    return c;
  });
}

function titleSky(g, t) {
  const sky = g.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, "#0a0e2a");
  sky.addColorStop(1, "#252c58");
  g.fillStyle = sky;
  g.fillRect(0, 0, WIDTH, HEIGHT);
  for (let i = 0; i < 70; i++) {
    const sx = (Math.sin(i * 57.3) * 0.5 + 0.5) * WIDTH;
    const sy = (Math.sin(i * 23.7) * 0.5 + 0.5) * HEIGHT;
    g.fillStyle = "rgba(255,255,240," + (0.25 + 0.5 * Math.abs(Math.sin(t / 700 + i))) + ")";
    g.fillRect(sx, sy, 2, 2);
  }
  g.fillStyle = "#f4ecd0";
  g.beginPath(); g.arc(WIDTH - 110, 90, 34, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#252c58";
  g.beginPath(); g.arc(WIDTH - 124, 80, 30, 0, Math.PI * 2); g.fill();
  // flocons : vrais flocons a 6 branches, gros, qui tournoient et se balancent
  // en descendant (chute lente + balancement horizontal + rotation)
  if (!flakeSprites) buildFlakeSprites();
  for (let i = 0; i < 64; i++) {
    const layer = i % 3;
    const fy = ((i * 197) % (HEIGHT + 60) + t * (0.022 + layer * 0.014)) % (HEIGHT + 60) - 30;
    const sway = Math.sin(t / 1900 + i * 1.7) * (26 + layer * 18);
    const fx = (((Math.sin(i * 91.7) * 0.5 + 0.5) * WIDTH + sway) % WIDTH + WIDTH) % WIDTH;
    const rot = (t / 2400) * (i % 2 ? 1 : -1) + i;
    const sz = 18 + layer * 14;
    g.save();
    g.globalAlpha = 0.4 + layer * 0.2;
    g.translate(fx, fy);
    g.rotate(rot);
    g.drawImage(flakeSprites[layer], -sz / 2, -sz / 2, sz, sz);
    g.restore();
  }
  g.globalAlpha = 1;
  // deux guirlandes festonnees (plus grandes : festons profonds, grosses ampoules)
  for (let row = 0; row < 2; row++) {
    const yBase = 26 + row * 64;
    const amp = 26 + row * 4;
    g.strokeStyle = "rgba(70,58,34,0.95)";
    g.lineWidth = 3;
    g.beginPath();
    for (let x = 0; x <= WIDTH; x += 8) {
      const y = yBase + Math.sin((x / WIDTH) * Math.PI * 4) * amp + row * 8;
      if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
    for (let i = 0; i <= 12; i++) {
      const x = (i / 12) * WIDTH;
      const y = yBase + Math.sin((x / WIDTH) * Math.PI * 4) * amp + row * 8 + 15;
      g.fillStyle = BULB_COLORS[(i + row * 2 + Math.floor(t / 450)) % BULB_COLORS.length];
      g.beginPath(); g.arc(x, y, 6.5, 0, Math.PI * 2); g.fill();
    }
  }
  g.lineWidth = 1;
}

let titleT0 = 0;
let titleBtnShown = false;
try {
  // Si le titre est déjà tombé dans CETTE session (ex. rechargement automatique
  // après une mise à jour), on ne le refait PAS tomber : on l'affiche directement.
  if (sessionStorage.getItem("noel-titre") === "1") { titleT0 = -1e12; titleBtnShown = true; }
} catch (e) {}
function drawTitle(t) {
  const g = ctx;
  if (!titleT0) titleT0 = t;
  const ft = (t - titleT0) / 1000;
  titleSky(g, t);
  g.textAlign = "center";
  // Version bien visible en haut de l'ecran-titre (verification des mises a jour)
  g.save();
  g.font = "bold 56px ui-monospace, Menlo, monospace";
  g.shadowColor = "rgba(250,210,80,0.9)";
  g.shadowBlur = 22;
  g.fillStyle = "#fad250";
  g.fillText(VERSION, WIDTH / 2, 84);
  g.restore();
  // Titre qui tombe du ciel, mot par mot, avec gravite, rebond et impact
  g.save();
  g.font = "bold 72px Georgia, 'Times New Roman', serif";
  g.textAlign = "center";
  const titleLines = [["3,", "rue", "Coli,"], ["le", "mystère"], ["de", "la", "nuit", "de", "Noël"]];
  const titleY = [HEIGHT / 2 - 240, HEIGHT / 2 - 160, HEIGHT / 2 - 80];
  let wordIdx = 0;
  for (let li = 0; li < titleLines.length; li++) {
    const words = titleLines[li];
    const spaceW = g.measureText(" ").width;
    const widths = words.map((w) => g.measureText(w).width);
    const totalW = widths.reduce((a, b) => a + b, 0) + spaceW * (words.length - 1);
    let wx = WIDTH / 2 - totalW / 2;
    for (let wi = 0; wi < words.length; wi++) {
      const cx = wx + widths[wi] / 2;
      const delay = 0.15 + wordIdx * 0.16;
      const dur = 0.5;
      const p = Math.min(1, Math.max(0, (ft - delay) / dur));
      if (p > 0) {
        const finalY = titleY[li];
        const sinceLand = ft - delay - dur;
        let y;
        if (sinceLand < 0) {
          y = finalY - (1 - p * p) * 640;
        } else {
          y = finalY - Math.abs(Math.sin(sinceLand * 15)) * 20 * Math.exp(-sinceLand * 7);
        }
        g.save();
        g.shadowColor = "rgba(250,210,80,0.65)";
        g.shadowBlur = 24;
        g.fillStyle = "#fad250";
        g.fillText(words[wi], cx, y);
        g.restore();
        // Fracas a l'impact : onde de choc + poussiere
        if (sinceLand >= 0 && sinceLand < 0.4) {
          const ip = sinceLand / 0.4;
          g.save();
          g.strokeStyle = "rgba(250,210,80," + ((1 - ip) * 0.85).toFixed(2) + ")";
          g.lineWidth = 5 * (1 - ip) + 1;
          g.beginPath();
          g.ellipse(cx, finalY + 10, 24 + ip * widths[wi] * 0.75, 7 + ip * 16, 0, 0, Math.PI * 2);
          g.stroke();
          g.fillStyle = "rgba(240,232,216," + ((1 - ip) * 0.7).toFixed(2) + ")";
          for (let d = 0; d < 6; d++) {
            const a = (d / 6) * Math.PI * 2;
            const dx = cx + Math.cos(a) * (20 + ip * 60);
            const dy = finalY + 6 + Math.sin(a) * (6 + ip * 20) - ip * 14;
            g.beginPath(); g.arc(dx, dy, 3 * (1 - ip) + 0.5, 0, Math.PI * 2); g.fill();
          }
          g.restore();
        }
      }
      wx += widths[wi] + spaceW;
      wordIdx++;
    }
  }
  g.restore();
  // Accroche en fondu apres la chute du titre (le « 3, rue Coli » est dans le titre)
  const subA = Math.min(1, Math.max(0, (ft - 2.4) / 0.6));
  if (subA > 0) {
    g.save();
    g.globalAlpha = subA;
    g.font = "italic 34px Georgia, serif";
    g.fillStyle = "#7ac8f0";
    g.fillText("Fouille, interroge les habitants,", WIDTH / 2, HEIGHT / 2 + 20);
    g.fillText("et méfie-toi des animaux farceurs !", WIDTH / 2, HEIGHT / 2 + 72);
    g.restore();
  }
  // Le bouton JOUER n'apparait qu'apres 4 secondes (laisser le titre tomber).
  // Déjà tombé dans cette session (rechargement) : affiché tout de suite.
  if (titleBtnShown || ft >= 4) {
    if (!titleBtnShown) {
      titleBtnShown = true;
      try { sessionStorage.setItem("noel-titre", "1"); } catch (e) {}
    }
    const bp = document.getElementById("btnPlay");
    if (bp && bp.style.display !== "block") bp.style.display = "block";
  }
  titleCritters(g, t);
  g.font = "bold 22px ui-monospace, Menlo, monospace";
  g.fillStyle = "#8a84a0";
  g.textAlign = "right";
  g.fillText(VERSION, WIDTH - 16, HEIGHT - 16);
  g.textAlign = "left";
  g.lineWidth = 1;
}

// Les trois animaux farceurs se baladent sur l'ecran-titre :
// Moustache traverse, la souris file en sens inverse, l'araignee
// descend le long de son fil.
function titleCritters(g, t) {
  // ---- l'araignee pend a son fil (legere balancoire) ----
  const spx = WIDTH * 0.24, sTop = 116;
  const spy = sTop + 78 + Math.sin(t / 620) * 26;
  g.save(); g.translate(spx, sTop); g.scale(1.5, 1.5); g.translate(-spx, -sTop);
  g.strokeStyle = "rgba(230,236,246,0.5)"; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(spx, sTop); g.lineTo(spx, spy - 10); g.stroke();
  g.strokeStyle = "#1c1822"; g.lineWidth = 2.5;
  for (let l = 0; l < 4; l++) {
    const wig = Math.sin(t / 260 + l * 1.4) * 5;
    const ly = spy - 10 + l * 7;
    g.beginPath(); g.moveTo(spx, spy);
    g.lineTo(spx - (18 + l * 2), ly + wig * 0.5); g.stroke();
    g.beginPath(); g.moveTo(spx, spy);
    g.lineTo(spx + (18 + l * 2), ly + wig * 0.5); g.stroke();
  }
  g.fillStyle = "#1c1822";
  g.beginPath(); g.ellipse(spx, spy, 13, 10, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(spx, spy - 11, 7, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#e8e4f0";
  g.beginPath(); g.arc(spx - 2.5, spy - 12, 1.6, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(spx + 2.5, spy - 12, 1.6, 0, Math.PI * 2); g.fill();
  g.restore();

  // ---- Moustache le chat traverse (gauche -> droite) ----
  const catX = ((t * 0.045) % (WIDTH + 360)) - 180;
  const catY = HEIGHT - 92 + Math.sin(t / 110) * 2;
  g.save(); g.translate(catX, catY); g.scale(1.5, 1.5); g.translate(-catX, -catY);
  g.strokeStyle = "#3a3340"; g.lineWidth = 5; g.lineCap = "round";
  g.beginPath(); g.moveTo(catX - 22, catY - 4);
  g.quadraticCurveTo(catX - 42, catY - 10 + Math.sin(t / 200) * 8, catX - 48, catY - 26);
  g.stroke();
  g.fillStyle = "#3a3340";
  for (let l = 0; l < 4; l++) {
    const lx = catX - 14 + l * 11, ph = Math.sin(t / 90 + l * 1.6) * 3;
    g.fillRect(lx, catY + 6 + ph * 0.4, 4, 12);
  }
  g.beginPath(); g.ellipse(catX, catY, 22, 12, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(catX + 20, catY - 10, 10, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(catX + 12, catY - 17); g.lineTo(catX + 14, catY - 28); g.lineTo(catX + 20, catY - 19); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(catX + 22, catY - 20); g.lineTo(catX + 27, catY - 29); g.lineTo(catX + 29, catY - 18); g.closePath(); g.fill();
  g.fillStyle = "#b8e07a";
  g.beginPath(); g.arc(catX + 17, catY - 11, 2.2, 0, Math.PI * 2); g.arc(catX + 24, catY - 11, 2.2, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#2a2530";
  g.beginPath(); g.ellipse(catX - 6, catY - 4, 3, 5, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(catX + 4, catY - 3, 3, 5, 0, 0, Math.PI * 2); g.fill();
  g.lineCap = "butt";
  g.restore();

  // ---- la souris file en sens inverse (droite -> gauche) ----
  const mX = WIDTH - (((t * 0.08) % (WIDTH + 280)) - 140);
  const mY = HEIGHT - 64 + Math.sin(t / 80) * 1.5;
  g.save(); g.translate(mX, mY); g.scale(1.5, 1.5); g.translate(-mX, -mY);
  g.strokeStyle = "#8d8598"; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(mX + 10, mY + 1);
  g.quadraticCurveTo(mX + 24, mY - 4 + Math.sin(t / 150) * 5, mX + 34, mY + 4); g.stroke();
  g.fillStyle = "#8d8598";
  g.beginPath(); g.ellipse(mX, mY, 12, 7, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(mX - 10, mY - 2, 5, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(mX - 12, mY - 7, 3.4, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#e8a0a8";
  g.beginPath(); g.arc(mX - 13, mY - 7, 1.6, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#201c26";
  g.beginPath(); g.arc(mX - 13, mY - 3, 1.4, 0, Math.PI * 2); g.fill();
  g.restore();
}

function introPanel(g, page, t) {
  const pt = game.introT - page * 2.4;
  const k = Math.min(1, Math.max(0, pt / 0.45));
  const ease = 1 - Math.pow(1 - k, 4);
  const dir = page % 2 === 0 ? -1 : 1;
  // Panneau qui arrive en trombe, alternativement de gauche et de droite
  const offX = (1 - ease) * dir * WIDTH * 1.25;
  const rot = (1 - ease) * dir * 0.4 + [-0.03, 0.025, -0.02][page];
  const scale = 0.55 + 0.45 * ease + Math.sin(k * Math.PI) * 0.07;
  // Lignes de vitesse BD derriere le panneau pendant son arrivee
  if (k > 0 && k < 1) {
    g.save();
    g.strokeStyle = "rgba(245,241,230," + (0.5 * (1 - k)).toFixed(2) + ")";
    g.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const ly = HEIGHT / 2 - 220 + i * 34;
      const len = 120 + ((i * 97) % 160);
      const lx = dir < 0 ? WIDTH - (1 - k) * WIDTH * 0.4 - (i % 3) * 60 : (1 - k) * WIDTH * 0.4 + (i % 3) * 60;
      g.beginPath();
      g.moveTo(dir < 0 ? lx : lx - len, ly);
      g.lineTo(dir < 0 ? lx + len : lx, ly);
      g.stroke();
    }
    g.restore();
  }
  // Tremblement d'impact a l'arrivee du panneau
  const sinceLand = pt - 0.45;
  const shake = sinceLand > 0 && sinceLand < 0.35 ? Math.sin(sinceLand * 90) * 10 * Math.exp(-sinceLand * 9) : 0;
  g.save();
  g.translate(WIDTH / 2 + offX + shake, HEIGHT / 2 - 10 + shake * 0.6);
  g.rotate(rot);
  g.scale(scale, scale);
  g.fillStyle = "#0a0a0a";
  g.fillRect(-326, -216, 652, 432);
  g.fillStyle = "#f5f1e6";
  g.fillRect(-316, -206, 632, 412);
  g.strokeStyle = "#151515";
  g.lineWidth = 6;
  g.strokeRect(-316, -206, 632, 412);
  // trame BD (halftone) dans le coin
  for (let i = 0; i < 10; i++) {
    for (let j = 0; j < 8; j++) {
      g.fillStyle = "rgba(21,21,21,0.14)";
      g.beginPath();
      g.arc(-296 + i * 12, -186 + j * 12, 2.2, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.textAlign = "center";
  const cx = 0;
  if (page === 0) {
    g.textAlign = "center";
    g.font = "bold 36px Georgia, serif";
    g.fillStyle = "#444";
    g.fillText("Nuit de Noël…", cx, -160);
    g.font = "bold 82px Georgia, serif";
    g.fillStyle = "#151515";
    g.fillText("3, rue Coli", cx, -76);
    // --- maison détaillée ---
    const hx = cx, hy = 34;
    // corps en briques
    g.fillStyle = "#8a4a3a"; g.fillRect(hx - 118, hy - 18, 236, 112);
    g.strokeStyle = "rgba(60,30,20,0.35)"; g.lineWidth = 1;
    for (let yy = hy - 18; yy < hy + 94; yy += 14) { g.beginPath(); g.moveTo(hx - 118, yy); g.lineTo(hx + 118, yy); g.stroke(); }
    // toit + neige dessus
    g.fillStyle = "#3a2a3a";
    g.beginPath(); g.moveTo(hx - 138, hy - 18); g.lineTo(hx, hy - 92); g.lineTo(hx + 138, hy - 18); g.closePath(); g.fill();
    g.fillStyle = "#f4f8ff";
    g.beginPath(); g.moveTo(hx - 138, hy - 18); g.lineTo(hx, hy - 92); g.lineTo(hx + 138, hy - 18);
    g.lineTo(hx + 124, hy - 18); g.lineTo(hx, hy - 80); g.lineTo(hx - 124, hy - 18); g.closePath(); g.fill();
    // cheminée + fumée
    g.fillStyle = "#6a3a2a"; g.fillRect(hx + 58, hy - 88, 20, 38);
    g.fillStyle = "rgba(220,220,230,0.55)";
    for (let s = 0; s < 3; s++) { g.beginPath(); g.arc(hx + 68 + Math.sin(t / 500 + s) * 6, hy - 96 - s * 13, 5 + s * 2, 0, Math.PI * 2); g.fill(); }
    // deux fenêtres lumineuses avec halo
    for (const wx of [hx - 80, hx + 46]) {
      g.fillStyle = "rgba(250,210,80,0.20)"; g.beginPath(); g.arc(wx + 17, hy + 22, 30, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#fad250"; g.fillRect(wx, hy + 6, 34, 34);
      g.strokeStyle = "#151515"; g.lineWidth = 3; g.strokeRect(wx, hy + 6, 34, 34);
      g.beginPath(); g.moveTo(wx + 17, hy + 6); g.lineTo(wx + 17, hy + 40); g.moveTo(wx, hy + 23); g.lineTo(wx + 34, hy + 23); g.stroke();
    }
    g.lineWidth = 1;
    // porte + couronne de Noël
    g.fillStyle = "#5a3a1e"; g.fillRect(hx - 17, hy + 42, 34, 52);
    g.strokeStyle = "#151515"; g.lineWidth = 3; g.strokeRect(hx - 17, hy + 42, 34, 52); g.lineWidth = 1;
    g.strokeStyle = "#2e6e3c"; g.lineWidth = 4; g.beginPath(); g.arc(hx, hy + 54, 8, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "#c0392b"; g.beginPath(); g.arc(hx, hy + 62, 3, 0, Math.PI * 2); g.fill(); g.lineWidth = 1;
    // sapin à gauche
    g.fillStyle = "#1a4a28";
    for (let l = 0; l < 3; l++) { g.beginPath(); g.moveTo(hx - 150, hy + 96 - l * 20); g.lineTo(hx - 176, hy + 96 - l * 20); g.lineTo(hx - 163, hy + 74 - l * 20); g.closePath(); g.fill(); }
    g.fillStyle = "#fad250"; g.beginPath(); g.arc(hx - 163, hy + 50, 4, 0, Math.PI * 2); g.fill();
    // sol enneigé
    g.fillStyle = "#eef4ff"; g.fillRect(hx - 210, hy + 94, 420, 12);
    g.font = "bold 30px Georgia, serif"; g.fillStyle = "#444";
    g.fillText("Une veille de Noël bien tranquille…", cx, 186);
  } else if (page === 1) {
    // burst BD "!!!" plus grand et plus contrasté
    g.save();
    g.translate(cx, -116);
    g.fillStyle = "#e65a5a";
    g.beginPath();
    for (let i = 0; i < 20; i++) {
      const r = i % 2 ? 50 : 104, a = (i * Math.PI) / 10;
      g[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath(); g.fill();
    g.strokeStyle = "#151515"; g.lineWidth = 4; g.stroke();
    g.font = "bold 74px Georgia, serif"; g.fillStyle = "#ffffff";
    g.fillText("!!!", 0, 24);
    g.restore(); g.lineWidth = 1;
    g.textAlign = "center";
    g.font = "bold 60px Georgia, serif"; g.fillStyle = "#151515";
    g.fillText("Terrible nouvelle !", cx, 14);
    g.font = "bold 42px Georgia, serif"; g.fillStyle = "#b3372f";
    g.fillText("Les six petits poissons", cx, 62);
    g.fillText("ont disparu !", cx, 108);
    // aquarium vide détaillé : verre, reflet, bulles, "?"
    const ax = cx - 92, ay = 132, aw = 184, ah = 60;
    g.fillStyle = "rgba(140,190,240,0.22)"; g.fillRect(ax, ay, aw, ah);
    g.strokeStyle = "#5a86b8"; g.lineWidth = 5; g.strokeRect(ax, ay, aw, ah);
    // reflet sur le verre
    g.fillStyle = "rgba(255,255,255,0.35)";
    g.beginPath(); g.moveTo(ax + 8, ay + 4); g.lineTo(ax + 34, ay + 4); g.lineTo(ax + 14, ay + ah - 4); g.lineTo(ax + 4, ay + ah - 4); g.closePath(); g.fill();
    // quelques bulles qui montent
    g.strokeStyle = "rgba(255,255,255,0.7)"; g.lineWidth = 1.5;
    for (let b = 0; b < 4; b++) { g.beginPath(); g.arc(ax + 120 + b * 12, ay + ah - 12 - ((t / 8 + b * 20) % 40), 2 + (b % 2), 0, Math.PI * 2); g.stroke(); }
    g.lineWidth = 1;
    // "?" au-dessus
    g.font = "bold 40px Georgia, serif"; g.fillStyle = "#151515";
    g.fillText("?", cx, ay - 8);
  } else {
    g.textAlign = "center";
    g.font = "bold 60px Georgia, serif"; g.fillStyle = "#151515";
    g.fillText("Menez l'enquête !", cx, -134);
    g.font = "bold 32px Georgia, serif"; g.fillStyle = "#333";
    g.fillText("Fouillez (E), interrogez les habitants,", cx, -66);
    g.fillText("recoupez les indices… et découvrez", cx, -26);
    g.fillText("où les six poissons se cachent !", cx, 14);
    g.fillStyle = "#b3372f";
    g.fillText("Et méfiez-vous des animaux farceurs !", cx, 62);
    // traces de pas dans la neige + grosse loupe dessus
    g.fillStyle = "rgba(90,110,140,0.55)";
    for (let f = 0; f < 5; f++) {
      g.beginPath(); g.ellipse(cx - 150 + f * 26, 150 - f * 8, 7, 4, -0.4, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(cx - 138 + f * 26, 158 - f * 8, 7, 4, -0.4, 0, Math.PI * 2); g.fill();
    }
    // loupe (cercle + manche) grossissant une empreinte
    const lx = cx + 120, ly = 128;
    g.fillStyle = "rgba(180,220,255,0.30)";
    g.beginPath(); g.arc(lx, ly, 46, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#151515"; g.lineWidth = 9;
    g.beginPath(); g.arc(lx, ly, 46, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(lx + 33, ly + 33); g.lineTo(lx + 74, ly + 74); g.stroke();
    g.lineWidth = 1;
    // empreinte grossie dans la loupe
    g.fillStyle = "rgba(90,110,140,0.8)";
    g.beginPath(); g.ellipse(lx, ly, 12, 7, -0.4, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#b3372f"; g.font = "bold 34px Georgia, serif";
    g.fillText("?", lx + 62, ly - 40);
  }
  g.restore();
  g.textAlign = "center";
  g.font = "14px ui-monospace, Menlo, monospace";
  g.fillStyle = "#8a84a0";
  g.fillText("Touchez l'écran pour continuer", WIDTH / 2, HEIGHT - 24);
  for (let i = 0; i < 3; i++) {
    g.fillStyle = i === page ? "#fad250" : "#4a4a5e";
    g.beginPath();
    g.arc(WIDTH / 2 - 20 + i * 20, HEIGHT - 46, 4, 0, Math.PI * 2);
    g.fill();
  }
  g.textAlign = "left";
}

function drawIntro(t) {
  titleSky(ctx, t);
  const page = Math.min(2, Math.floor(game.introT / 2.4));
  introPanel(ctx, page, t);
  // Version visible aussi sur l'intro
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "bold 40px ui-monospace, Menlo, monospace";
  ctx.shadowColor = "rgba(250,210,80,0.9)";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#fad250";
  ctx.fillText(VERSION, WIDTH / 2, 64);
  ctx.restore();
}

function reset() {
  game.player.x = START[0] * TILE + 6;
  game.player.y = START[1] * TILE + 6;
  game.floor = 0;
  game.stairLock = false;
  game.lastDy = 0;
  game.cluesLeft = new Set(Object.keys(CLUES));
  game.explored = [new Set(), new Set(), new Set()];
  game.giftsFound = new Set();
  game.stepT = 0;
  setMusicFloor(game.floor);
  resetCritters();
  plat.introT = 0; plat.winT = 0; plat.level = 1; plat.checkpoint = false;
  ark.introT = 0; ark.winT = 0; ark.level = 1;
  inv.introT = 0; inv.winT = 0; inv.level = 1; INV_ACTIVE = INV; INV_BONUS_ACTIVE = INV_BONUS;
  game.journal = [];
  game.heard = new Set();
  game.state = "play";
  game.banner = "Retrouvez les six petits poissons disparus ! Fouillez (E), interrogez, puis suivez les indices.";
  game.dialog = null;
  game.fishFound = false;
  game.searched = new Set();
  game.facing = 1;
  game.inCar = false; game.onSkis = false;
  CAR.x = CAR.homeX; CAR.y = CAR.homeY; CAR.angle = CAR.homeAngle; CAR.speed = 0;
  SKIS.x = SKIS.homeX; SKIS.y = SKIS.homeY; SKIS.angle = SKIS.homeAngle;
  SKIS.vx = 0; SKIS.vy = 0; SKIS.speed = 0; SKIS.lastSound = 0; SKIS.trackT = 0; SKIS.tracks = [];
  engineStop(); skiSilence();
  resetShows(Date.now() / 1000);
  game.room = null;
  game.roomFloor = 0;
  game.roomSwitch = 0;
  game.zoom = 0;
  game.showMap = false;
  game.cam = null;
  game.glow = 0;
  game.introT = 0;
  pressed.clear();
  touchHeld.clear();
  joy.on = false;
  joyClear();
  FX.length = 0;
  pac.introT = 0; pac.winT = 0; pac.power = 0; pac.powerUps = []; pac.catFreeze = 0; pac.score = 0;
  mem.cards = []; mem.sel = []; mem.moves = 0; mem.lock = 0; mem.introT = 0; mem.winT = 0; mem.preview = 0; mem.elapsed = 0;
  snow = null;
  cuisine.line1.pos = 0; cuisine.line2.pos = 0.15; cuisine.step = 0;
  cuisine.score = 0; cuisine.misses = 0; cuisine.stars = []; cuisine.snowmen = [];
  cuisine.introT = 0; cuisine.winT = 0;
  updateRoom();
}

function playerRect() {
  return { x: game.player.x, y: game.player.y, w: game.player.w, h: game.player.h };
}

// --------------------------------------------------- effets (bonus de fouille, neige, porte, escalier)
const FX = [];
function fxSpark(x, y, n, cols) {
  const cs = cols || ["#fad250", "#fff6d8", "#ffb84d"];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 20 + Math.random() * 70;
    const L = 0.55 + Math.random() * 0.4;
    FX.push({ k: "spark", x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20,
              life: L, max: L, r: 1.5 + Math.random() * 2, col: cs[i % cs.length] });
  }
}
function fxRing(x, y, col) { FX.push({ k: "ring", x, y, life: 0.5, max: 0.5, r: 6, col: col || "250,222,150" }); }
function fxPuff(x, y, col, n) {
  for (let i = 0; i < (n || 4); i++) {
    const L = 0.5 + Math.random() * 0.35;
    FX.push({ k: "puff", x: x + (Math.random() - 0.5) * 12, y: y + (Math.random() - 0.5) * 6,
              vx: (Math.random() - 0.5) * 24, vy: -8 - Math.random() * 16,
              life: L, max: L, r: 2.5 + Math.random() * 2.5, col: col || "235,240,250" });
  }
}
function fxSweep() {
  const cx = game.player.x + 10, cy = game.player.y + 10;
  fxRing(cx, cy, "150,200,255");
  for (let i = 0; i < 10; i++) {
    const L = 0.35 + Math.random() * 0.3;
    FX.push({ k: "spark", x: cx + game.facing * 8, y: cy - 4,
              vx: game.facing * (60 + Math.random() * 70), vy: -18 + Math.random() * 36,
              life: L, max: L, r: 1.5 + Math.random() * 1.5,
              col: i % 2 ? "#cfe6ff" : "#ffffff" });
  }
}
function updateFx(dt) {
  if (game.glow > 0) game.glow = Math.max(0, game.glow - 1.4 * dt);
  for (let i = FX.length - 1; i >= 0; i--) {
    const f = FX[i];
    f.life -= dt;
    if (f.life <= 0) { FX.splice(i, 1); continue; }
    if (f.k === "spark") { f.vy += 90 * dt; f.x += f.vx * dt; f.y += f.vy * dt; }
    else if (f.k === "puff") { f.vy -= 14 * dt; f.x += f.vx * dt; f.y += f.vy * dt; }
    else if (f.k === "ring") { f.r += 150 * dt; }
  }
}
function drawFx(g) {
  if (game.glow > 0) {
    const cx = game.player.x + 10, cy = game.player.y + 10;
    const gr = g.createRadialGradient(cx, cy, 4, cx, cy, 120);
    gr.addColorStop(0, "rgba(255,224,150," + (0.32 * game.glow).toFixed(3) + ")");
    gr.addColorStop(1, "rgba(255,224,150,0)");
    g.fillStyle = gr;
    g.fillRect(cx - 120, cy - 120, 240, 240);
  }
  for (const f of FX) {
    const a = Math.max(0, f.life / f.max);
    if (f.k === "ring") {
      g.strokeStyle = "rgba(" + f.col + "," + (0.7 * a).toFixed(3) + ")";
      g.lineWidth = 2.5;
      g.beginPath(); g.arc(f.x, f.y, f.r, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 1;
    } else {
      g.globalAlpha = a;
      g.fillStyle = f.col;
      g.beginPath(); g.arc(f.x, f.y, f.r, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1;
    }
  }
}
function stepFx() {
  const zn = zoneAt();
  if (zn === "Rue" || zn === "Cour" || zn === "Terrasse" || zn === "Jardin") {
    stepAlt = !stepAlt;
    noiseHit(0.12, 0.28, 0, stepAlt ? 340 : 260);
    fxPuff(game.player.x + 10, game.player.y + 18, "235,240,250", 3);
  } else sfxStep();
}
function intersects(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// ------------------------------------------------------- voiture de la cour (v73)
// Une petite voiture garée dans la cour : on monte avec E (?), on conduit vite
// mais UNIQUEMENT dans la cour (impossible d'entrer dans la maison), et on
// redescend avec E. Moteur, crissements de pneus au braquage, pouet pouet à
// la montée, phares allumés quand on est dedans. Ce n'est pas un mini-jeu :
// c'est une autre façon de se déplacer.
const COUR_PX = { x0: 8 * TILE, y0: 1 * TILE, x1: 20 * TILE, y1: 5 * TILE }; // 256,32 -> 640,160
const CAR = {
  x: 15 * TILE + 16, y: 1 * TILE + 16,        // garée côté rue, à droite de l'allée (496, 48)
  homeX: 15 * TILE + 16, homeY: 1 * TILE + 16,
  w: 44, h: 24,
  angle: -Math.PI / 2, homeAngle: -Math.PI / 2, // garée face à la rue
  speed: 0, lastScreech: 0,
};
const CAR_MAX = 7.4; // contre 3.5 à pied : ça roule vite !

function nearCar() {
  if (game.floor !== 0) return false;
  const px = game.player.x + 10, py = game.player.y + 10;
  return Math.abs(px - CAR.x) < 46 && Math.abs(py - CAR.y) < 40;
}

// ---- moteur : oscillateur continu dont la hauteur suit la vitesse ----
let engineOsc = null, engineGain = null;
function engineStart() {
  if (!AC || engineOsc) return;
  engineOsc = AC.createOscillator();
  engineGain = AC.createGain();
  const f = AC.createBiquadFilter();
  f.type = "lowpass"; f.frequency.value = 260;
  engineOsc.type = "sawtooth";
  engineOsc.frequency.value = 52;
  engineGain.gain.value = 0.0001;
  engineOsc.connect(f); f.connect(engineGain); engineGain.connect(sfxG);
  engineOsc.start();
}
function engineUpdate(ratio) {
  if (!AC || !engineOsc) return;
  const t = AC.currentTime;
  engineOsc.frequency.setTargetAtTime(48 + ratio * 100, t, 0.09);
  engineGain.gain.setTargetAtTime(0.04 + ratio * 0.11, t, 0.12);
}
function engineStop() {
  if (!engineOsc) return;
  const o = engineOsc, g = engineGain;
  engineOsc = null; engineGain = null;
  if (AC) {
    g.gain.setTargetAtTime(0.0001, AC.currentTime, 0.05);
    setTimeout(() => { try { o.stop(); } catch (e) {} }, 350);
  } else { try { o.stop(); } catch (e) {} }
}

function enterCar() {
  game.inCar = true; game.onSkis = false;
  skiSilence();
  CAR.speed = 0;
  game.banner = "En voiture ! Flèches pour conduire (ça va vite), ? pour descendre. Pas dans la maison !";
  sfxHorn();       // pouet pouet !
  engineStart();
  fxPuff(CAR.x, CAR.y + 12, "235,240,250", 6);
}
function exitCar() {
  game.inCar = false;
  CAR.speed = 0;
  engineStop();
  // on descend du côté où il y a le plus de place dans la cour
  const side = (CAR.x - COUR_PX.x0) > (COUR_PX.x1 - CAR.x) ? -1 : 1;
  game.player.x = CAR.x + side * 36 - 10;
  game.player.y = CAR.y - 10;
  game.player.x = Math.max(COUR_PX.x0 + 4, Math.min(COUR_PX.x1 - 24, game.player.x));
  game.player.y = Math.max(COUR_PX.y0 + 4, Math.min(COUR_PX.y1 - 24, game.player.y));
  game.banner = "Vous descendez de la voiture.";
  sfxDoor();
}

function driveCar(dx, dy) {
  const moving = (dx !== 0 || dy !== 0);
  const target = moving ? CAR_MAX : 0;
  CAR.speed += (target - CAR.speed) * 0.14;   // inertie : ça accélère et ça freine
  if (CAR.speed < 0.05) CAR.speed = 0;
  if (moving && CAR.speed > 0) {
    const len = Math.hypot(dx, dy) || 1;
    const vx = (dx / len) * CAR.speed, vy = (dy / len) * CAR.speed;
    // braquage : la voiture pivote vers la direction demandée
    const targetAngle = Math.atan2(dy, dx);
    let d = targetAngle - CAR.angle;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    if (Math.abs(d) > 0.9 && CAR.speed > 4 && Date.now() - CAR.lastScreech > 350) {
      CAR.lastScreech = Date.now();
      sfxScreech();                            // les pneus crissent quand on tourne fort
    }
    CAR.angle += d * 0.25;
    // déplacement, confiné à la cour : jamais dans la maison, jamais dans les murs
    let nx = CAR.x + vx, ny = CAR.y + vy;
    const minX = COUR_PX.x0 + CAR.w / 2, maxX = COUR_PX.x1 - CAR.w / 2;
    const minY = COUR_PX.y0 + CAR.h / 2, maxY = COUR_PX.y1 - CAR.h / 2;
    if (nx < minX || nx > maxX) { nx = Math.max(minX, Math.min(maxX, nx)); CAR.speed *= 0.4; }
    if (ny < minY || ny > maxY) { ny = Math.max(minY, Math.min(maxY, ny)); CAR.speed *= 0.4; }
    CAR.x = nx; CAR.y = ny;
    if (dx !== 0) game.facing = dx;
  }
  // le joueur suit la voiture (caméra, mini-carte, descente)
  game.player.x = CAR.x - 10;
  game.player.y = CAR.y - 10;
  engineUpdate(CAR.speed / CAR_MAX);
}

function drawCar(g) {
  const cx = CAR.x, cy = CAR.y;
  // faisceaux des phares quand on est dedans (dans le repère monde, avant la voiture)
  if (game.inCar) {
    g.save();
    g.translate(cx, cy); g.rotate(CAR.angle);
    for (const sy of [-6, 6]) {
      const grad = g.createLinearGradient(22, sy, 115, sy);
      grad.addColorStop(0, "rgba(255,240,160,0.32)");
      grad.addColorStop(1, "rgba(255,240,160,0)");
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(22, sy - 3); g.lineTo(115, sy - 17); g.lineTo(115, sy + 17); g.lineTo(22, sy + 3);
      g.closePath(); g.fill();
    }
    g.restore();
  }
  g.save();
  g.translate(cx, cy); g.rotate(CAR.angle);
  // ombre portée
  g.fillStyle = "rgba(0,0,0,0.28)";
  g.beginPath(); g.ellipse(2, 5, 26, 14, 0, 0, Math.PI * 2); g.fill();
  // roues
  g.fillStyle = "#1a1a1e";
  for (const [wx, wy] of [[-15, -14], [9, -14], [-15, 9], [9, 9]]) { rr(g, wx, wy, 11, 5, 2); g.fill(); }
  // carrosserie rouge de Noël + liseré doré
  g.fillStyle = "#c22a2a";
  rr(g, -23, -11, 46, 22, 7); g.fill();
  g.fillStyle = "#d84a3a";
  rr(g, 7, -10, 15, 20, 5); g.fill();       // capot avant plus clair
  g.strokeStyle = "#caa04a"; g.lineWidth = 1.5;
  rr(g, -23, -11, 46, 22, 7); g.stroke(); g.lineWidth = 1;
  // habitacle + pare-brise
  g.fillStyle = "#2a3a4a";
  rr(g, -11, -9, 17, 18, 4); g.fill();
  g.fillStyle = "rgba(160,200,235,0.55)";
  rr(g, -2, -7, 7, 14, 2); g.fill();
  // neige sur le toit
  g.fillStyle = "rgba(244,248,255,0.92)";
  rr(g, -10, -3, 13, 7, 3); g.fill();
  // le conducteur (bonnet vert de l'enquêteur) quand on est dedans
  if (game.inCar) {
    g.fillStyle = "#e8b98a";
    g.beginPath(); g.arc(-4, 1, 4.2, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#2e5a34";
    g.beginPath(); g.arc(-4, 0, 4.4, Math.PI, 0); g.fill();
  }
  // phares (avant = +x) et feux arrière
  g.fillStyle = game.inCar ? "#fff3b0" : "#8a8a70";
  g.beginPath(); g.arc(21, -6, 3, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(21, 6, 3, 0, Math.PI * 2); g.fill();
  g.fillStyle = game.inCar ? "#ff5040" : "#7a3028";
  g.fillRect(-24, -8, 3, 4); g.fillRect(-24, 4, 3, 4);
  g.restore();
  // bulle « ? » au-dessus de la voiture quand le joueur est à côté
  if (!game.inCar && nearCar()) {
    g.fillStyle = "rgba(255,255,255,0.95)";
    g.beginPath(); g.arc(cx, cy - 32, 11, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#c22a2a"; g.lineWidth = 2;
    g.beginPath(); g.arc(cx, cy - 32, 11, 0, Math.PI * 2); g.stroke(); g.lineWidth = 1;
    g.fillStyle = "#c22a2a"; g.font = "bold 16px sans-serif"; g.textAlign = "center";
    g.fillText("?", cx, cy - 27);
    g.textAlign = "left";
  }
}

const SKIS = {
  x: 14 * TILE + 16, y: 26 * TILE + 16,
  homeX: 14 * TILE + 16, homeY: 26 * TILE + 16,
  angle: -0.2, homeAngle: -0.2,
  vx: 0, vy: 0, speed: 0, lastSound: 0, trackT: 0, tracks: [],
};
const SKIS_MAX = 8.6;
const SKIS_CLEARANCE = 38;

function nearSkis() {
  if (game.floor !== 0) return false;
  const px = game.player.x + 10, py = game.player.y + 10;
  return skisCanBe(px, py) && Math.abs(px - SKIS.x) < 54 && Math.abs(py - SKIS.y) < 48;
}
function skisCanBe(x, y) {
  return [[x - SKIS_CLEARANCE, y - SKIS_CLEARANCE], [x + SKIS_CLEARANCE, y - SKIS_CLEARANCE],
    [x - SKIS_CLEARANCE, y + SKIS_CLEARANCE], [x + SKIS_CLEARANCE, y + SKIS_CLEARANCE]]
    .every(([px, py]) => zoneNameAt(0, Math.floor(px / TILE), Math.floor(py / TILE)) === "Jardin");
}
function skiSilence() {
  if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
}
function enterSkis() {
  if (!skisCanBe(game.player.x + 10, game.player.y + 10)) {
    game.banner = "On ne peut chausser les skis que dans le jardin !";
    return;
  }
  game.onSkis = true; game.inCar = false;
  engineStop(); skiSilence();
  SKIS.x = game.player.x + 10; SKIS.y = game.player.y + 10;
  SKIS.vx = 0; SKIS.vy = 0; SKIS.speed = 0; SKIS.tracks = [];
  game.banner = "Waou !! Skis aux pieds ! Flèches pour glisser, ? pour les retirer. Jardin uniquement !";
  skiCry();
  fxPuff(SKIS.x, SKIS.y + 10, "235,240,250", 8);
}
function exitSkis() {
  game.onSkis = false;
  SKIS.vx = 0; SKIS.vy = 0; SKIS.speed = 0;
  skiSilence();
  let placed = false;
  for (const side of [34, -34, 0]) {
    const px = SKIS.x + side, py = SKIS.y;
    if (skisCanBe(px, py)) {
      game.player.x = px - 10; game.player.y = py - 10; placed = true; break;
    }
  }
  if (!placed) { game.player.x = SKIS.x - 10; game.player.y = SKIS.y - 10; }
  game.banner = "Vous retirez les skis. Ils restent ici pour une prochaine glissade !";
  sfxDoor();
}
function driveSkis(dx, dy) {
  const moving = dx !== 0 || dy !== 0, len = Math.hypot(dx, dy) || 1;
  const targetX = moving ? dx / len * SKIS_MAX : 0, targetY = moving ? dy / len * SKIS_MAX : 0;
  const blend = moving ? 0.11 : 0.055;
  SKIS.vx += (targetX - SKIS.vx) * blend;
  SKIS.vy += (targetY - SKIS.vy) * blend;
  if (!moving && Math.hypot(SKIS.vx, SKIS.vy) < 0.06) { SKIS.vx = 0; SKIS.vy = 0; }
  const nx = SKIS.x + SKIS.vx;
  if (skisCanBe(nx, SKIS.y)) SKIS.x = nx; else SKIS.vx *= 0.18;
  const ny = SKIS.y + SKIS.vy;
  if (skisCanBe(SKIS.x, ny)) SKIS.y = ny; else SKIS.vy *= 0.18;
  SKIS.speed = Math.hypot(SKIS.vx, SKIS.vy);
  if (SKIS.speed > 0.15) {
    const targetAngle = Math.atan2(SKIS.vy, SKIS.vx);
    let d = targetAngle - SKIS.angle;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    SKIS.angle += d * 0.18;
  }
  game.player.x = SKIS.x - 10; game.player.y = SKIS.y - 10;
  if (dx !== 0) game.facing = dx;
  const now = Date.now();
  if (SKIS.speed > 1) {
    const interval = Math.max(180, 520 - SKIS.speed * 35);
    if (now - SKIS.lastSound > interval) { SKIS.lastSound = now; sfxSki(SKIS.speed / SKIS_MAX); }
    SKIS.trackT -= 1 / 60;
    if (SKIS.trackT <= 0) {
      const backX = -Math.cos(SKIS.angle) * 20, backY = -Math.sin(SKIS.angle) * 20;
      const sideX = -Math.sin(SKIS.angle) * 5, sideY = Math.cos(SKIS.angle) * 5;
      SKIS.tracks.push(
        { x: SKIS.x + backX + sideX, y: SKIS.y + backY + sideY, life: 1 },
        { x: SKIS.x + backX - sideX, y: SKIS.y + backY - sideY, life: 1 }
      );
      if (SKIS.tracks.length > 80) SKIS.tracks.splice(0, SKIS.tracks.length - 80);
      SKIS.trackT = 0.055;
    }
  }
  for (const tr of SKIS.tracks) tr.life -= 0.006;
  SKIS.tracks = SKIS.tracks.filter(tr => tr.life > 0);
}
function drawSkis(g) {
  for (const tr of SKIS.tracks) {
    g.globalAlpha = tr.life * 0.35;
    g.fillStyle = "#8aa4c0";
    g.fillRect(tr.x, tr.y, 2.2, 2.2);
  }
  g.globalAlpha = 1;
  const cx = SKIS.x, cy = SKIS.y;
  g.save(); g.translate(cx, cy); g.rotate(SKIS.angle);
  g.fillStyle = "rgba(0,0,0,0.22)";
  g.beginPath(); g.ellipse(-2, 5, 34, 13, 0, 0, Math.PI * 2); g.fill();
  for (const sy of [-6, 6]) {
    g.fillStyle = sy < 0 ? "#d83a3a" : "#2e8b57";
    rr(g, -30, sy - 2, 58, 4, 2); g.fill();
    g.beginPath(); g.moveTo(28, sy - 2); g.quadraticCurveTo(36, sy - 2, 33, sy - 8);
    g.lineTo(29, sy - 8); g.quadraticCurveTo(31, sy - 4, 28, sy + 2); g.closePath(); g.fill();
    g.fillStyle = "#2a2a30"; rr(g, -5, sy - 3, 11, 6, 2); g.fill();
  }
  g.strokeStyle = "#e8d5a0"; g.lineWidth = 2;
  for (const side of [-1, 1]) {
    g.beginPath(); g.moveTo(4, side * 10); g.lineTo(-30, side * 18); g.stroke();
    g.beginPath(); g.arc(-30, side * 18, 3, 0, Math.PI * 2); g.stroke();
  }
  g.lineWidth = 1; g.restore();
  if (!game.onSkis && nearSkis()) {
    g.fillStyle = "rgba(8,12,24,0.88)";
    rr(g, cx - 95, cy - 50, 190, 24, 7); g.fill();
    g.strokeStyle = "#8ad8ff"; g.lineWidth = 1.5;
    rr(g, cx - 95, cy - 50, 190, 24, 7); g.stroke(); g.lineWidth = 1;
    g.fillStyle = "#fff"; g.font = "bold 13px ui-monospace, monospace"; g.textAlign = "center";
    g.fillText("E · chausser les skis", cx, cy - 34); g.textAlign = "left";
  }
}

function movePlayer(dx, dy) {
  const solids = solidsF[game.floor];
  const p = game.player;
  if (dx !== 0) game.facing = dx;
  game.lastDy = dy; // 0 quand on marche horizontalement : l'escalier ne se déclenche qu'à la verticale
  p.x += dx * p.speed;
  for (const s of solids) {
    if (intersects(playerRect(), { x: s[0], y: s[1], w: s[2], h: s[3] })) {
      p.x -= dx * p.speed;
      break;
    }
  }
  p.y += dy * p.speed;
  for (const s of solids) {
    if (intersects(playerRect(), { x: s[0], y: s[1], w: s[2], h: s[3] })) {
      p.y -= dy * p.speed;
      break;
    }
  }
}

function playerTile() {
  return [Math.floor((game.player.x + 10) / TILE), Math.floor((game.player.y + 10) / TILE)];
}

// Escalier automatique directionnel : le volier est orienté nord-sud.
// Marcher vers le NORD dans l'escalier = monter, vers le SUD = descendre.
// Résout le « ping-pong » : depuis le palier du 1er, marcher vers le sud
// descend bien au rez-de-chaussée au lieu de rebondir vers le 2e étage.
// indices sonores : carillon discret près des zones clés (v63)
const SOUND_ZONES = [
  { pos: [11, 25], floor: 0 },
  { pos: [10, 8], floor: 2 },
  { pos: [17, 14], floor: 0 },
  { pos: [13, 8], floor: 1 },
  { pos: [15, 13], floor: 0, piano: true },  // piano de Pauline
];
let lastSoundCue = 0;
function checkSoundCues() {
  if (game.state !== "play") return;
  const now = Date.now();
  if (now - lastSoundCue < 4000) return;
  const [ptx, pty] = playerTile();
  const px = ptx * TILE + 16, py = pty * TILE + 16;
  for (const z of SOUND_ZONES) {
    if (z.floor !== game.floor) continue;
    const tx = z.pos[0] * TILE + 16, ty = z.pos[1] * TILE + 16;
    if (Math.abs(px - tx) < 90 && Math.abs(py - ty) < 90) {
      lastSoundCue = now;
      if (z.piano) { sfxPiano(); } else { sfxChime(); }
      return;
    }
  }
}

function checkStairs() {
  const [tx, ty] = playerTile();
  const onStair = tx === STAIR_UP[0] && (ty === STAIR_UP[1] || ty === STAIR_DOWN[1]);
  if (onStair && !game.stairLock) {
    if (game.lastDy < 0 && game.floor < 2) {
      game.floor += 1;
      game.stairLock = true;
      // on atterrit au centre de la colonne d'escalier : evite de rester
      // cale contre une cloison du nouvel etage
      game.player.x = STAIR_UP[0] * TILE + (TILE - game.player.w) / 2;
      game.banner = "Vous montez… " + FLOOR_NAMES[game.floor];
      sfxStairs();
      fxPuff(game.player.x + 10, game.player.y + 14, "200,200,215", 5);
      fxRing(game.player.x + 10, game.player.y + 10, "190,210,255");
    } else if (game.lastDy > 0 && game.floor > 0) {
      game.floor -= 1;
      game.stairLock = true;
      game.player.x = STAIR_UP[0] * TILE + (TILE - game.player.w) / 2;
      game.banner = "Vous descendez… " + FLOOR_NAMES[game.floor];
      sfxStairs();
      fxPuff(game.player.x + 10, game.player.y + 14, "200,200,215", 5);
      fxRing(game.player.x + 10, game.player.y + 10, "190,210,255");
    }
  } else if (!onStair) {
    game.stairLock = false;
  }
}

function zoneAt() {
  const [cx, cy] = playerTile();
  return zoneNameAt(game.floor, cx, cy);
}

function near(pos, floor) {
  if (floor !== undefined && floor !== game.floor) return false;
  const c = { x: game.player.x + 10, y: game.player.y + 10 };
  return Math.abs(c.x - (pos[0] * TILE + 16)) < 28 && Math.abs(c.y - (pos[1] * TILE + 16)) < 28;
}

function interact() {
  if (game.floor === 0 && game.onSkis) { exitSkis(); return; }
  if (game.floor === 0 && nearSkis()) { enterSkis(); return; }
  // Voiture de la cour (v73) : E monte dedans / en descend, prioritaire près d'elle.
  if (game.floor === 0 && game.inCar) { exitCar(); return; }
  if (game.floor === 0 && nearCar()) { enterCar(); return; }
  const [stx, sty] = playerTile();
  const sxp = stx * TILE + 16, syp = sty * TILE + 16;
  game.glow = 0.7;
  fxRing(sxp, syp, "250,222,150");
  fxSpark(sxp, syp, 10);
  sfxSearch();
  sfxDig();
  for (const key of [...game.cluesLeft]) {
    const data = CLUES[key];
    if (near(data.pos, data.floor)) {
      game.cluesLeft.delete(key);
      game.journal.push(`[INDICE] ${data.name} — ${data.text}`);
      game.dialog = data.text;
      game.state = "dialog";
      fxSpark(sxp, syp, 16);
      sfxChime();
      sfxBubble();
      return;
    }
  }
  for (const [key, data] of Object.entries(SUSPECTS)) {
    if (near(suspectPos(data, Date.now() / 1000), data.floor)) {
      game.heard.add(key);
      game.dialog = data.testimony;
      game.state = "dialog";
      sfxBubble();
      return;
    }
  }
  for (const gft of HIDDEN_GIFTS) {
    if (!game.giftsFound.has(gft.key) && near(gft.pos, gft.floor)) {
      game.giftsFound.add(gft.key);
      game.journal.push(`[CADEAU] Un petit cadeau caché déniché : ${gft.key} ! (${game.giftsFound.size}/${HIDDEN_GIFTS.length})`);
      game.banner = `Petit cadeau caché découvert ! (${game.giftsFound.size}/${HIDDEN_GIFTS.length}) — il attend sous le sapin`;
      fxSpark(sxp, syp, 18);
      sfxSparkle();
      return;
    }
  }
  for (const spot of SEARCH_SPOTS) {
    if (!near(spot.pos, spot.floor)) continue;
    const deja = game.searched.has(spot.key);
    game.searched.add(spot.key);
    game.journal.push(`[FOUILLE] ${spot.name} — ${deja ? "Déjà fouillé, rien de neuf." : spot.text}`);
    game.dialog = (deja ? "Déjà fouillé ici ! " : "") + spot.text;
    game.state = "dialog";
    fxPuff(sxp, syp, "188,168,138", 8);   // poussiere de fouille
    fxSpark(sxp, syp, deja ? 6 : 14);     // petites etincelles
    fxRing(sxp, syp, "250,222,150");
    if (!deja) sfxSparkle();
    sfxDig();
    return;
  }
  if (!game.fishFound && game.floor === 2 &&
      Math.abs(game.player.x + 10 - TABLE.x) < 44 &&
      Math.abs(game.player.y + 10 - TABLE.y) < 44) {
    startPacIntro();
    return;
  }
  const zone = zoneNameAt(game.floor, stx, sty);
  if (game.floor === 2 && zone === "Salle de jeux") {
    game.state = "memintro"; mem.introT = 0; game.banner = "Une partie de Memory de Noël ?"; return;
  }
  if (game.floor === 0 && (zone === "Cour" || zone === "Jardin")) {
    game.state = "snowintro"; snow = { introT: 0 }; game.banner = "Bataille de boules de neige !"; return;
  }
  if (game.floor === 0 && zone === "Cuisine") {
    game.state = "cuisineintro"; cuisine.introT = 0; game.banner = "Préparez la bûche de Noël !"; return;
  }
  fxPuff(sxp, syp, "180,180,190", 4);
  game.banner = "Rien à fouiller ici.";
}

function wrap(text, width) {
  const words = text.split(" ");
  const lines = [];
  let cur = "";
  for (const word of words) {
    if ((cur + " " + word).trim().length > width) {
      lines.push(cur);
      cur = word;
    } else {
      cur = (cur + " " + word).trim();
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ------------------------------------------------------------- entrées

const pressed = new Set();
const touchHeld = new Set();

function moveAxes() {
  let dx = 0, dy = 0;
  if (pressed.has("ArrowRight") || pressed.has("KeyD")) dx += 1;
  if (pressed.has("ArrowLeft") || pressed.has("KeyQ")) dx -= 1;
  if (pressed.has("ArrowDown") || pressed.has("KeyS")) dy += 1;
  if (pressed.has("ArrowUp") || pressed.has("KeyW") || pressed.has("KeyZ")) dy -= 1;
  if (touchHeld.has("ArrowRight")) dx += 1;
  if (touchHeld.has("ArrowLeft")) dx -= 1;
  if (touchHeld.has("ArrowDown")) dy += 1;
  if (touchHeld.has("ArrowUp")) dy -= 1;
  return [Math.max(-1, Math.min(1, dx)), Math.max(-1, Math.min(1, dy))];
}

function handleKey(code) {
  if (game.state === "title") {
    if (["Space", "Enter", "KeyE"].includes(code)) startIntro();
    return;
  }
  if (game.state === "intro") {
    if (["Space", "Enter", "KeyE"].includes(code)) endIntro();
    return;
  }
  if (game.state === "arrival") {
    if (["Space", "Enter", "KeyE", "Escape"].includes(code)) skipArrival();
    return;
  }
  if (code === "KeyM") {
    game.showMap = !game.showMap;
    game.banner = game.showMap ? "Mini-carte affich\u00e9e (M pour la masquer)"
                               : "Mini-carte masqu\u00e9e (M pour l'afficher)";
    return;
  }
  if (code === "Sound") { toggleSound(); return; }
  if (game.state === "platintro" || game.state === "plat" ||
      game.state === "arkintro" || game.state === "ark" ||
      game.state === "invintro" || game.state === "inv" ||
      game.state === "pacintro" || game.state === "pac" ||
      game.state === "memintro" || game.state === "mem" ||
      game.state === "snowintro" || game.state === "snow" ||
      game.state === "cuisineintro" || game.state === "cuisine") {
    if (code === "Escape") { game.state = "play"; setMusicFloor(game.floor); game.banner = "Mini-jeu quitté."; return; }
    if (code === "KeyR") reset();
    if (game.state === "pacintro" && ["Space", "KeyE", "Enter"].includes(code)) {
      initPac(); game.state = "pac"; return;  // passer l'intro du mini-jeu
    }
    if (game.state === "ark" && ["Space", "KeyE", "KeyB", "Enter"].includes(code)) shootArk();
    if (game.state === "inv" && ["Space", "KeyE", "KeyB", "Enter"].includes(code)) shootInv();
    if (game.state === "snow" && ["Space", "KeyE", "Enter"].includes(code)) snowChargeStart();
    if (game.state === "cuisine" && ["Space", "KeyE", "Enter"].includes(code)) cuisineHit();
    return;
  }
  if (game.state === "platwin") {
    if (code === "KeyR") reset();
    else if (code === "Escape") finishPlat();
    else if (["Space", "KeyE", "Enter"].includes(code)) continuePlat();
    return;
  }
  if (game.state === "arkwin") {
    if (code === "KeyR") reset();
    else if (code === "Escape") finishArk();
    else if (["Space", "KeyE", "Enter"].includes(code)) continueArk();
    return;
  }
  if (game.state === "invwin") {
    if (code === "KeyR") reset();
    else if (code === "Escape") finishInv();
    else if (["Space", "KeyE", "Enter"].includes(code)) continueInv();
    return;
  }
  if (game.state === "pacwin") {
    if (code === "KeyR") reset();
    else if (["Space", "KeyE", "Enter"].includes(code)) finishPac();
    return;
  }
  if (game.state === "memwin") {
    if (code === "KeyR") { initMem(); game.state = "mem"; }
    else if (["Escape", "Space", "KeyE", "Enter"].includes(code)) { game.state = "play"; setMusicFloor(game.floor); }
    return;
  }
  if (game.state === "snowwin") {
    if (code === "KeyR") reset();
    else if (code === "Escape") { game.state = "play"; setMusicFloor(game.floor); }
    else if (["Space", "KeyE", "Enter"].includes(code)) continueSnow();
    return;
  }
  if (game.state === "cuisinewin") {
    if (["Escape", "Space", "KeyE", "Enter"].includes(code)) { game.state = "play"; setMusicFloor(game.floor); }
    return;
  }
  if (game.state === "play") {
    if (code === "KeyE" || code === "Enter") interact();
    else if (code === "KeyB") {
      if (game.inCar) { game.banner = "Descendez de la voiture pour utiliser le balai !"; return; }
      if (game.onSkis) { game.banner = "Retirez les skis pour utiliser le balai !"; return; }
      fxSweep();
      if (!chaseCritter()) game.banner = "Aucun animal à portée du balai.";
    }
    else if (code === "ZoomIn" || code === "Equal" || code === "NumpadAdd") {
      game.zoom = Math.min(game.zoom + 1, ZOOMS.length - 1);
      game.cam = null; // recadrage immediat sur l'enqueteur
      game.banner = zoomLabel();
    }
    else if (code === "ZoomOut" || code === "Minus" || code === "NumpadSubtract") {
      game.zoom = Math.max(game.zoom - 1, 0);
      game.cam = null; // recadrage immediat sur l'enqueteur
      game.banner = zoomLabel();
    }
    else if (code === "KeyJ") game.state = "journal";
  } else if (game.state === "dialog") {
    if (code === "KeyE" || code === "Enter" || code === "Space") {
      game.state = "play";
      game.banner = "";
    }
  } else if (game.state === "journal") {
    if (code === "KeyJ") game.state = "play";
  } else if (game.state === "win") {
    if (code === "KeyR") reset();
  }
}

window.addEventListener("keydown", (e) => {
  initAudio();
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
  if (!e.repeat) handleKey(e.code);
  pressed.add(e.code);
});
window.addEventListener("keyup", (e) => {
  pressed.delete(e.code);
  if (game.state === "snow" && ["Space", "KeyE", "Enter"].includes(e.code)) snowChargeEnd();
});
window.addEventListener("blur", () => pressed.clear());
// déblocage audio renforcé : iOS débloque parfois seulement sur touchend/pointerup
window.addEventListener("touchend", () => initAudio(), { passive: true });

// Bouton HTML JOUER (garanti cliquable sur iOS) — visible uniquement à l'écran titre
const btnPlay = document.getElementById("btnPlay");
// Caché au départ : drawTitle le révèle après 4 s (laisser le titre tomber)
if (btnPlay) btnPlay.style.display = "none";
// Cacher les contrôles tactiles sur l'écran titre : seul JOUER est visible
const touchCtl = document.getElementById("touch");
if (touchCtl && game.state === "title") touchCtl.style.display = "none";
const initialSoundBtn = document.querySelector('[data-key="Sound"]');
if (initialSoundBtn) initialSoundBtn.textContent = game.muted ? "🔇" : "🔊";
document.addEventListener("contextmenu", (e) => e.preventDefault());
document.addEventListener("selectstart", (e) => e.preventDefault());
let lastPlayTap = 0;
if (btnPlay) {
  const playTap = (e) => {
    e.preventDefault(); e.stopPropagation();
    const now = Date.now();
    if (now - lastPlayTap < 500) return;
    lastPlayTap = now;
    initAudio();
    if (game.state === "title") { btnPlay.style.display = "none"; startIntro(); }
    else if (game.state === "intro") { btnPlay.style.display = "none"; endIntro(); }
  };
  btnPlay.addEventListener("touchend", playTap, { passive: false });
  btnPlay.addEventListener("click", playTap);
  btnPlay.addEventListener("pointerdown", (e) => { e.preventDefault(); });
}
window.addEventListener("pointerup", () => {
  initAudio();
  if (game.state === "snow") snowChargeEnd();
}, { passive: true });
document.addEventListener("visibilitychange", () => { if (!document.hidden) initAudio(); });

// boutons d'action : "click" (le plus fiable sur iOS), mouvement : maintenu
const ACTION_KEYS = new Set(["KeyE", "KeyB", "KeyJ", "ZoomIn", "ZoomOut", "Sound"]);
document.querySelectorAll("[data-key]").forEach((btn) => {
  const key = btn.dataset.key;
  if (ACTION_KEYS.has(key)) {
    btn.addEventListener("click", (e) => {
      e.preventDefault(); initAudio();
      if (game.state === "snow" && key === "KeyE") snowShoot(); else handleKey(key);
    });
    return;
  }
  const down = (e) => { e.preventDefault(); touchHeld.add(key); };
  const up = (e) => { e.preventDefault(); touchHeld.delete(key); };
  btn.addEventListener("pointerdown", down);
  btn.addEventListener("pointerup", up);
  btn.addEventListener("pointerleave", up);
  btn.addEventListener("pointercancel", up);
});

// joystick tactile : glissez sur l'image (haut/bas/gauche/droite, diagonales OK)
const joy = { on: false, id: null, ox: 0, oy: 0, dx: 0, dy: 0, kx: 1, ky: 1 };
function joyClear() {
  touchHeld.delete("ArrowLeft"); touchHeld.delete("ArrowRight");
  touchHeld.delete("ArrowUp"); touchHeld.delete("ArrowDown");
}
function joyDir() {
  joyClear();
  const thx = 16 * joy.kx, thy = 16 * joy.ky;
  if (joy.dx < -thx) touchHeld.add("ArrowLeft");
  if (joy.dx > thx) touchHeld.add("ArrowRight");
  if (joy.dy < -thy) touchHeld.add("ArrowUp");
  if (joy.dy > thy) touchHeld.add("ArrowDown");
}
if (typeof canvas.addEventListener === "function") {
  let lastCanvasTap = 0;
  const tapStart = (e) => {
    initAudio();
    lastCanvasTap = Date.now();
    const r = canvas.getBoundingClientRect();
    const kx = WIDTH / (r.width || WIDTH), ky = HEIGHT / (r.height || HEIGHT);
    const cx = e.clientX !== undefined ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
    const cy = e.clientY !== undefined ? e.clientY : (e.touches && e.touches[0] ? e.touches[0].clientY : 0);
    const mx = (cx - r.left) * kx, my = (cy - r.top) * ky;
    // bouton Exit dans n'importe quel mini-jeu
    if (exitButtonHit(mx, my) && game.state !== "play" && game.state !== "title" &&
        game.state !== "intro" && game.state !== "arrival" && game.state !== "dialog" &&
        game.state !== "journal" && game.state !== "win") {
      game.state = "play"; setMusicFloor(game.floor); game.banner = "Mini-jeu quitté.";
      return;
    }
    if (game.state === "title" || game.state === "intro") {
      if (game.state === "title") startIntro(); else endIntro();
      return;
    }
    if (game.state === "arrival") { skipArrival(); return; }
    if (game.state === "platwin") { continuePlat(); return; }
    if (game.state === "arkwin") { continueArk(); return; }
    if (game.state === "invwin") { continueInv(); return; }
    if (game.state === "pacwin") { finishPac(); return; }
    if (game.state === "memwin") { initMem(); game.state = "mem"; return; }
    if (game.state === "snowwin") { continueSnow(); return; }
    if (game.state === "cuisinewin") {
      game.state = "play"; setMusicFloor(game.floor); return;
    }
    if (game.state === "mem") { memClick(mx, my); return; }
    if (game.state === "snow") { snowChargeStart(); return; }
    if (game.state === "cuisine") { cuisineHit(); return; }
    if (game.state === "ark") { shootArk(); return; }
    if (game.state === "inv") { shootInv(); return; }
    if (game.state === "plat") { /* le saut se gère via touchHeld */ }
    if (joy.on) return;
    joy.on = true; joy.id = e.pointerId || 1;
    joy.kx = kx; joy.ky = ky; joy.ox = mx; joy.oy = my; joy.dx = 0; joy.dy = 0;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  };
  canvas.addEventListener("pointerdown", tapStart);
  const fallbackTap = (e) => {
    if (e) e.preventDefault();
    const now = Date.now();
    if (now - lastCanvasTap < 500) return;
    lastCanvasTap = now;
    initAudio();
    if (game.state === "title") startIntro();
    else if (game.state === "intro") endIntro();
    else if (game.state === "arrival") skipArrival();
  };
  canvas.addEventListener("click", fallbackTap);
  canvas.addEventListener("touchend", fallbackTap, { passive: false });
  canvas.addEventListener("pointermove", (e) => {
    if (!joy.on || e.pointerId !== joy.id) return;
    const r = canvas.getBoundingClientRect();
    joy.dx = (e.clientX - r.left) * joy.kx - joy.ox;
    joy.dy = (e.clientY - r.top) * joy.ky - joy.oy;
    joyDir();
  });
  const joyEnd = (e) => {
    if (joy.on && e.pointerId !== joy.id) return;
    joy.on = false; joy.dx = 0; joy.dy = 0;
    joyClear();
  };
  canvas.addEventListener("pointerup", (e) => {
    if (game.state === "snow") snowChargeEnd();
    joyEnd(e);
  });
  canvas.addEventListener("pointercancel", (e) => {
    if (snow) snow.charging = false;
    joyEnd(e);
  });
}

// ------------------------------------------------------------- audio (WebAudio, synthétisé)
let AC = null, masterG = null, musicG = null, sfxG = null;
let musicQueued = null, musicTimer = null, musicName = null, musicIdx = 0, musicNext = 0;
function initAudio() {
  if (AC) { if (AC.state === "suspended") AC.resume().catch(() => {}); return; }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    AC = new Ctor();
    // compresseur en sortie : les bruitages restent lisibles meme quand
    // plusieurs effets se superposent (pas d'ecratement ni de saturation)
    const comp = AC.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 24; comp.ratio.value = 6;
    comp.attack.value = 0.004; comp.release.value = 0.18;
    comp.connect(AC.destination);
    masterG = AC.createGain(); masterG.gain.value = game.muted ? 0 : 1; masterG.connect(comp);
    musicG = AC.createGain(); musicG.gain.value = 0.17; musicG.connect(masterG);
    sfxG = AC.createGain(); sfxG.gain.value = 0.72; sfxG.connect(masterG);
    // déblocage iOS : un buffer silencieux joué DANS le geste utilisateur
    const ub = AC.createBuffer(1, 1, 22050);
    const us = AC.createBufferSource(); us.buffer = ub; us.connect(AC.destination); us.start(0);
    if (AC.state === "suspended") AC.resume().catch(() => {});
    if (musicQueued) { const q = musicQueued; musicQueued = null; setMusic(q); }
  } catch (_) { AC = null; }
}
// bouton Son : coupe ou rétablit tout le son (préférence mémorisée)
function toggleSound() {
  if (!AC) initAudio();
  game.muted = !game.muted;
  try { localStorage.setItem("noel-mute", game.muted ? "1" : "0"); } catch (_) {}
  if (masterG) masterG.gain.value = game.muted ? 0 : 1;
  const sndBtn = (typeof document !== "undefined" && document.querySelector)
    ? document.querySelector('[data-key="Sound"]') : null;
  if (sndBtn) sndBtn.textContent = game.muted ? "\uD83D\uDD07" : "\uD83D\uDD0A";
  if (!game.muted) {
    if (AC && AC.state === "suspended") AC.resume().catch(() => {});
    if (game.state !== "title") setMusicFloor(game.floor); // on relance l'ambiance
    game.banner = "Son activé !";
  } else {
    skiSilence();
    game.banner = "Son coupé (bouton Son pour réactiver)";
  }
}
function tone(freq, dur, opts) {
  if (!AC) return;
  const o = opts || {};
  const t0 = AC.currentTime + Math.max(0, o.at || 0);
  const osc = AC.createOscillator(), g = AC.createGain();
  osc.type = o.type || "square";
  osc.frequency.setValueAtTime(Math.max(30, freq), t0);
  if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + o.slide), t0 + dur);
  g.gain.setValueAtTime(o.vol || 1, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g); g.connect(o.dest || sfxG);
  osc.start(t0); osc.stop(t0 + dur + 0.03);
}
function noiseHit(dur, vol, at, cutoff) {
  if (!AC) return;
  const t0 = AC.currentTime + Math.max(0, at || 0);
  const n = Math.max(8, Math.floor(AC.sampleRate * dur));
  const buf = AC.createBuffer(1, n, AC.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = AC.createBufferSource(); src.buffer = buf;
  const f = AC.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = cutoff || 900;
  const g = AC.createGain(); g.gain.value = vol || 0.4;
  src.connect(f); f.connect(g); g.connect(sfxG);
  src.start(t0);
}
// petits bruitages
let stepAlt = false;
function sfxStep() { stepAlt = !stepAlt; noiseHit(0.09, 0.3, 0, stepAlt ? 820 : 620); }
function sfxBubble() { tone(280, 0.13, { type: "sine", vol: 0.6, slide: 300 }); tone(520, 0.11, { type: "sine", vol: 0.36, at: 0.11, slide: 320 }); }
function sfxWaka() { tone(500, 0.07, { type: "square", vol: 0.4, slide: -260 }); tone(300, 0.07, { type: "square", vol: 0.34, at: 0.07, slide: 220 }); }
function sfxDig() { noiseHit(0.15, 0.38, 0, 520); }
function sfxSparkle() { [880, 1174, 1568, 2093].forEach((f, i) => tone(f, 0.15, { type: "triangle", vol: 0.5, at: i * 0.07 })); }
function sfxBroom() { noiseHit(0.2, 0.5, 0, 1700); tone(170, 0.14, { type: "sawtooth", vol: 0.26, slide: -70 }); }
function sfxJump() { tone(230, 0.17, { type: "square", vol: 0.34, slide: 330 }); }
function sfxStomp() { noiseHit(0.1, 0.55, 0, 300); tone(110, 0.12, { type: "square", vol: 0.36, slide: -55 }); }
function sfxBlip(f) { tone(f || 660, 0.07, { type: "square", vol: 0.44 }); }
function sfxBoom() { noiseHit(0.32, 0.66, 0, 220); tone(85, 0.26, { type: "triangle", vol: 0.46, slide: -40 }); }
function sfxLaser() { tone(1250, 0.12, { type: "sawtooth", vol: 0.32, slide: -950 }); }
function sfxAlien() { tone(210, 0.1, { type: "square", vol: 0.42, slide: -130 }); noiseHit(0.08, 0.36, 0.02, 800); }
function sfxHurt() { tone(220, 0.26, { type: "sawtooth", vol: 0.44, slide: -150 }); }
function sfxStairs() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.12, { type: "triangle", vol: 0.36, at: i * 0.085 })); }
function sfxSearch() { tone(740, 0.1, { type: "triangle", vol: 0.3 }); tone(1180, 0.12, { type: "triangle", vol: 0.22, at: 0.07 }); }
function sfxDoor() { tone(150, 0.22, { type: "sawtooth", vol: 0.2, slide: -55 }); tone(110, 0.18, { type: "sawtooth", vol: 0.15, at: 0.12, slide: -30 }); }
function sfxChime() { tone(659, 0.16, { type: "sine", vol: 0.5 }); tone(988, 0.22, { type: "sine", vol: 0.44, at: 0.13 }); }
function sfxPiano() { [523, 659, 784, 880, 784, 659].forEach((f, i) => tone(f, 0.35, { type: "triangle", vol: 0.4, at: i * 0.12 })); }
function sfxFanfare() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.24, { type: "square", vol: 0.36, at: i * 0.14 })); }
function sfxSnow() { noiseHit(0.12, 0.28, 0, 340); }
function sfxSki(ratio) {
  const r = Math.max(0, Math.min(1, ratio || 0));
  noiseHit(0.16, 0.12 + r * 0.12, 0, 1500 + r * 1800);
  tone(220 + r * 180, 0.13, { type: "sine", vol: 0.05, slide: 100 + r * 80 });
}
function skiCry() {
  tone(300, 0.34, { type: "sine", vol: 0.18, slide: 500 });
  tone(650, 0.28, { type: "triangle", vol: 0.12, at: 0.18, slide: -180 });
  if (game.muted || typeof window === "undefined" || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
  const utterance = new window.SpeechSynthesisUtterance("Waou !!");
  utterance.lang = "fr-FR"; utterance.rate = 1.08; utterance.pitch = 1.45; utterance.volume = 1;
  window.speechSynthesis.cancel(); window.speechSynthesis.speak(utterance);
}
function sfxHorn() {
  // pouet pouet ! (double ton de klaxon, deux coups)
  for (const at of [0, 0.24]) {
    tone(392, 0.16, { type: "square", vol: 0.3, at });
    tone(494, 0.16, { type: "square", vol: 0.22, at });
  }
}
function sfxScreech() {
  // pneus qui crissent : bruit en bandpass aigu + petite descente
  if (!AC) return;
  const t0 = AC.currentTime;
  const n = Math.max(8, Math.floor(AC.sampleRate * 0.3));
  const buf = AC.createBuffer(1, n, AC.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = AC.createBufferSource(); src.buffer = buf;
  const f = AC.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 2300; f.Q.value = 5;
  const g = AC.createGain(); g.gain.value = 0.5;
  src.connect(f); f.connect(g); g.connect(sfxG);
  src.start(t0);
  tone(900, 0.26, { type: "sawtooth", vol: 0.07, slide: -350 });
}
// ---- bruitages des shows de suspects (v73) ----
function sfxSpell() {
  // sortilège de Louis : arpège magique montant + brillance aiguë
  [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, { type: "sine", vol: 0.3, at: i * 0.08 }));
  tone(1568, 0.5, { type: "sine", vol: 0.18, at: 0.42, slide: 400 });
  noiseHit(0.35, 0.12, 0.1, 5000);
}
function sfxGunshot() {
  // coup de feu de Martin : « pan » sec + détonation grave
  noiseHit(0.16, 0.75, 0, 480);
  tone(75, 0.14, { type: "square", vol: 0.5, slide: -35 });
}
function sfxDance() {
  // petit air de danse d'Agathe (mélodie + basse)
  const mel = [523, 659, 784, 659, 880, 784, 659, 523];
  mel.forEach((f, i) => tone(f, 0.16, { type: "triangle", vol: 0.32, at: i * 0.13 }));
  [131, 165].forEach((f, i) => tone(f, 0.5, { type: "triangle", vol: 0.2, at: i * 0.52 }));
}
function sfxNote() { tone(880 + Math.random() * 400, 0.12, { type: "triangle", vol: 0.2 }); }
function sfxFencing() {
  // Édouard : « poc » du masque puis « shing » métallique de la lame + froissement
  tone(300, 0.07, { type: "square", vol: 0.25 });
  tone(2100, 0.18, { type: "sawtooth", vol: 0.14, at: 0.12, slide: -900 });
  tone(2600, 0.12, { type: "sawtooth", vol: 0.1, at: 0.14, slide: -1200 });
  noiseHit(0.14, 0.2, 0.12, 4200);
}
function sfxClash() {
  // choc de fleurets : « ting » métallique
  tone(2400 + Math.random() * 600, 0.14, { type: "square", vol: 0.12, slide: -1400 });
  tone(3200, 0.09, { type: "sine", vol: 0.1, slide: -1000 });
}
// musiques : [note MIDI (0 = silence), durée en temps]
const NOTE = (m) => 440 * Math.pow(2, (m - 69) / 12);
const SONGS = {
  jingle: { once: true, wave: "triangle", bpm: 132, notes: [[72, 0.5], [76, 0.5], [79, 0.5], [84, 1], [0, 0.25], [79, 0.5], [84, 1.5]] },
  rdc: { wave: "triangle", bpm: 132, notes: [[72, 0.5], [76, 0.5], [79, 0.5], [76, 0.5], [81, 1], [79, 0.5], [76, 0.5], [72, 1],
                                             [74, 0.5], [77, 0.5], [81, 0.5], [77, 0.5], [83, 1], [81, 0.5], [77, 0.5], [74, 1],
                                             [76, 0.5], [79, 0.5], [84, 0.5], [79, 0.5], [81, 0.5], [79, 0.5], [76, 0.5], [72, 0.5],
                                             [74, 1], [71, 1], [72, 2]] },
  etage1: { wave: "triangle", bpm: 138, notes: [[67, 0.5], [71, 0.5], [74, 0.5], [71, 0.5], [76, 1], [74, 0.5], [71, 0.5],
                                                [69, 0.5], [72, 0.5], [76, 0.5], [72, 0.5], [77, 1], [76, 0.5], [72, 0.5],
                                                [71, 0.5], [74, 0.5], [79, 0.5], [74, 0.5], [76, 0.5], [74, 0.5], [71, 0.5], [67, 0.5],
                                                [69, 1], [66, 1], [67, 2]] },
  etage2: { wave: "triangle", bpm: 144, notes: [[69, 0.5], [72, 0.5], [76, 0.5], [75, 0.5], [72, 0.5], [69, 0.5], [68, 1],
                                                [69, 0.5], [72, 0.5], [77, 0.5], [76, 0.5], [72, 0.5], [69, 0.5], [71, 1],
                                                [72, 0.5], [76, 0.5], [81, 0.5], [79, 0.5], [76, 0.5], [72, 0.5], [71, 0.5], [68, 0.5],
                                                [69, 1], [71, 1], [69, 2]] },

  plat: { wave: "square", bpm: 150, notes: [[60, 0.5], [64, 0.5], [67, 0.5], [64, 0.5], [69, 0.5], [67, 0.5], [64, 0.5], [60, 0.5],
                                            [62, 0.5], [65, 0.5], [69, 0.5], [65, 0.5], [71, 0.5], [69, 0.5], [65, 0.5], [62, 0.5]] },
  ark: { wave: "square", bpm: 126, notes: [[57, 0.5], [64, 0.5], [69, 0.5], [64, 0.5], [60, 0.5], [67, 0.5], [72, 0.5], [67, 0.5]] },
  inv: { wave: "sawtooth", bpm: 96, notes: [[57, 0.5], [55, 0.5], [53, 0.5], [52, 0.5], [57, 0.5], [55, 0.5], [53, 0.5], [50, 0.5]] },
  fish: { once: true, wave: "triangle", bpm: 120, notes: [[67, 0.5], [67, 0.5], [69, 0.5], [69, 0.5], [71, 0.5], [71, 0.5], [72, 1],
                                                          [74, 0.5], [74, 0.5], [72, 0.5], [72, 0.5], [69, 0.5], [69, 0.5], [67, 1],
                                                          [67, 0.5], [67, 0.5], [69, 0.5], [69, 0.5], [71, 0.5], [71, 0.5], [72, 1],
                                                          [74, 0.5], [72, 0.5], [71, 0.5], [69, 0.5], [67, 2]] },
  pac: { wave: "square", bpm: 150, notes: [[64, 0.25], [67, 0.25], [72, 0.25], [67, 0.25], [64, 0.25], [67, 0.25], [72, 0.25], [76, 0.25],
                                           [62, 0.25], [65, 0.25], [71, 0.25], [65, 0.25], [62, 0.25], [65, 0.25], [71, 0.25], [74, 0.25],
                                           [60, 0.25], [64, 0.25], [69, 0.25], [64, 0.25], [60, 0.25], [64, 0.25], [69, 0.25], [72, 0.25],
                                           [59, 0.5], [62, 0.5], [64, 0.5], [59, 0.5]] },
};
function setMusic(name) {
  if (!AC) { musicQueued = name; return; }
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  musicName = (name && SONGS[name]) ? name : null;
  musicIdx = 0; musicNext = AC.currentTime + 0.06;
  if (musicName) musicTimer = setInterval(schedMusic, 60);
}
function schedMusic() {
  if (!AC || !musicName) return;
  const song = SONGS[musicName];
  const beat = 60 / song.bpm;
  while (musicNext < AC.currentTime + 0.3) {
    const [midi, beats] = song.notes[musicIdx];
    const dur = beats * beat;
    if (midi > 0) {
      const at = musicNext - AC.currentTime;
      tone(NOTE(midi), Math.min(dur * 0.92, 1.3),
           { type: song.wave, vol: 1, at, dest: musicG });
      // ligne de basse : la meme note deux octaves dessous, ronde et discrete
      tone(NOTE(midi - 24), Math.min(dur * 0.85, 1.2),
           { type: "sine", vol: 0.55, at, dest: musicG });
    }
    musicNext += dur;
    musicIdx++;
    if (musicIdx >= song.notes.length) {
      if (song.once) { clearInterval(musicTimer); musicTimer = null; musicName = null; break; }
      musicIdx = 0;
    }
  }
}
// une musique par etage + transition douce (fondu) au changement d'etage
function floorSong(f) { return f === 0 ? "rdc" : f === 1 ? "etage1" : "etage2"; }
let floorMusicPending = null;
function setMusicFloor(f) {
  if (!AC) { setMusic(floorSong(f)); return; }
  try {
    musicG.gain.cancelScheduledValues(AC.currentTime);
    musicG.gain.setValueAtTime(musicG.gain.value, AC.currentTime);
    musicG.gain.linearRampToValueAtTime(0.0001, AC.currentTime + 0.32);
  } catch (_) {}
  if (floorMusicPending) clearTimeout(floorMusicPending);
  floorMusicPending = setTimeout(() => {
    floorMusicPending = null;
    setMusic(floorSong(f));
    try {
      musicG.gain.cancelScheduledValues(AC.currentTime);
      musicG.gain.setValueAtTime(0.0001, AC.currentTime);
      musicG.gain.linearRampToValueAtTime(0.17, AC.currentTime + 0.45);
    } catch (_) {}
  }, 350);
}

// cadeaux cachés : trouvés en fouillant (E) aux bons endroits
const HIDDEN_GIFTS = [
  { key: "boudoir", floor: 0, pos: [10, 6] },
  { key: "cour", floor: 0, pos: [12, 1] },
  { key: "cuisine", floor: 0, pos: [17, 16] },
  { key: "bibliotheque", floor: 1, pos: [14, 15] },
  { key: "chambre", floor: 1, pos: [10, 15] },
  { key: "grenier", floor: 2, pos: [9, 10] },
];
const GIFT_COLORS = [["#c22a2a", "#fad250"], ["#2e5a8a", "#e65a5a"], ["#2e6a34", "#fad250"],
                     ["#8a3a8a", "#e8d5a0"], ["#c87a2a", "#2e5a8a"], ["#be78e6", "#fad250"]];

// ---------------------------------------------------- spots de fouille
// Plein d'endroits a fouiller : une petite animation (poussiere + etincelles)
// et un texte clair a chaque fois. Les poissons ne sont JAMAIS ici !
const SEARCH_SPOTS = [
  // RDC
  { key: "marmite", floor: 0, pos: [17, 12], name: "La marmite de la cuisine",
    text: "Vous soulevez le couvercle : des choux, des marrons... et un gros nuage de vapeur bien parfumée. Aucun poisson dans la marmite !" },
  { key: "buffet", floor: 0, pos: [9, 16], name: "Le buffet de la salle à manger",
    text: "Nappes de fête, bougies, treize couverts supplémentaires... pas le moindre poisson dans le buffet !" },
  { key: "bottes", floor: 0, pos: [13, 8], name: "Les bottes de l'entrée",
    text: "Trois paires de bottes enneigées... et une souris qui s'y cache ! Pas le moindre poisson." },
  { key: "canape", floor: 0, pos: [10, 15], name: "Sous le coussin du canapé",
    text: "Pièces de monnaie, un ruban doré et beaucoup de poussière... toujours aucun poisson !" },
  { key: "cageot", floor: 0, pos: [9, 3], name: "Les cageots de la cour",
    text: "Du bois de chauffage, une pelle et une luge au nez glacé. Dehors, aucun poisson à l'horizon !" },
  { key: "bonhomme", floor: 0, pos: [9, 22], name: "Le bonhomme de neige",
    text: "Carotte, chapeau, écharpe... il n'a rien avalé, promis ! Les poissons ne sont pas dans la neige." },
  // 1er étage
  { key: "lit", floor: 1, pos: [9, 7], name: "Sous le lit de la chambre 2",
    text: "Un chausson solitaire, un magazine plié et trois moutons de poussière. Aucun poisson sous le lit !" },
  { key: "malle", floor: 1, pos: [9, 12], name: "La malle de la chambre 4",
    text: "Vêtements de fête, un vieux lutin et des guirlandes emmêlées... ni nageoires ni écailles !" },
  { key: "armoire", floor: 1, pos: [15, 12], name: "L'armoire de la bibliothèque",
    text: "Des romans, des cartes postales et une boule à neige... les poissons ne se cachent pas ici !" },
  { key: "baignoire", floor: 1, pos: [18, 13], name: "La salle de bain",
    text: "La baignoire est vide mais encore humide... juste un savon et trois brosses. Pas un poisson !" },
  // grenier
  { key: "cartons", floor: 2, pos: [10, 10], name: "Les cartons du grenier",
    text: "Boules de Noël, guirlandes, un lutin en papier... les poissons ne sont pas dans les cartons !" },
  { key: "chapeaux", floor: 2, pos: [12, 7], name: "La malle à chapeaux",
    text: "Un chapeau claque, un bonnet péruvien, un chapeau melon... aucune écaille à l'horizon !" },
  { key: "coffre", floor: 2, pos: [14, 7], name: "Le coffre à jouets",
    text: "Sabots de renne, couronne de l'étoile, un vieux train en bois... que des jouets, pas de poissons !" },
];

// ------------------------------------- niveau bonus « Moustache » (plateforme)
// Premier coup de balai sur le chat : boule de neige -> niveau style Mario.
// Les mechants sont des petits chats, on ecrase en leur sautant dessus ;
// l'etoile du bout donne un indice bonus pour l'enquete.

const PLAT = {
  TILE: 32, W: 96, H: 15, name: "Le jardin des cadeaux", catSpeed: 0.9, checkpoint: [42, 13],
  grounds: [[0, 18], [20, 39], [41, 64], [66, 96]],
  platforms: [[8, 11, 5], [24, 9, 5], [34, 7, 5], [46, 11, 5], [56, 8, 5], [70, 10, 5], [80, 8, 5], [88, 10, 3]],
  cats: [[13, 13, 3], [26, 8, 1], [30, 13, 3], [49, 13, 2], [58, 7, 1], [72, 13, 3], [81, 7, 1], [86, 13, 3]],
  gifts: [[10, 10], [26, 8], [36, 6], [48, 10], [58, 7], [72, 9], [82, 7], [89, 9]],
  star: [93, 11],
};
const PLAT2 = {
  TILE: 32, W: 104, H: 15, name: "Les toits de Moustache", catSpeed: 1.25, checkpoint: [55, 13],
  grounds: [[0, 15], [18, 33], [36, 51], [54, 69], [72, 88], [90, 104]],
  platforms: [[7, 11, 4], [20, 9, 4], [28, 11, 3], [39, 7, 4], [47, 10, 3], [58, 8, 4], [65, 11, 3], [76, 7, 4], [84, 9, 3], [94, 8, 4]],
  cats: [[11, 13, 2], [23, 8, 1], [29, 13, 2], [42, 6, 1], [48, 13, 1], [60, 7, 1], [66, 13, 1], [79, 6, 1], [84, 13, 1], [96, 13, 3]],
  gifts: [[8, 10], [21, 8], [29, 10], [40, 6], [48, 9], [59, 7], [66, 10], [77, 6], [85, 8], [95, 7]],
  star: [101, 11],
};
const plat = {
  p: null, cats: [], gifts: [], cam: 0, hearts: 3, got: 0, level: 1, checkpoint: false, coyote: 0,
  introT: 0, winT: 0, invulnT: 0, safeX: 0, safeY: 0, flakes: [],
};
for (let i = 0; i < 70; i++) {
  plat.flakes.push([Math.random() * WIDTH, Math.random() * HEIGHT,
                    0.35 + Math.random() * 0.9, Math.random() * Math.PI * 2]);
}
function platConfig() {
  return plat.level === 2 ? PLAT2 : PLAT;
}
function platSolid(tx, ty) {
  const L = platConfig();
  if (ty === L.H - 1) return L.grounds.some(g => tx >= g[0] && tx < g[1]);
  return L.platforms.some(p => ty === p[1] && tx >= p[0] && tx < p[0] + p[2]);
}
function startPlatIntro() {
  game.state = "platintro";
  plat.introT = 0; plat.level = 1;
  game.banner = "";
}
function initPlat(level) {
  plat.level = level === 2 ? 2 : 1;
  const L = platConfig();
  plat.p = { x: 2 * 32, y: 13 * 32 - 28, w: 20, h: 28, vx: 0, vy: 0, onGround: false, face: 1, coyote: 0 };
  plat.cats = L.cats.map(c => ({ hx: c[0], range: c[2], x: c[0] * 32 + 4, y: c[1] * 32 + 14, dir: -1, dead: false }));
  plat.gifts = L.gifts.map(g => ({ tx: g[0], ty: g[1], got: false }));
  plat.cam = 0; plat.camY = Math.max(0, L.H * 32 - MG_BOTTOM / MG_PS); plat.hearts = 3; plat.got = 0; plat.invulnT = 0;
  plat.safeX = plat.p.x; plat.safeY = plat.p.y; plat.checkpoint = false; plat.coyote = 0;
  game.banner = "Niveau " + plat.level + " · " + L.name + " !";
  setMusic("plat");
}
function platHurt() {
  if (plat.invulnT > 0) return;
  plat.invulnT = 1.2;
  plat.hearts--;
  sfxHurt();
  plat.p.vy = -7;
  if (plat.hearts <= 0) {
    plat.hearts = 3;
    plat.p.x = plat.safeX; plat.p.y = plat.safeY; plat.p.vx = 0; plat.p.vy = 0;
    game.banner = plat.checkpoint ? "Checkpoint ! On repart du drapeau !" : "Moustache rit ! On recommence...";
  } else {
    game.banner = "Aie ! Encore " + plat.hearts + " coeur" + (plat.hearts > 1 ? "s" : "") + " !";
  }
}
function updatePlat() {
  const p = plat.p, L = platConfig();
  if (plat.invulnT > 0) plat.invulnT -= 1 / 60;
  p.coyote = p.onGround ? 0.1 : Math.max(0, (p.coyote || 0) - 1 / 60);
  const [dx] = moveAxes();
  p.vx = dx * 3.2;
  if (dx !== 0) p.face = dx;
  const up = pressed.has("ArrowUp") || pressed.has("KeyW") || pressed.has("KeyZ") ||
             pressed.has("Space") || pressed.has("KeyE") || touchHeld.has("ArrowUp");
  if (up && (p.onGround || p.coyote > 0)) { p.vy = -12.2; p.onGround = false; p.coyote = 0; sfxJump(); }
  p.vy = Math.min(p.vy + 0.55, 12);
  p.x += p.vx;
  const hy = p.vy < 0 ? p.y + 6 : p.y;
  for (const [cx, cy] of [[p.x, hy], [p.x + p.w - 1, hy], [p.x, p.y + p.h - 1], [p.x + p.w - 1, p.y + p.h - 1]]) {
    const tx = Math.floor(cx / 32), ty = Math.floor(cy / 32);
    if (platSolid(tx, ty)) {
      if (p.vx > 0) p.x = tx * 32 - p.w; else if (p.vx < 0) p.x = (tx + 1) * 32;
      break;
    }
  }
  p.y += p.vy;
  p.onGround = false;
  for (const [cx, cy] of [[p.x + 2, p.y], [p.x + p.w - 3, p.y], [p.x + 2, p.y + p.h], [p.x + p.w - 3, p.y + p.h]]) {
    const tx = Math.floor(cx / 32), ty = Math.floor(cy / 32);
    if (platSolid(tx, ty)) {
      if (p.vy > 0) { p.y = ty * 32 - p.h; p.onGround = true; }
      else p.y = (ty + 1) * 32;
      p.vy = 0;
      break;
    }
  }
  if (!p.onGround && p.vy > 0) {
    const fy = p.y + p.h, fty = Math.floor(fy / 32);
    if (fy - fty * 32 <= 12) {
      const sL = platSolid(Math.floor((p.x - 4) / 32), fty);
      const sR = platSolid(Math.floor((p.x + p.w + 4) / 32), fty);
      if (sR && !sL && p.vx > 0) { p.x += 8; p.y = fty * 32 - p.h; p.vy = 0; p.onGround = true; }
      else if (sL && !sR && p.vx < 0) { p.x -= 8; p.y = fty * 32 - p.h; p.vy = 0; p.onGround = true; }
    }
  }
  if (!plat.checkpoint && p.onGround && p.x + p.w / 2 >= L.checkpoint[0] * 32) {
    plat.checkpoint = true; plat.safeX = p.x; plat.safeY = p.y;
    sfxSparkle(); game.banner = "Checkpoint atteint ! Les prochains essais repartiront du drapeau.";
  }
  if (p.y > (L.H + 2) * 32) {
    p.x = plat.safeX; p.y = plat.safeY - 40; p.vx = 0; p.vy = 0; p.coyote = 0; platHurt();
  }
  for (const c of plat.cats) {
    if (c.dead) continue;
    c.x += c.dir * L.catSpeed;
    const minX = (c.hx - c.range) * 32 + 4, maxX = (c.hx + c.range) * 32 + 4;
    if (c.x < minX) { c.x = minX; c.dir = 1; }
    if (c.x > maxX) { c.x = maxX; c.dir = -1; }
    if (Math.abs((p.x + p.w / 2) - (c.x + 12)) < 24 && Math.abs((p.y + p.h) - (c.y + 14)) < 22) {
      if (p.vy > 0 && p.y + p.h < c.y + 18) { c.dead = true; p.vy = -8; sfxStomp(); }
      else platHurt();
    }
  }
  for (const gf of plat.gifts) {
    if (gf.got) continue;
    if (Math.abs((p.x + 10) - (gf.tx * 32 + 16)) < 26 && Math.abs((p.y + 14) - (gf.ty * 32 + 16)) < 30) {
      gf.got = true; plat.got++; sfxSparkle();
      if (plat.got % 4 === 0 && plat.hearts < 3) {
        plat.hearts++; game.banner = "4 cadeaux : un coeur offert !";
      }
    }
  }
  const [sx, sy] = L.star;
  if (Math.abs((p.x + 10) - (sx * 32 + 16)) < 34 && Math.abs((p.y + 14) - (sy * 32 + 16)) < 52) {
    game.state = "platwin"; plat.winT = 0; sfxFanfare();
  }
  const vw2 = VIEW_W / MG_PS, vh2 = MG_BOTTOM / MG_PS;
  plat.cam = Math.max(0, Math.min(p.x + 10 - vw2 * 0.42, L.W * 32 - vw2));
  const tyCam = Math.max(0, Math.min(p.y + 14 - vh2 * 0.65, L.H * 32 - vh2));
  plat.camY += (tyCam - plat.camY) * 0.12;
}
function continuePlat() {
  if (plat.level === 1) { initPlat(2); game.state = "plat"; }
  else finishPlat();
}
function finishPlat() {
  game.state = "play";
  game.banner = "Indice bonus note au journal (J) !";
  game.journal.push("[BONUS etoile] Moustache file toujours vers le GRENIER, droit sur le vieil aquarium !");
  const chat = CRITTERS.find(c => c.key === "chat");
  chat.x = chat.home[0] * TILE + 16; chat.y = chat.home[1] * TILE + 16;
  chat.fleeT = 0.8; chat.fleeDx = 1; chat.fleeDy = 0;
  game.player.x = chat.x - 44; game.player.y = chat.y - 6;
  game.cam = null; game.camFloor = -1;
  setMusicFloor(game.floor);
}
function platHeart(g, x, y, s, full) {
  g.fillStyle = full ? "#e65a5a" : "#4a3040";
  g.beginPath();
  g.arc(x - s * 0.35, y - s * 0.25, s * 0.38, 0, Math.PI * 2);
  g.arc(x + s * 0.35, y - s * 0.25, s * 0.38, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.moveTo(x - s * 0.72, y - s * 0.1);
  g.lineTo(x, y + s * 0.65);
  g.lineTo(x + s * 0.72, y - s * 0.1);
  g.closePath(); g.fill();
}
function drawPlat(t) {
  const g = ctx, L = platConfig();
  const LVL_Y = MG_BOTTOM - L.H * 32;
  if (game.state === "platintro") {
    // transition surprise : boule de neige qui avale l'ecran
    g.fillStyle = "#0b0912"; g.fillRect(0, 0, WIDTH, HEIGHT);
    const k = Math.min(1, plat.introT / 2.4);
    const cx = WIDTH / 2, cy = HEIGHT / 2;
    const grad = g.createRadialGradient(cx, cy, 10, cx, cy, 60 + 620 * k);
    grad.addColorStop(0, "rgba(245,250,255,0.95)");
    grad.addColorStop(0.7, "rgba(200,220,250,0.75)");
    grad.addColorStop(1, "rgba(200,220,250,0)");
    g.fillStyle = grad;
    g.beginPath(); g.arc(cx, cy, 60 + 620 * k, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 44; i++) {
      const a = t / 280 + i * 0.61;
      const r = 24 + i * 8.5;
      g.fillStyle = i % 3 ? "rgba(150,190,245,0.85)" : "#e65a5a";
      g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.62, 3.2, 0, Math.PI * 2); g.fill();
    }
    g.textAlign = "center";
    g.font = "bold 40px Georgia, 'Times New Roman', serif";
    g.fillStyle = "#26356b";
    g.fillText("Le balai a frappe trop fort !", cx, cy - 74);
    g.font = "bold 22px ui-monospace, Menlo, monospace";
    g.fillStyle = "#1c2a5e";
    g.fillText("Moustache vous aspire dans sa boule de neige magique...", cx, cy - 24);
    g.font = "bold 19px ui-monospace, Menlo, monospace";
    g.fillStyle = "#41509a";
    g.fillText("Fleches = courir   Haut / E = sauter   Ecrasez les petits chats !", cx, cy + 40);
    g.textAlign = "left";
    return;
  }
  // ciel de nuit + etoiles + lune
  const sky = g.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, "#0a0e2a"); sky.addColorStop(1, "#252c58");
  g.fillStyle = sky; g.fillRect(0, 0, WIDTH, HEIGHT);
  for (let i = 0; i < 60; i++) {
    const sx = (Math.sin(i * 57.3) * 0.5 + 0.5) * WIDTH;
    const sy = (Math.sin(i * 23.7) * 0.5 + 0.5) * LVL_Y;
    g.fillStyle = "rgba(255,255,240," + (0.3 + 0.5 * Math.abs(Math.sin(t / 700 + i))) + ")";
    g.fillRect(sx, sy, 2, 2);
  }
  g.fillStyle = "#f4ecd0";
  g.beginPath(); g.arc(WIDTH - 110, 80, 34, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#252c58";
  g.beginPath(); g.arc(WIDTH - 124, 70, 30, 0, Math.PI * 2); g.fill();

  const PS = MG_PS, vw = VIEW_W / PS, vh = MG_BOTTOM / PS;
  const cam = Math.max(0, Math.min(plat.cam, L.W * 32 - vw));
  const camY = Math.max(0, Math.min(plat.camY, L.H * 32 - vh));
  g.save();
  g.scale(PS, PS);
  g.translate(-cam, -camY);

  // sapins lointains (decor)
  for (let tx = 3; tx < L.W; tx += 11) {
    const bx = tx * 32;
    g.fillStyle = "#1c2c48";
    for (let l = 0; l < 3; l++) {
      g.beginPath();
      g.moveTo(bx, 12 * 32 - l * 22 - 34);
      g.lineTo(bx - 22 + l * 4, 12 * 32 - l * 22);
      g.lineTo(bx + 22 - l * 4, 12 * 32 - l * 22);
      g.closePath(); g.fill();
    }
  }

  // sol de neige + plates-formes cadeaux
  const t0 = Math.floor(cam / 32) - 1, t1 = t0 + vw / 32 + 3;
  for (let ty = 0; ty < L.H; ty++) {
    for (let tx = Math.max(0, t0); tx < Math.min(L.W, t1); tx++) {
      if (!platSolid(tx, ty)) continue;
      const px = tx * 32, py = ty * 32;
      if (ty === L.H - 1) {
        g.fillStyle = "#dfe9fb"; g.fillRect(px, py, 32, 32);
        g.fillStyle = "#ffffff"; g.fillRect(px, py, 32, 7);
        g.fillStyle = "#b8c8e8"; g.fillRect(px, py + 28, 32, 4);
        g.fillStyle = "#c8d6f0"; g.fillRect(px + ((tx * 7) % 5), py + 14, 3, 3);
      } else {
        g.fillStyle = "#a8402f"; g.fillRect(px, py, 32, 32);
        g.fillStyle = "#c8523c"; g.fillRect(px + 2, py + 2, 28, 28);
        g.fillStyle = "#2e7a3c"; g.fillRect(px, py + 13, 32, 6);
        g.fillStyle = "#fad250"; g.fillRect(px + 13, py, 6, 32);
        g.fillStyle = "#ffffff"; g.fillRect(px, py, 32, 5);
      }
    }
  }

  const [cpx, cpy] = L.checkpoint, flagX = cpx * 32 + 16, flagY = cpy * 32 + 16;
  g.strokeStyle = "#f0e8d8"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(flagX, flagY + 30); g.lineTo(flagX, flagY - 48); g.stroke();
  g.fillStyle = plat.checkpoint ? "#78dc78" : "#fad250";
  g.beginPath(); g.moveTo(flagX, flagY - 48); g.lineTo(flagX + 34, flagY - 36); g.lineTo(flagX, flagY - 24); g.closePath(); g.fill();
  g.lineWidth = 1;
  // cadeaux
  for (const gf of plat.gifts) {
    if (gf.got) continue;
    const bx = gf.tx * 32 + 8, by = gf.ty * 32 + 12 + Math.sin(t / 250 + gf.tx) * 3;
    g.fillStyle = "#c8523c"; g.fillRect(bx, by, 18, 15);
    g.fillStyle = "#fad250"; g.fillRect(bx + 7, by, 4, 15); g.fillRect(bx, by + 6, 18, 3);
  }

  // etoile du but sur son sapin
  {
    const [sx, sy] = L.star;
    const bx = sx * 32 + 16, by = sy * 32 + 20;
    g.fillStyle = "#2e5a34"; g.fillRect(bx - 3, by, 6, 52);
    for (let l = 0; l < 3; l++) {
      g.beginPath();
      g.moveTo(bx, by - 34 + l * 22);
      g.lineTo(bx - 24 + l * 5, by + 6 + l * 22);
      g.lineTo(bx + 24 - l * 5, by + 6 + l * 22);
      g.closePath(); g.fill();
    }
    const pulse = 0.75 + 0.25 * Math.sin(t / 180);
    g.save(); g.translate(bx, by - 44); g.rotate(t / 900);
    g.fillStyle = hexA("#fad250", pulse);
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 9 : 20, a = i * Math.PI / 5 - Math.PI / 2;
      g[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath(); g.fill();
    g.restore();
  }

  // petits chats mechants
  for (const c of plat.cats) {
    if (c.dead) continue;
    const bob = Math.sin(t / 90 + c.x) * 1.5;
    const cx = c.x, cy = c.y + bob;
    g.strokeStyle = "#b06a28"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx - 10, cy + 8); g.quadraticCurveTo(cx - 20, cy, cx - 18, cy - 8); g.stroke();
    g.lineWidth = 1;
    g.fillStyle = "#e0923a";
    g.beginPath(); g.ellipse(cx + 2, cy + 8, 13, 8, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(cx + 12, cy + 2, 7, 0, Math.PI * 2); g.fill();
    g.beginPath();
    g.moveTo(cx + 7, cy - 3); g.lineTo(cx + 8, cy - 11); g.lineTo(cx + 12, cy - 4);
    g.moveTo(cx + 13, cy - 4); g.lineTo(cx + 17, cy - 11); g.lineTo(cx + 17, cy - 2);
    g.closePath(); g.fill();
    g.fillStyle = "#e65a5a"; g.fillRect(cx + 15, cy, 2, 2);
    g.fillStyle = "#2a2a30";
    const step = Math.sin(t / 80 + c.x) * 2;
    g.fillRect(cx - 8 + step, cy + 14, 3, 4); g.fillRect(cx + 8 - step, cy + 14, 3, 4);
  }

  // enqueteur
  drawPlayer(g, plat.p, plat.p.face);

  // flocons de neige (espace ecran)
  g.restore();
  for (const fl of plat.flakes) {
    fl[1] += fl[2]; fl[0] += Math.sin(t / 900 + fl[3]) * 0.4;
    if (fl[1] > HEIGHT) { fl[1] = -4; fl[0] = Math.random() * WIDTH; }
    g.fillStyle = "rgba(240,246,255,0.8)";
    g.fillRect(fl[0], fl[1], 2.5, 2.5);
  }

  for (let i = 0; i < 3; i++) platHeart(g, 26 + i * 26, 62, 18, i < plat.hearts);
  g.font = "bold 15px ui-monospace, Menlo, monospace";
  g.fillStyle = "#fad250";
  g.fillText("N" + plat.level + " · " + L.name, 14, 34);
  g.fillText("Cadeaux : " + plat.got + "/" + L.gifts.length + (plat.checkpoint ? " · ✓ drapeau" : ""), 14, 88);
  if (game.state === "platwin") {
    const k = Math.min(1, plat.winT / 0.5);
    g.fillStyle = "rgba(8,7,12," + 0.55 * k + ")";
    g.fillRect(0, 0, WIDTH, HEIGHT);
    g.textAlign = "center";
    g.font = "bold 42px Georgia, serif";
    g.fillStyle = "#fad250";
    g.fillText(plat.level === 1 ? "Niveau 1 réussi !" : "Les deux étoiles sont à toi !", WIDTH / 2, HEIGHT / 2 - 64 - (1 - k) * 30);
    g.font = "bold 21px ui-monospace, Menlo, monospace";
    g.fillStyle = "#f0e8d8";
    if (plat.level === 1) {
      g.fillText(plat.got + "/" + L.gifts.length + " cadeaux · " + (plat.checkpoint ? "drapeau atteint" : "sans checkpoint"), WIDTH / 2, HEIGHT / 2 - 6);
      g.fillStyle = "#fad250"; g.font = "bold 25px ui-monospace, Menlo, monospace";
      g.fillText("Niveau 2 : Les toits de Moustache", WIDTH / 2, HEIGHT / 2 + 62);
      g.fillStyle = "#9a94a8"; g.font = "bold 18px ui-monospace, Menlo, monospace";
      g.fillText("Plus de fosses, des chats plus vifs · E ou toucher", WIDTH / 2, HEIGHT / 2 + 110);
    } else {
      g.fillText("Moustache, dehors, a lache un INDICE pour l'enquete !", WIDTH / 2, HEIGHT / 2 - 6);
      g.font = "bold 26px ui-monospace, Menlo, monospace";
      g.fillStyle = "#fad250";
      g.fillText("INDICE : Moustache file toujours vers le GRENIER,", WIDTH / 2, HEIGHT / 2 + 62);
      g.fillText("droit sur le vieil aquarium !", WIDTH / 2, HEIGHT / 2 + 96);
      g.font = "bold 17px ui-monospace, Menlo, monospace";
      g.fillStyle = "#9a94a8";
      g.fillText("(J pour le journal · E ou toucher pour continuer)", WIDTH / 2, HEIGHT / 2 + 130);
    }
    g.textAlign = "left";
  }
  drawExitButton();
}

// ------------------------------------- niveau bonus \u00ab souris \u00bb (casse-briques)
// Premier coup de balai sur la souris : boule de No\u00ebl -> niveau type Arkanoid.
// Raquette-tra\u00eeneau d\u00e9pla\u00e7able, boule de No\u00ebl, briques-colis ; cadeaux qui
// tombent : rouge = canon (E), or = canon double, vert = raquette double ;
// les briques \u00e9toil\u00e9es explosent en multiballes ; toutes les briques
// cass\u00e9es -> l'indice bonus pour l'enqu\u00eate.

const ARK = { COLS: 10, ROWS: 6, BW: 92, BH: 42, GAP: 2, TOP: 96, LEFT: 14 };
const ARK_GIFTS = { "0,6": "pad2", "2,2": "canon", "2,9": "canon2", "4,1": "canon", "4,5": "pad2" };
const ARK_EXPLO = new Set(["0,2", "1,4", "1,7", "3,3", "3,8", "5,0", "5,6", "5,9"]);
const ARK_ROWS = ["#dfe9f2", "#c0392b", "#2e6e3c", "#c9a227", "#c0392b", "#2e6e3c"];
const ARK2_MASK = ["..xxxxxx..", ".xxxxxxxx.", "xxxxxxxxxx", "xxxxxxxxxx", ".xxxxxxxx.", "..xxxxxx.."];
const ARK2_GIFTS = { "0,2": "canon", "0,5": "pad2", "1,8": "canon2", "3,4": "pad2", "5,3": "canon" };
const ARK2_EXPLO = new Set(["0,3", "1,4", "2,2", "2,7", "3,5", "4,1", "4,8", "5,4"]);
const ARK2_ARMOR = new Set(["0,4", "1,2", "1,7", "2,0", "2,4", "2,5", "2,9", "3,3", "3,8", "4,4", "5,2", "5,5"]);
const ark = {
  pad: { x: WIDTH / 2, w: 120, gun: 0, cool: 0 }, basePad: 120,
  pad2T: 0, balls: [], bullets: [], drops: [], bricks: [], left: 0, total: 0, hearts: 3, level: 1,
  introT: 0, winT: 0, flakes: [],
};
for (let i = 0; i < 50; i++) {
  ark.flakes.push([Math.random() * WIDTH, Math.random() * HEIGHT,
                   0.4 + Math.random() * 1.0, Math.random() * Math.PI * 2]);
}
function startArkIntro() {
  game.state = "arkintro";
  ark.introT = 0; ark.level = 1;
  game.banner = "";
}
function arkCell(level, r, c) {
  const key = r + "," + c;
  if (level === 2) {
    if (ARK2_MASK[r][c] !== "x") return null;
    if (ARK2_GIFTS[key]) return { kind: "g", bonus: ARK2_GIFTS[key] };
    if (ARK2_EXPLO.has(key)) return { kind: "x", bonus: null };
    if (ARK2_ARMOR.has(key)) return { kind: "a", bonus: null };
    return { kind: "n", bonus: null };
  }
  if (ARK_GIFTS[key]) return { kind: "g", bonus: ARK_GIFTS[key] };
  if (ARK_EXPLO.has(key)) return { kind: "x", bonus: null };
  return { kind: "n", bonus: null };
}
function initArk(level) {
  ark.level = level === 2 ? 2 : 1;
  ark.bricks = [];
  for (let r = 0; r < ARK.ROWS; r++) {
    for (let c = 0; c < ARK.COLS; c++) {
      const cell = arkCell(ark.level, r, c);
      if (!cell) continue;
      ark.bricks.push({ x: ARK.LEFT + c * (ARK.BW + ARK.GAP), y: ARK.TOP + r * (ARK.BH + 4),
                        w: ARK.BW, h: ARK.BH, cx: c, cy: r, kind: cell.kind, bonus: cell.bonus,
                        hp: cell.kind === "a" ? 2 : 1 });
    }
  }
  ark.left = ark.bricks.length; ark.total = ark.bricks.length;
  ark.basePad = ark.level === 2 ? 100 : 120;
  ark.pad = { x: WIDTH / 2, w: ark.basePad, gun: 0, cool: 0 };
  ark.pad2T = 0; ark.balls = []; ark.bullets = []; ark.drops = []; ark.hearts = 3;
  stickArkBall();
  game.banner = ark.level === 2 ? "Niveau 2 · Les briques bleues résistent à deux chocs !" : "Cassez les briques et attrapez les cadeaux !";
  setMusic("ark");
}
function stickArkBall() {
  ark.balls = [{ x: ark.pad.x, y: MG_BOTTOM - 165 - 10, vx: 0, vy: 0, stuck: 90 }];
}
function shootArk() {
  const st = ark.balls.find(b => b.stuck > 0);
  if (st) {
    st.stuck = 0; st.vx = ark.level === 2 ? 3.4 : 2.9; st.vy = ark.level === 2 ? -6.4 : -5.7;
    sfxLaser();
    return;
  }
  if (ark.pad.gun > 0 && ark.pad.cool <= 0) {
    ark.pad.cool = 16;
    const py = MG_BOTTOM - 165 - 16;
    if (ark.pad.gun === 1) ark.bullets.push({ x: ark.pad.x, y: py });
    else {
      ark.bullets.push({ x: ark.pad.x - 14, y: py });
      ark.bullets.push({ x: ark.pad.x + 14, y: py });
    }
  }
}
function hitBrick(br, src) {
  const i = ark.bricks.indexOf(br);
  if (i < 0) return;
  if (br.kind === "a" && br.hp > 1) { br.hp--; sfxBlip(180); return; }
  ark.bricks.splice(i, 1);
  ark.left--;
  sfxBlip(520 + (br.cy % 6) * 90);
  if (br.kind === "g") ark.drops.push({ x: br.x + br.w / 2, y: br.y + br.h / 2, bonus: br.bonus });
  if (br.kind === "x") explode(br.cx, br.cy, src === "ball");
}
function explode(cx, cy, multiball) {
  sfxBoom();
  if (multiball) {
    const bx = ARK.LEFT + cx * (ARK.BW + ARK.GAP) + ARK.BW / 2;
    const by = ARK.TOP + cy * (ARK.BH + 4) + ARK.BH / 2;
    for (const s of [-1, 1]) {
      if (ark.balls.length >= 6) break;
      ark.balls.push({ x: bx, y: by, vx: s * 4.2, vy: -6.5, stuck: 0 });
    }
  }
  const q = [[cx, cy]];
  const seen = new Set([cx + "," + cy]);
  while (q.length) {
    const [qx, qy] = q.shift();
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const c2 = qx + dc, r2 = qy + dr;
        if (c2 < 0 || c2 >= ARK.COLS || r2 < 0 || r2 >= ARK.ROWS) continue;
        const key = c2 + "," + r2;
        if (seen.has(key)) continue;
        seen.add(key);
        const br = ark.bricks.find(b => b.cx === c2 && b.cy === r2);
        if (!br) continue;
        if (br.kind === "a" && br.hp > 1) { br.hp--; continue; }
        ark.bricks.splice(ark.bricks.indexOf(br), 1);
        ark.left--;
        if (br.kind === "g") ark.drops.push({ x: br.x + br.w / 2, y: br.y + br.h / 2, bonus: br.bonus });
        if (br.kind === "x") q.push([c2, r2]);
      }
    }
  }
}
function updateArk() {
  if (game.state !== "ark") return;
  const pad = ark.pad, R = 16;
  // raquette-tra\u00eeneau (double si bonus actif)
  if (ark.pad2T > 0) { ark.pad2T--; pad.w = ark.basePad + 80; } else pad.w = ark.basePad;
  if (pad.cool > 0) pad.cool--;
  const [dx] = moveAxes();
  pad.x = Math.max(pad.w / 2 + 8, Math.min(pad.x + dx * 6.5, WIDTH - pad.w / 2 - 8));
  // balles
  for (const b of ark.balls.slice()) {
    if (b.stuck > 0) {
      b.x = pad.x; b.y = MG_BOTTOM - 165 - 10;
      b.stuck--;
      if (b.stuck === 0) { b.vx = ark.level === 2 ? 4.2 : 3.7; b.vy = ark.level === 2 ? -8.7 : -7.9; }
      continue;
    }
    b.x += b.vx; b.y += b.vy;
    if (b.x < 8 + R) { b.x = 8 + R; b.vx = Math.abs(b.vx); }
    if (b.x > WIDTH - 8 - R) { b.x = WIDTH - 8 - R; b.vx = -Math.abs(b.vx); }
    if (b.y < 70 + R) { b.y = 70 + R; b.vy = Math.abs(b.vy); }
    // rebond raquette : l'angle depend du point d'impact
    if (b.vy > 0 && b.y + R >= MG_BOTTOM - 165 && b.y + R <= MG_BOTTOM - 165 + 16 &&
        Math.abs(b.x - pad.x) <= pad.w / 2 + R) {
      const a = Math.max(-1, Math.min(1, (b.x - pad.x) / (pad.w / 2))) * Math.PI / 3;
      const rebound = ark.level === 2 ? 9.2 : 8.4;
      b.vx = rebound * Math.sin(a); b.vy = -rebound * Math.cos(a);
      b.y = MG_BOTTOM - 165 - R;
    }
    // briques : penetration minimale (AABB)
    for (const br of ark.bricks) {
      if (b.x + R <= br.x || b.x - R >= br.x + br.w || b.y + R <= br.y || b.y - R >= br.y + br.h) continue;
      const ox = Math.min(b.x + R - br.x, br.x + br.w - (b.x - R));
      const oy = Math.min(b.y + R - br.y, br.y + br.h - (b.y - R));
      if (ox < oy) { b.vx = -b.vx; b.x += b.vx > 0 ? ox : -ox; }
      else { b.vy = -b.vy; b.y += b.vy > 0 ? oy : -oy; }
      hitBrick(br, "ball");
      break;
    }
  }
  ark.balls = ark.balls.filter(b => b.y <= MG_BOTTOM + 20);
  // tirs du canon
  for (const bl of ark.bullets.slice()) {
    bl.y -= 9;
    if (bl.y < 60) { ark.bullets.splice(ark.bullets.indexOf(bl), 1); continue; }
    for (const br of ark.bricks) {
      if (bl.x >= br.x && bl.x <= br.x + br.w && bl.y >= br.y && bl.y <= br.y + br.h) {
        hitBrick(br, "shot");
        ark.bullets.splice(ark.bullets.indexOf(bl), 1);
        break;
      }
    }
  }
  // cadeaux qui tombent -> attrapes par la raquette
  for (const d of ark.drops.slice()) {
    d.y += 2.4;
    if (d.y > MG_BOTTOM + 20) { ark.drops.splice(ark.drops.indexOf(d), 1); continue; }
    if (Math.abs(d.x - pad.x) < pad.w / 2 + 10 && Math.abs(d.y - (MG_BOTTOM - 165)) < 18) {
      if (d.bonus === "canon") pad.gun = Math.max(pad.gun, 1);
      else if (d.bonus === "canon2") pad.gun = 2;
      else if (d.bonus === "pad2") ark.pad2T = 1500;
      ark.drops.splice(ark.drops.indexOf(d), 1);
      sfxSparkle();
      game.banner = d.bonus === "pad2" ? "Raquette double !"
                  : d.bonus === "canon2" ? "Canon double (E) !" : "Canon (E) !";
    }
  }
  // balle perdue
  if (!ark.balls.length) {
    ark.hearts--;
    sfxHurt();
    if (ark.hearts <= 0) {
      initArk(ark.level);
      game.banner = "La souris rit ! On recommence le niveau " + ark.level + "...";
    } else {
      stickArkBall();
      game.banner = "Aie ! Encore " + ark.hearts + " coeur" + (ark.hearts > 1 ? "s" : "") + " !";
    }
  }
  // victoire : toutes les briques cassees
  if (ark.left <= 0) { game.state = "arkwin"; ark.winT = 0; sfxFanfare(); }
}
function continueArk() {
  if (ark.level === 1) { initArk(2); game.state = "ark"; }
  else finishArk();
}
function finishArk() {
  game.state = "play";
  game.banner = "Indice bonus not\u00e9 au journal (J) !";
  game.journal.push("[BONUS boules] La souris, dehors, glisse : on entend des bulles au GRENIER, c\u00f4t\u00e9 l'aquarium !");
  setMusicFloor(game.floor);
  const so = CRITTERS.find(c => c.key === "souris");
  so.x = so.home[0] * TILE + 16; so.y = so.home[1] * TILE + 16;
  so.fleeT = 0.8; so.fleeDx = 1; so.fleeDy = 0;
  game.player.x = so.x - 44; game.player.y = so.y - 6;
  game.cam = null; game.camFloor = -1;
  setMusicFloor(game.floor);
}
function drawArk(t) {
  const g = ctx;
  if (game.state === "arkintro") {
    // transition surprise : boule de No\u00ebl rouge/or qui avale l'ecran
    g.fillStyle = "#0b0912"; g.fillRect(0, 0, WIDTH, HEIGHT);
    const k = Math.min(1, ark.introT / 2.4);
    const cx = WIDTH / 2, cy = HEIGHT / 2;
    const rad = 60 + 620 * k;
    const grad = g.createRadialGradient(cx, cy, 10, cx, cy, rad);
    grad.addColorStop(0, "rgba(255,236,210,0.97)");
    grad.addColorStop(0.55, "rgba(226,88,68,0.9)");
    grad.addColorStop(0.8, "rgba(150,44,40,0.75)");
    grad.addColorStop(1, "rgba(150,44,40,0)");
    g.fillStyle = grad;
    g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(250,210,80,0.9)"; g.lineWidth = 5;
    g.beginPath(); g.arc(cx, cy, rad * 0.985, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 1;
    for (let i = 0; i < 48; i++) {
      const a = t / 240 + i * 0.53;
      const r = 26 + i * 8;
      g.fillStyle = i % 2 ? "#fad250" : "#e65a5a";
      g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.62, 3.4, 0, Math.PI * 2); g.fill();
    }
    g.textAlign = "center";
    g.font = "bold 40px Georgia, 'Times New Roman', serif";
    g.fillStyle = "#3a0f0c";
    g.fillText("Paf ! Trop fort, ce balai !", cx, cy - 84);
    g.font = "bold 22px ui-monospace, Menlo, monospace";
    g.fillStyle = "#5c1810";
    g.fillText("La souris file dans sa boule de No\u00ebl magique...", cx, cy - 34);
    g.font = "bold 19px ui-monospace, Menlo, monospace";
    g.fillStyle = "#4a1410";
    g.fillText("Cassez les briques ! Cadeaux : rouge = canon (E), or = canon double,", cx, cy + 34);
    g.fillText("vert = raquette double. Les briques \u00e9toil\u00e9es explosent en multiballes !", cx, cy + 64);
    g.textAlign = "left";
    return;
  }
  // ===== GALAXIE SPIRALE TYPE HUBBLE (M51 / Whirlpool) =====
  // ciel ultra-profond
  const deepSky = g.createLinearGradient(0, 0, 0, HEIGHT);
  deepSky.addColorStop(0, "#000003");
  deepSky.addColorStop(0.5, "#030614");
  deepSky.addColorStop(1, "#0a1230");
  g.fillStyle = deepSky; g.fillRect(0, 0, WIDTH, HEIGHT);

  const GCX = WIDTH * 0.5, GCY = HEIGHT * 0.42; // centre de la galaxie

  // --- halo externe de la galaxie ---
  let halo = g.createRadialGradient(GCX, GCY, 0, GCX, GCY, 420);
  halo.addColorStop(0, "rgba(255,230,180,0.35)");
  halo.addColorStop(0.25, "rgba(255,200,140,0.18)");
  halo.addColorStop(0.55, "rgba(160,140,255,0.10)");
  halo.addColorStop(0.8, "rgba(80,100,220,0.05)");
  halo.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = halo;
  g.beginPath(); g.arc(GCX, GCY, 420, 0, Math.PI * 2); g.fill();

  // --- noyau galactique brillant (type Seyfert) ---
  halo = g.createRadialGradient(GCX, GCY, 0, GCX, GCY, 90);
  halo.addColorStop(0, "rgba(255,255,240,0.95)");
  halo.addColorStop(0.3, "rgba(255,240,200,0.6)");
  halo.addColorStop(0.6, "rgba(255,210,140,0.25)");
  halo.addColorStop(1, "rgba(255,200,120,0)");
  g.fillStyle = halo;
  g.beginPath(); g.arc(GCX, GCY, 90, 0, Math.PI * 2); g.fill();

  // --- bras spiraux (2 bras logistiques dessinés en points) ---
  for (let arm = 0; arm < 2; arm++) {
    const armOffset = arm * Math.PI;
    for (let i = 0; i < 350; i++) {
      const t2 = i / 350; // 0 = centre, 1 = périphérie
      const angle = armOffset + t2 * 4.5 + Math.sin(t2 * 9 + arm) * 0.3;
      const radius = 15 + t2 * 380;
      const px = GCX + Math.cos(angle) * radius * 1.3; // ellipse
      const py = GCY + Math.sin(angle) * radius * 0.65;
      if (px < -5 || px > WIDTH + 5 || py < -5 || py > HEIGHT + 5) continue;
      // couleur : bleu jeune vers l'extérieur, blanc/jaune au centre
      const warm = t2 < 0.3;
      const a = (1 - t2) * 0.55 * (0.5 + 0.5 * Math.sin(t2 * 20 + arm * 3));
      g.fillStyle = warm
        ? "rgba(255,240,210," + a.toFixed(2) + ")"
        : "rgba(160,190,255," + a.toFixed(2) + ")";
      const ss = 1 + (1 - t2) * 2.5;
      g.fillRect(px, py, ss, ss);
    }
  }

  // --- nébuleuses roses (régions HII) le long des bras ---
  for (let i = 0; i < 14; i++) {
    const t2 = 0.15 + (i / 14) * 0.75;
    const arm = i % 2;
    const angle = arm * Math.PI + t2 * 4.5 + Math.sin(t2 * 7 + i) * 0.4;
    const radius = 20 + t2 * 360;
    const nx = GCX + Math.cos(angle) * radius * 1.3;
    const ny = GCY + Math.sin(angle) * radius * 0.65;
    const nr = 18 + (i % 4) * 8;
    const ng = g.createRadialGradient(nx, ny, 0, nx, ny, nr);
    ng.addColorStop(0, "rgba(255,100,160," + (0.25 + (i%3)*0.08).toFixed(2) + ")");
    ng.addColorStop(0.5, "rgba(220,60,140,0.12)");
    ng.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = ng;
    g.beginPath(); g.arc(nx, ny, nr, 0, Math.PI * 2); g.fill();
  }

  // --- poussière sombre (lanes) entre les bras ---
  for (let i = 0; i < 200; i++) {
    const t2 = i / 200;
    const arm = (i % 2) * Math.PI + 0.5;
    const angle = arm + t2 * 4.2;
    const radius = 25 + t2 * 370;
    const px = GCX + Math.cos(angle) * radius * 1.3;
    const py = GCY + Math.sin(angle) * radius * 0.65;
    g.fillStyle = "rgba(5,5,15," + (0.25 * (1-t2) + 0.1).toFixed(2) + ")";
    g.fillRect(px, py, 3, 3);
  }

  // --- étoiles de champ (premier plan) : grosses, nettes, SANS croix de diffraction ---
  for (let i = 0; i < 50; i++) {
    const sx = (Math.sin(i * 71.3 + 5.9) * 0.5 + 0.5) * WIDTH;
    const sy = ((Math.sin(i * 43.1 + 9.7) * 0.5 + 0.5) * HEIGHT + t * (0.5 + (i % 5) * 0.2)) % HEIGHT;
    const tw = 0.5 + 0.5 * Math.abs(Math.sin(t / 600 + i * 2.1));
    const sr = 1.5 + (i % 4) * 0.8;
    // halo doux
    const h2 = g.createRadialGradient(sx, sy, 0, sx, sy, sr * 5);
    h2.addColorStop(0, "rgba(255,255,255," + (0.35 * tw).toFixed(2) + ")");
    h2.addColorStop(1, "rgba(180,200,255,0)");
    g.fillStyle = h2;
    g.beginPath(); g.arc(sx, sy, sr * 5, 0, Math.PI * 2); g.fill();
    // noyau
    const cols = ["255,255,255", "255,235,200", "200,215,255", "255,210,230"];
    g.fillStyle = "rgba(" + cols[i % 4] + "," + (0.7 + 0.3 * tw).toFixed(2) + ")";
    g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill();
  }

  // --- petites étoiles de fond (200) ---
  for (let i = 0; i < 200; i++) {
    const sx = (Math.sin(i * 57.3 + 1.7) * 0.5 + 0.5) * WIDTH;
    const sy = ((Math.sin(i * 23.7 + 4.2) * 0.5 + 0.5) * HEIGHT + t * 0.2) % HEIGHT;
    g.fillStyle = "rgba(220,230,255," + (0.15 + 0.35 * Math.abs(Math.sin(t / 900 + i))).toFixed(2) + ")";
    g.fillRect(sx, sy, 1.3, 1.3);
  }

  // briques-colis (normales, cadeaux, explosives etoilees)
  for (const br of ark.bricks) {
    g.fillStyle = br.kind === "g" ? "#d9b23a" : br.kind === "a" ? (br.hp > 1 ? "#607d9e" : "#91a4b8") : ARK_ROWS[br.cy % ARK_ROWS.length];
    g.fillRect(br.x, br.y, br.w, br.h);
    g.fillStyle = "rgba(255,255,255,0.18)";
    g.fillRect(br.x, br.y, br.w, 3);
    g.fillStyle = "rgba(0,0,0,0.25)";
    g.fillRect(br.x, br.y + br.h - 4, br.w, 4);
    if (br.kind === "g") {
      g.fillStyle = "rgba(255,255,255,0.85)";
      g.fillRect(br.x + br.w / 2 - 3, br.y, 6, br.h);
      g.fillRect(br.x, br.y + br.h / 2 - 3, br.w, 6);
    } else if (br.kind === "x") {
      g.strokeStyle = "#fad250"; g.lineWidth = 2.5;
      g.strokeRect(br.x + 1.5, br.y + 1.5, br.w - 3, br.h - 3);
      g.lineWidth = 1;
      g.fillStyle = "#fad250";
      g.beginPath();
      g.moveTo(br.x + br.w / 2, br.y + 5);
      g.lineTo(br.x + br.w / 2 + 4.5, br.y + br.h / 2);
      g.lineTo(br.x + br.w / 2, br.y + br.h - 5);
      g.lineTo(br.x + br.w / 2 - 4.5, br.y + br.h / 2);
      g.closePath(); g.fill();
    } else if (br.kind === "a") {
      g.strokeStyle = "#d9ecff"; g.lineWidth = 3;
      g.strokeRect(br.x + 5, br.y + 5, br.w - 10, br.h - 10);
      g.beginPath(); g.moveTo(br.x + br.w * 0.35, br.y + 4); g.lineTo(br.x + br.w * 0.55, br.y + br.h * 0.45);
      g.lineTo(br.x + br.w * 0.42, br.y + br.h - 4); g.stroke();
      g.lineWidth = 1;
    }
  }
  // raquette-tra\u00eeneau + canon(s)
  const pad = ark.pad, pyPad = MG_BOTTOM - 165;
  g.fillStyle = "#b03028";
  g.fillRect(pad.x - pad.w / 2, pyPad, pad.w, 14);
  g.fillStyle = "#fad250";
  g.fillRect(pad.x - pad.w / 2, pyPad, pad.w, 3);
  g.strokeStyle = "#e8e2cf"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(pad.x - pad.w / 2 + 4, pyPad + 18); g.lineTo(pad.x + pad.w / 2 - 4, pyPad + 18); g.stroke();
  g.lineWidth = 1;
  if (pad.gun > 0) {
    g.fillStyle = "#5a4a3a";
    if (pad.gun === 1) g.fillRect(pad.x - 4, pyPad - 12, 8, 12);
    else { g.fillRect(pad.x - 16, pyPad - 12, 8, 12); g.fillRect(pad.x + 8, pyPad - 12, 8, 12); }
  }
  // boules de No\u00ebl (la bille)
  for (const b of ark.balls) {
    const gr = g.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, 16);
    gr.addColorStop(0, "#ffffff"); gr.addColorStop(1, "#b9c4d6");
    g.fillStyle = gr;
    g.beginPath(); g.arc(b.x, b.y, 16, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#c0392b"; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(b.x - 10, b.y + 1); g.lineTo(b.x + 10, b.y + 1); g.stroke();
    g.lineWidth = 1;
  }
  // tirs + cadeaux qui tombent
  for (const bl of ark.bullets) {
    g.fillStyle = "#fad250";
    g.beginPath(); g.arc(bl.x, bl.y, 3.5, 0, Math.PI * 2); g.fill();
  }
  const dropCols = { canon: "#c0392b", canon2: "#d9b23a", pad2: "#2e8b3c" };
  for (const d of ark.drops) {
    g.fillStyle = dropCols[d.bonus] || "#d9b23a";
    g.fillRect(d.x - 10, d.y - 8, 20, 16);
    g.fillStyle = "rgba(255,255,255,0.85)";
    g.fillRect(d.x - 2, d.y - 8, 4, 16);
    g.fillRect(d.x - 10, d.y - 2, 20, 4);
  }
  // HUD : coeurs, briques restantes, bonus actifs
  for (let i = 0; i < 3; i++) platHeart(g, 26 + i * 26, 30, 18, i < ark.hearts);
  g.font = "bold 15px ui-monospace, Menlo, monospace";
  g.textAlign = "left";
  g.fillStyle = "#f0e8d8";
  g.fillText("Briques : " + ark.left + "/" + ark.total, 100, 36);
  g.fillStyle = "#fad250"; g.font = "bold 14px ui-monospace, Menlo, monospace";
  g.fillText("NIVEAU " + ark.level + (ark.level === 2 ? " · briques blindées ×2" : ""), 100, 64);
  let bonusTxt = "";
  if (pad.gun === 1) bonusTxt = "Canon (E)";
  else if (pad.gun === 2) bonusTxt = "Canon double (E)";
  if (ark.pad2T > 0) bonusTxt += (bonusTxt ? "  \u00b7  " : "") + "Raquette double : " + Math.ceil(ark.pad2T / 60) + " s";
  if (bonusTxt) {
    g.textAlign = "right"; g.fillStyle = "#fad250";
    g.fillText(bonusTxt, WIDTH - 14, 36);
  }
  g.textAlign = "left";
  if (game.state === "arkwin") {
    const k = Math.min(1, ark.winT / 0.5);
    g.fillStyle = "rgba(8,7,12," + 0.55 * k + ")";
    g.fillRect(0, 0, WIDTH, HEIGHT);
    g.textAlign = "center";
    g.font = "bold 42px Georgia, serif";
    g.fillStyle = "#fad250";
    g.fillText(ark.level === 1 ? "Niveau 1 réussi !" : "Bravo ! La boule de Noël éclate...", WIDTH / 2, HEIGHT / 2 - 64 - (1 - k) * 30);
    g.font = "bold 21px ui-monospace, Menlo, monospace";
    g.fillStyle = "#f0e8d8";
    if (ark.level === 1) {
      g.fillText("Le mur de cadeaux est détruit !", WIDTH / 2, HEIGHT / 2 - 6);
      g.fillStyle = "#fad250"; g.font = "bold 26px ui-monospace, Menlo, monospace";
      g.fillText("Niveau 2 : les cadeaux blindés", WIDTH / 2, HEIGHT / 2 + 62);
      g.fillStyle = "#9a94a8"; g.font = "bold 18px ui-monospace, Menlo, monospace";
      g.fillText("Balle plus rapide, raquette plus courte · E ou toucher", WIDTH / 2, HEIGHT / 2 + 110);
    } else {
      g.fillText("La souris, dehors, a lâché un INDICE pour l'enquête !", WIDTH / 2, HEIGHT / 2 - 6);
      g.font = "bold 26px ui-monospace, Menlo, monospace";
      g.fillStyle = "#fad250";
      g.fillText("INDICE : on entend des bulles au GRENIER,", WIDTH / 2, HEIGHT / 2 + 62);
      g.fillText("côté de l'aquarium !", WIDTH / 2, HEIGHT / 2 + 96);
      g.font = "bold 17px ui-monospace, Menlo, monospace";
      g.fillStyle = "#9a94a8";
      g.fillText("(J pour le journal · E ou toucher pour continuer)", WIDTH / 2, HEIGHT / 2 + 130);
    }
    g.textAlign = "left";
  }
  drawExitButton();
}

// ------------------------------------- niveau bonus \u00ab araign\u00e9e \u00bb (invasion)
// Premier coup de balai sur l'araign\u00e9e : elle tisse sa toile -> niveau type
// Space Invaders de No\u00ebl. Un bonhomme de neige lanceur d\u00e9fend le grenier
// contre des araign\u00e9es qui descendent ; cadeaux qui tombent :
// rouge = tir double, or = tir triple, bleu = bouclier. L'indice est pour
// l'enqu\u00eate.

// bas de l'ecran de jeu des mini-jeux : remonte au-dessus des fleches
const MG_BOTTOM = TALL_VIEW ? Math.floor(HEIGHT * (WIN_H - 180) / WIN_H) : HEIGHT - 170;
const MG_PS = Math.min(2.2, MG_BOTTOM / (PLAT.H * 32));

const INV = {
  ROWS: 4, COLS: 8, CW: 64, CH: 40, GX: 10, GY: 16, TOP: 120, LEFT: 189,
  LINE: MG_BOTTOM - 170,
};
const INV2 = {
  ROWS: 5, COLS: 8, CW: 64, CH: 40, GX: 10, GY: 12, TOP: 108, LEFT: 189,
  LINE: MG_BOTTOM - 170,
};
const INV_BONUS = { "0,2": "double", "0,5": "triple", "1,4": "shield" };
const INV2_BONUS = { "0,1": "double", "0,6": "triple", "2,3": "shield", "3,5": "double" };
let INV_ACTIVE = INV, INV_BONUS_ACTIVE = INV_BONUS;
const inv = {
  p: null, aliens: [], shots: [], bombs: [], drops: [], bunkers: [], bursts: [],
  left: 0, total: 0, fx: 0, fy: 0, dir: 1, hearts: 3, level: 1,
  gun: 0, gunT: 0, shield: false, shieldT: 0, cool: 0, hurtT: 0,
  introT: 0, winT: 0,
};
function startInvIntro() {
  game.state = "invintro";
  inv.introT = 0; inv.level = 1; INV_ACTIVE = INV; INV_BONUS_ACTIVE = INV_BONUS;
  game.banner = "";
}
function initInv(level) {
  inv.level = level === 2 ? 2 : 1;
  INV_ACTIVE = inv.level === 2 ? INV2 : INV;
  INV_BONUS_ACTIVE = inv.level === 2 ? INV2_BONUS : INV_BONUS;
  inv.aliens = [];
  for (let r = 0; r < INV_ACTIVE.ROWS; r++) {
    for (let c = 0; c < INV_ACTIVE.COLS; c++) {
      const kind = r === 0 ? "reine" : (r < 3 ? "araignee" : "bebe");
      inv.aliens.push({ cx: c, cy: r, kind, alive: true, hp: inv.level === 2 && r === 0 ? 2 : 1,
        bonus: INV_BONUS_ACTIVE[r + "," + c] || null });
    }
  }
  inv.left = inv.aliens.length; inv.total = inv.aliens.length;
  inv.p = { x: WIDTH / 2, w: 62 };
  inv.fx = 0; inv.fy = 0; inv.dir = 1;
  inv.shots = []; inv.bombs = []; inv.drops = []; inv.bursts = [];
  inv.bunkers = [{ x: 180, hp: 6 }, { x: WIDTH / 2, hp: 6 }, { x: WIDTH - 180, hp: 6 }];
  inv.hearts = 3; inv.gun = 0; inv.gunT = 0; inv.shield = false; inv.shieldT = 0;
  inv.cool = 0; inv.hurtT = 0;
  game.banner = inv.level === 2 ? "Niveau 2 · La reine résiste à deux boules de neige !" : "Eclatez les toiles et attrapez les cadeaux !";
  setMusic("inv");
}
function alienXY(a) {
  return [INV_ACTIVE.LEFT + inv.fx + a.cx * (INV_ACTIVE.CW + INV_ACTIVE.GX),
          INV_ACTIVE.TOP + inv.fy + a.cy * (INV_ACTIVE.CH + INV_ACTIVE.GY)];
}
function shootInv() {
  if (inv.cool > 0) return;
  inv.cool = 18;
  sfxLaser();
  const py = MG_BOTTOM - 100;
  if (inv.gun === 0) {
    inv.shots.push({ x: inv.p.x, y: py, vx: 0 });
  } else if (inv.gun === 1) {
    inv.shots.push({ x: inv.p.x - 12, y: py, vx: 0 });
    inv.shots.push({ x: inv.p.x + 12, y: py, vx: 0 });
  } else {
    inv.shots.push({ x: inv.p.x, y: py, vx: 0 });
    inv.shots.push({ x: inv.p.x - 14, y: py + 6, vx: -1.6 });
    inv.shots.push({ x: inv.p.x + 14, y: py + 6, vx: 1.6 });
  }
}
function hitAlien(a, src) {
  if (!a.alive) return false;
  const [ax, ay] = alienXY(a);
  inv.bursts.push({ x: ax + INV_ACTIVE.CW / 2, y: ay + INV_ACTIVE.CH / 2, t: 0 });
  if (a.hp > 1) { a.hp--; sfxBlip(180); return true; }
  a.alive = false;
  inv.left--;
  sfxAlien();
  if (a.bonus) {
    inv.drops.push({ x: ax + INV_ACTIVE.CW / 2, y: ay + INV_ACTIVE.CH / 2, kind: a.bonus });
  }
  return true;
}
function hitPlayer() {
  if (inv.hurtT > 0) return;
  inv.hurtT = 1.2;
  inv.hearts--;
  sfxHurt();
  if (inv.hearts <= 0) {
    initInv(inv.level);
    game.banner = "L'araignée rit ! On recommence le niveau " + inv.level + "...";
  } else {
    game.banner = "Aie ! Encore " + inv.hearts + " coeur" + (inv.hearts > 1 ? "s" : "") + " !";
  }
}
function updateInv() {
  if (game.state !== "inv") return;
  // bonhomme de neige lanceur
  const [dx] = moveAxes();
  inv.p.x = Math.max(26 + inv.p.w / 2, Math.min(inv.p.x + dx * 5, WIDTH - 26 - inv.p.w / 2));
  if (inv.cool > 0) inv.cool--;
  if (inv.gunT > 0) { inv.gunT--; if (inv.gunT === 0) inv.gun = 0; }
  if (inv.shieldT > 0) { inv.shieldT--; if (inv.shieldT === 0) inv.shield = false; }
  if (inv.hurtT > 0) inv.hurtT -= 1 / 60;
  // la toile avance et descend
  const speed = (0.45 + (1 - inv.left / inv.total) * 2.6) * (inv.level === 2 ? 1.25 : 1);
  inv.fx += inv.dir * speed;
  const minX = INV_ACTIVE.LEFT + inv.fx, maxX = minX + (INV_ACTIVE.COLS - 1) * (INV_ACTIVE.CW + INV_ACTIVE.GX) + INV_ACTIVE.CW;
  if (minX < 24 || maxX > WIDTH - 24) { inv.dir *= -1; inv.fy += inv.level === 2 ? 20 : 16; }
  // invasion : la toile touche le sol -> repoussee et un coeur en moins
  for (const a of inv.aliens) {
    if (!a.alive) continue;
    const [, ay] = alienXY(a);
    if (ay + INV_ACTIVE.CH > INV_ACTIVE.LINE) { inv.fy = 0; hitPlayer(); break; }
  }
  // les araignees lachent des gouttes de soie
  if (Math.random() < (0.012 + (1 - inv.left / inv.total) * 0.02) * (inv.level === 2 ? 1.35 : 1)) {
    const alive = inv.aliens.filter(a => a.alive);
    if (alive.length) {
      const a = alive[Math.floor(Math.random() * alive.length)];
      const [ax, ay] = alienXY(a);
      inv.bombs.push({ x: ax + INV_ACTIVE.CW / 2, y: ay + INV_ACTIVE.CH });
    }
  }
  // boules de neige
  for (const s of inv.shots.slice()) {
    s.x += s.vx; s.y -= 8;
    if (s.y < 60 || s.x < 0 || s.x > WIDTH) { inv.shots.splice(inv.shots.indexOf(s), 1); continue; }
    for (const a of inv.aliens) {
      if (!a.alive) continue;
      const [ax, ay] = alienXY(a);
      if (s.x >= ax - 6 && s.x <= ax + INV_ACTIVE.CW + 6 && s.y >= ay - 6 && s.y <= ay + INV_ACTIVE.CH + 6) {
        hitAlien(a, "shot");
        inv.shots.splice(inv.shots.indexOf(s), 1);
        break;
      }
    }
  }
  // gouttes de soie -> bunkers de neige / bonhomme de neige
  const BY = MG_BOTTOM - 140;
  for (const b of inv.bombs.slice()) {
    b.y += 3.2 + (1 - inv.left / inv.total) + (inv.level === 2 ? 0.5 : 0);
    if (b.y > MG_BOTTOM + 10) { inv.bombs.splice(inv.bombs.indexOf(b), 1); continue; }
    let blocked = false;
    for (const bk of inv.bunkers) {
      if (bk.hp <= 0) continue;
      const w = 26 + bk.hp * 6, h = 10 + bk.hp * 2.6;
      if (Math.abs(b.x - bk.x) < w && b.y > BY - h && b.y < BY + h) {
        bk.hp--; blocked = true; break;
      }
    }
    if (blocked) { inv.bombs.splice(inv.bombs.indexOf(b), 1); continue; }
    if (inv.hurtT <= 0 && Math.abs(b.x - inv.p.x) < inv.p.w / 2 + 8 &&
        b.y > MG_BOTTOM - 118 && b.y < MG_BOTTOM - 40) {
      if (inv.shield) { inv.shield = false; inv.shieldT = 0; }
      else hitPlayer();
      inv.bombs.splice(inv.bombs.indexOf(b), 1);
    }
  }
  // cadeaux qui tombent -> attrapes par le bonhomme de neige
  for (const d of inv.drops.slice()) {
    d.y += 2.2;
    if (d.y > MG_BOTTOM + 20) { inv.drops.splice(inv.drops.indexOf(d), 1); continue; }
    if (Math.abs(d.x - inv.p.x) < inv.p.w / 2 + 16 && Math.abs(d.y - (MG_BOTTOM - 66)) < 28) {
      if (d.kind === "double") { inv.gun = 1; inv.gunT = 720; }
      else if (d.kind === "triple") { inv.gun = 2; inv.gunT = 720; }
      else if (d.kind === "shield") { inv.shield = true; inv.shieldT = 720; }
      inv.drops.splice(inv.drops.indexOf(d), 1);
      sfxSparkle();
      game.banner = d.kind === "double" ? "Tir double !"
                  : d.kind === "triple" ? "Tir triple !" : "Bouclier !";
    }
  }
  // éclats de toile (v73) : ils vieillissent et disparaissent
  for (const b2 of inv.bursts.slice()) {
    b2.t += 1 / 60;
    if (b2.t > 0.45) inv.bursts.splice(inv.bursts.indexOf(b2), 1);
  }
  // victoire : toile entierement deecharree
  if (inv.left <= 0) { game.state = "invwin"; inv.winT = 0; sfxFanfare(); }
}
function continueInv() {
  if (inv.level === 1) { initInv(2); game.state = "inv"; }
  else finishInv();
}
function finishInv() {
  game.state = "play";
  game.banner = "Indice bonus not\u00e9 au journal (J) !";
  game.journal.push("[BONUS toiles] L'araign\u00e9e, dehors, tisse sa toile au GRENIER : des bulles d'AQUARIUM s'y accrochent !");
  const ar = CRITTERS.find(c => c.key === "araignee");
  ar.x = ar.home[0] * TILE + 16; ar.y = ar.home[1] * TILE + 16;
  ar.fleeT = 0.8; ar.fleeDx = 1; ar.fleeDy = 0;
  game.player.x = ar.x - 44; game.player.y = ar.y - 6;
  game.cam = null; game.camFloor = -1;
  setMusicFloor(game.floor);
}
function drawInv(t) {
  const g = ctx;
  if (game.state === "invintro") {
    // transition surprise : la toile se tisse sur l'ecran
    g.fillStyle = "#0b0912"; g.fillRect(0, 0, WIDTH, HEIGHT);
    const k = Math.min(1, inv.introT / 2.4);
    const cx = WIDTH / 2, cy = HEIGHT / 2;
    g.strokeStyle = "rgba(235,235,245,0.8)"; g.lineWidth = 1.5;
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8;
      g.beginPath(); g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * 700 * k, cy + Math.sin(a) * 700 * k); g.stroke();
    }
    for (let s2 = 1; s2 <= 7; s2++) {
      const rr = 90 * s2 * k;
      if (rr < 8) continue;
      g.beginPath();
      for (let i = 0; i <= 16; i++) {
        const a = i * Math.PI / 8;
        const r2 = rr * (0.86 + 0.14 * (i % 2));
        const px = cx + Math.cos(a) * r2, py = cy + Math.sin(a) * r2 * 0.9;
        if (i) g.lineTo(px, py); else g.moveTo(px, py);
      }
      g.closePath(); g.stroke();
    }
    g.lineWidth = 1;
    // araignee qui descend au centre (v73 : plus grosse, bien visible)
    const sy = cy - 120 + 130 * k;
    g.strokeStyle = "#c9c2d6"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx, cy - 150); g.lineTo(cx, sy - 13); g.stroke();
    g.fillStyle = "#2c2430";
    g.beginPath(); g.ellipse(cx, sy, 17, 13, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(cx, sy - 14, 8, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#ff5a5a";
    g.beginPath(); g.arc(cx - 3, sy - 15, 2, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(cx + 3, sy - 15, 2, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#4a4252"; g.lineWidth = 2.5;
    for (const s3 of [-2, -1, 1, 2]) {
      g.beginPath(); g.moveTo(cx, sy);
      g.lineTo(cx + s3 * 14, sy - 10 + Math.abs(s3) * 1.5);
      g.lineTo(cx + s3 * 22, sy + 11); g.stroke();
    }
    g.lineWidth = 1;
    g.textAlign = "center";
    g.font = "bold 40px Georgia, 'Times New Roman', serif";
    g.fillStyle = "#e8e2f0";
    g.fillText("L'araign\u00e9e n'a pas aim\u00e9 le balai !", cx, cy - 190);
    g.font = "bold 22px ui-monospace, Menlo, monospace";
    g.fillStyle = "#cfc8dc";
    g.fillText("Elle tisse sa toile sur tout le grenier...", cx, cy + 190);
    g.font = "bold 19px ui-monospace, Menlo, monospace";
    g.fillStyle = "#a89fbc";
    g.fillText("Eclatez les toiles ! Cadeaux : rouge = tir double (E), or = tir triple, bleu = bouclier.", cx, cy + 226);
    g.fillText("Ne laissez pas les araign\u00e9es descendre jusqu'au sol !", cx, cy + 254);
    g.textAlign = "left";
    return;
  }
  // grenier : bois sombre, poutres, guirlande, coin de toile
  const sky = g.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, "#171019"); sky.addColorStop(1, "#261b14");
  g.fillStyle = sky; g.fillRect(0, 0, WIDTH, HEIGHT);
  g.fillStyle = "#2c2018";
  g.fillRect(0, 0, WIDTH, 24); g.fillRect(0, 86, WIDTH, 10);
  g.fillStyle = "rgba(0,0,0,0.28)";
  for (let x = 40; x < WIDTH; x += 160) g.fillRect(x, 24, 10, 62);
  const fest = ["#e65a5a", "#3aa050", "#fad250"];
  for (let x = 10, i = 0; x < WIDTH; x += 46, i++) {
    g.fillStyle = fest[i % 3];
    g.beginPath(); g.arc(x, 40 + Math.sin(x / 90) * 6, 4, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = "rgba(220,220,235,0.22)";
  for (let i = 1; i <= 4; i++) {
    g.beginPath(); g.arc(0, 0, i * 46, 0, Math.PI / 2); g.stroke();
  }
  for (let i = 0; i < 26; i++) {
    const px = (Math.sin(i * 71.3) * 0.5 + 0.5) * WIDTH;
    const py = (Math.sin(i * 37.7) * 0.5 + 0.5) * HEIGHT;
    g.fillStyle = "rgba(255,240,210," + (0.08 + 0.14 * Math.abs(Math.sin(t / 900 + i))) + ")";
    g.fillRect(px, py, 2, 2);
  }
  // grande toile de fond derrière les araignées (v73)
  const webCx = INV_ACTIVE.LEFT + inv.fx + ((INV_ACTIVE.COLS - 1) * (INV_ACTIVE.CW + INV_ACTIVE.GX) + INV_ACTIVE.CW) / 2;
  const webCy = INV_ACTIVE.TOP + inv.fy + ((INV_ACTIVE.ROWS - 1) * (INV_ACTIVE.CH + INV_ACTIVE.GY) + INV_ACTIVE.CH) / 2;
  g.strokeStyle = "rgba(230,230,245,0.10)"; g.lineWidth = 1;
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    g.beginPath(); g.moveTo(webCx, webCy);
    g.lineTo(webCx + Math.cos(a) * 430, webCy + Math.sin(a) * 310); g.stroke();
  }
  for (let r2 = 1; r2 <= 5; r2++) {
    g.beginPath();
    for (let i = 0; i <= 12; i++) {
      const a = i * Math.PI / 6;
      const px = webCx + Math.cos(a) * r2 * 86, py = webCy + Math.sin(a) * r2 * 62;
      if (i) g.lineTo(px, py); else g.moveTo(px, py);
    }
    g.stroke();
  }
  // araignees de la toile (v73 : bien plus grosses, reine avec couronne)
  for (const a of inv.aliens) {
    if (!a.alive) continue;
    const [ax, ay] = alienXY(a);
    const s = a.kind === "bebe" ? 0.95 : a.kind === "reine" ? 1.6 : 1.4;
    const cx2 = ax + INV_ACTIVE.CW / 2, cy2 = ay + INV_ACTIVE.CH / 2 + Math.sin(t / 300 + a.cx) * 2;
    g.strokeStyle = "rgba(230,230,240,0.45)";
    g.beginPath(); g.moveTo(cx2, ay - 14); g.lineTo(cx2, cy2 - 12 * s); g.stroke();
    g.strokeStyle = a.kind === "reine" ? "#c99a2e" : "#4a4252";
    g.lineWidth = 2.4;
    for (const leg of [-2, -1, 1, 2]) {
      g.beginPath(); g.moveTo(cx2, cy2);
      g.lineTo(cx2 + leg * 10 * s, cy2 - 7 * s + Math.sin(t / 200 + leg + a.cx) * 2);
      g.lineTo(cx2 + leg * 15 * s, cy2 + 8 * s); g.stroke();
    }
    g.lineWidth = 1;
    g.fillStyle = a.kind === "reine" ? "#d9a92e" : a.kind === "bebe" ? "#6a6272" : "#3c3444";
    g.beginPath(); g.ellipse(cx2, cy2 + 3 * s, 13 * s, 10 * s, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(cx2, cy2 - 9 * s, 6 * s, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#ff5a5a";
    g.beginPath(); g.arc(cx2 - 2.5 * s, cy2 - 10 * s, 1.6 * s, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(cx2 + 2.5 * s, cy2 - 10 * s, 1.6 * s, 0, Math.PI * 2); g.fill();
    if (a.kind === "reine") { // petite couronne dorée de la reine
      g.fillStyle = "#fad250";
      const cy3 = cy2 - 15 * s;
      g.beginPath();
      g.moveTo(cx2 - 8, cy3); g.lineTo(cx2 - 8, cy3 - 7); g.lineTo(cx2 - 4, cy3 - 3);
      g.lineTo(cx2, cy3 - 8); g.lineTo(cx2 + 4, cy3 - 3); g.lineTo(cx2 + 8, cy3 - 7);
      g.lineTo(cx2 + 8, cy3); g.closePath(); g.fill();
    }
    if (a.hp > 1) {
      g.fillStyle = "#fff4b0";
      for (let hp = 0; hp < a.hp; hp++) { g.beginPath(); g.arc(cx2 - 8 + hp * 16, cy2 - 44, 4, 0, Math.PI * 2); g.fill(); }
    }
    if (a.bonus) {
      g.strokeStyle = a.bonus === "double" ? "#e65a5a" : a.bonus === "triple" ? "#fad250" : "#5ab0e6";
      g.lineWidth = 2.5;
      g.beginPath(); g.arc(cx2, cy2, 26 * s, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 1;
    }
  }
  // éclats de toile quand on touche une araignée (v73)
  for (const b2 of inv.bursts) {
    const k2 = b2.t / 0.45;
    g.strokeStyle = "rgba(240,240,250," + (0.85 * (1 - k2)).toFixed(2) + ")";
    g.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      g.beginPath();
      g.moveTo(b2.x + Math.cos(a) * 6, b2.y + Math.sin(a) * 6);
      g.lineTo(b2.x + Math.cos(a) * (10 + k2 * 34), b2.y + Math.sin(a) * (10 + k2 * 34));
      g.stroke();
    }
    g.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + 0.5;
      g.fillStyle = "rgba(255,255,255," + (0.9 * (1 - k2)).toFixed(2) + ")";
      g.beginPath();
      g.arc(b2.x + Math.cos(a) * (8 + k2 * 30), b2.y + Math.sin(a) * (8 + k2 * 30) + k2 * k2 * 20, 2.2, 0, Math.PI * 2);
      g.fill();
    }
  }
  // gouttes de soie (v73 : plus grosses)
  for (const b of inv.bombs) {
    g.strokeStyle = "rgba(230,230,240,0.55)";
    g.beginPath(); g.moveTo(b.x, b.y - 26); g.lineTo(b.x, b.y - 8); g.stroke();
    g.fillStyle = "#c9c2d6";
    g.beginPath(); g.arc(b.x, b.y, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = "rgba(255,255,255,0.6)";
    g.beginPath(); g.arc(b.x - 2, b.y - 2, 2.4, 0, Math.PI * 2); g.fill();
  }
  // bunkers de neige (v73 : plus grands)
  const BY = MG_BOTTOM - 140;
  for (const bk of inv.bunkers) {
    if (bk.hp <= 0) continue;
    const w = 26 + bk.hp * 6, h = 10 + bk.hp * 2.6;
    g.fillStyle = "#eef3fa";
    g.beginPath();
    g.moveTo(bk.x - w, BY + h);
    g.quadraticCurveTo(bk.x, BY - h, bk.x + w, BY + h);
    g.closePath(); g.fill();
    if (bk.hp < 6) {
      g.strokeStyle = "rgba(130,150,180,0.7)";
      g.beginPath(); g.moveTo(bk.x - 6, BY - h * 0.4); g.lineTo(bk.x + 2, BY + h * 0.4); g.stroke();
    }
  }
  // boules de neige (v73 : plus grosses, avec contour)
  for (const s4 of inv.shots) {
    g.fillStyle = "#f6f9ff";
    g.beginPath(); g.arc(s4.x, s4.y, 7, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#b8c8e0"; g.lineWidth = 1.5;
    g.beginPath(); g.arc(s4.x, s4.y, 7, 0, Math.PI * 2); g.stroke(); g.lineWidth = 1;
    g.fillStyle = "rgba(246,249,255,0.4)";
    g.beginPath(); g.arc(s4.x - s4.vx, s4.y + 12, 4, 0, Math.PI * 2); g.fill();
  }
  // cadeaux qui tombent
  const dropCols = { double: "#e65a5a", triple: "#d9b23a", shield: "#5ab0e6" };
  for (const d of inv.drops) {
    g.fillStyle = dropCols[d.kind] || "#d9b23a";
    g.fillRect(d.x - 14, d.y - 11, 28, 22);
    g.fillStyle = "rgba(255,255,255,0.85)";
    g.fillRect(d.x - 3, d.y - 11, 6, 22);
    g.fillRect(d.x - 14, d.y - 3, 28, 6);
  }
  // bonhomme de neige lanceur (v73 : bien plus grand)
  const px2 = inv.p.x, py2 = MG_BOTTOM - 66;
  if (!(inv.hurtT > 0 && Math.floor(t / 90) % 2)) {
    g.fillStyle = "#8a8578";
    g.fillRect(px2 - 5, py2 - 62, 10, 20);
    g.fillStyle = "#f2f5fa";
    g.beginPath(); g.arc(px2, py2, 21, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(px2, py2 - 28, 14, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#c0392b";
    g.beginPath(); g.arc(px2, py2 - 34, 12, Math.PI, 0); g.fill();
    g.fillRect(px2 - 12, py2 - 35, 24, 5);
    g.fillStyle = "#20242c";
    g.beginPath(); g.arc(px2 - 5, py2 - 30, 2.4, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(px2 + 5, py2 - 30, 2.4, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#e08a3a";
    g.beginPath();
    g.moveTo(px2, py2 - 27); g.lineTo(px2 + 12, py2 - 24); g.lineTo(px2, py2 - 21);
    g.closePath(); g.fill();
  }
  if (inv.shield) {
    g.strokeStyle = "rgba(90,176,230,0.85)"; g.lineWidth = 3;
    g.beginPath(); g.arc(px2, py2 - 20, 46 + Math.sin(t / 150) * 2, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 1;
  }
  // HUD : coeurs, toiles restantes, bonus actifs (v73 : plus lisible)
  for (let i = 0; i < 3; i++) platHeart(g, 28 + i * 32, 66, 24, i < inv.hearts);
  g.font = "bold 19px ui-monospace, Menlo, monospace";
  g.textAlign = "left";
  g.fillStyle = "#f0e8d8";
  g.fillText("Toiles : " + inv.left + "/" + inv.total, 122, 74);
  g.fillStyle = "#fad250"; g.font = "bold 14px ui-monospace, Menlo, monospace";
  g.fillText("NIVEAU " + inv.level + (inv.level === 2 ? " · reine blindée" : ""), 122, 98);
  let bonusTxt = "";
  if (inv.gun === 1) bonusTxt = "Tir double (E)";
  else if (inv.gun === 2) bonusTxt = "Tir triple (E)";
  if (inv.shield) bonusTxt += (bonusTxt ? "  \u00b7  " : "") + "Bouclier !";
  if (bonusTxt) {
    g.textAlign = "right"; g.fillStyle = "#fad250";
    g.fillText(bonusTxt, WIDTH - 100, 74); // à gauche du bouton QUITTER
  }
  g.textAlign = "left";
  if (game.state === "invwin") {
    const k = Math.min(1, inv.winT / 0.5);
    g.fillStyle = "rgba(8,7,12," + 0.55 * k + ")";
    g.fillRect(0, 0, WIDTH, HEIGHT);
    g.textAlign = "center";
    g.font = "bold 42px Georgia, serif";
    g.fillStyle = "#fad250";
    g.fillText(inv.level === 1 ? "Niveau 1 réussi !" : "Bravo ! La toile est déchirée...", WIDTH / 2, HEIGHT / 2 - 64 - (1 - k) * 30);
    g.font = "bold 21px ui-monospace, Menlo, monospace";
    g.fillStyle = "#f0e8d8";
    if (inv.level === 1) {
      g.fillText("La première toile est en morceaux !", WIDTH / 2, HEIGHT / 2 - 6);
      g.fillStyle = "#fad250"; g.font = "bold 26px ui-monospace, Menlo, monospace";
      g.fillText("Niveau 2 : le retour de la reine", WIDTH / 2, HEIGHT / 2 + 62);
      g.fillStyle = "#9a94a8"; g.font = "bold 18px ui-monospace, Menlo, monospace";
      g.fillText("40 araignées, reine ×2, descente plus rapide · E ou toucher", WIDTH / 2, HEIGHT / 2 + 110);
    } else {
      g.fillText("L'araignée, dehors, a lâché un INDICE pour l'enquête !", WIDTH / 2, HEIGHT / 2 - 6);
      g.font = "bold 26px ui-monospace, Menlo, monospace";
      g.fillStyle = "#fad250";
      g.fillText("INDICE : sa toile accroche des bulles... au GRENIER,", WIDTH / 2, HEIGHT / 2 + 62);
      g.fillText("côté de l'AQUARIUM !", WIDTH / 2, HEIGHT / 2 + 96);
      g.font = "bold 17px ui-monospace, Menlo, monospace";
      g.fillStyle = "#9a94a8";
      g.fillText("(J pour le journal · E ou toucher pour continuer)", WIDTH / 2, HEIGHT / 2 + 130);
    }
    g.textAlign = "left";
  }
  drawExitButton();
}

// ------------------------------------------------- shows périodiques des suspects (v73)
// Louis dit « Allohomora ! » et lance un sort lumineux de sa baguette, Martin se
// jette par terre toutes les 30 s et tire dans tous les sens, Agathe se met à
// danser toutes les 30 s, Édouard enfile son masque blanc à grillage et fait de
// l'escrime tout seul. Chacun avec SON bruitage explicite. Les minuteurs ne
// tournent que sur l'étage du suspect, en état « play ».
const SHOWS = {
  louis:   { every: [13, 22], dur: 2.8, nextAt: 0, until: 0, startedAt: 0, nextTick: 0 },
  martin:  { every: [30, 30], dur: 3.6, nextAt: 0, until: 0, startedAt: 0, nextTick: 0 },
  agathe:  { every: [30, 30], dur: 4.2, nextAt: 0, until: 0, startedAt: 0, nextTick: 0, phase: 15 },
  edouard: { every: [17, 26], dur: 3.4, nextAt: 0, until: 0, startedAt: 0, nextTick: 0 },
};
function resetShows(tsec) {
  for (const k of Object.keys(SHOWS)) {
    const s = SHOWS[k];
    s.nextAt = tsec + (s.phase || 0) + s.every[0] + Math.random() * (s.every[1] - s.every[0]);
    s.until = 0; s.startedAt = 0; s.nextTick = 0;
  }
}
function showActive(key, tsec) {
  const s = SHOWS[key];
  return !!s && tsec < s.until;
}
function updateShows(tsec) {
  if (game.state !== "play") return;
  for (const key of Object.keys(SHOWS)) {
    const s = SHOWS[key];
    const data = SUSPECTS[key];
    if (!data || data.floor !== game.floor) {
      // pas sur son étage : on décale le prochain show pour éviter une rafale
      // à l'arrivée (chaque show démarrera 2-7 s après qu'on soit monté).
      if (tsec >= s.nextAt) s.nextAt = tsec + 2 + Math.random() * 5;
      continue;
    }
    if (tsec < s.until) { showTick(key, s, tsec); continue; }
    if (tsec >= s.nextAt) {
      s.startedAt = tsec;
      s.until = tsec + s.dur;
      s.nextTick = tsec + 0.6;
      s.nextAt = tsec + s.dur + s.every[0] + Math.random() * (s.every[1] - s.every[0]);
      showStart(key);
    }
  }
}
function showStart(key) {
  if (key === "louis") { sfxSpell(); game.banner = "Louis : « Allohomora ! » — un sort lumineux sort de sa baguette !"; }
  else if (key === "martin") { sfxGunshot(); game.banner = "Martin se jette par terre et tire dans tous les sens !"; }
  else if (key === "agathe") { sfxDance(); game.banner = "Agathe se met à danser !"; }
  else if (key === "edouard") { sfxFencing(); game.banner = "Édouard enfile son masque à grillage et fait de l'escrime !"; }
}
function showTick(key, s, tsec) {
  if (tsec < s.nextTick) return;
  if (key === "martin") { sfxGunshot(); s.nextTick = tsec + 0.5; }
  else if (key === "edouard") { sfxClash(); s.nextTick = tsec + 0.85; }
  else if (key === "agathe") { sfxNote(); s.nextTick = tsec + 0.55; }
  else if (key === "louis") { sfxSparkle(); s.nextTick = tsec + 0.7; }
}
function showBubble(g, cx, cy, text, color) {
  g.font = "bold 15px Georgia, serif"; g.textAlign = "center";
  const tw = g.measureText(text).width;
  g.fillStyle = "rgba(255,255,255,0.95)";
  rr(g, cx - tw / 2 - 8, cy - 56, tw + 16, 22, 8); g.fill();
  g.strokeStyle = color || "#8a1a1a"; g.lineWidth = 1.5;
  rr(g, cx - tw / 2 - 8, cy - 56, tw + 16, 22, 8); g.stroke(); g.lineWidth = 1;
  g.fillStyle = color || "#8a1a1a";
  g.fillText(text, cx, cy - 41);
  g.textAlign = "left";
}
function star4(g, x, y, r, col) {
  g.fillStyle = col || "rgba(255,255,200,0.95)";
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rad = i % 2 === 0 ? r : r * 0.35;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.closePath(); g.fill();
}
function drawShow(g, key, cx, cy, tsec) {
  const s = SHOWS[key];
  if (!s || tsec >= s.until) return;
  const el = tsec - s.startedAt;
  if (key === "louis") drawLouisSpell(g, cx, cy, el);
  else if (key === "martin") drawMartinFire(g, cx, cy, el);
  else if (key === "agathe") drawAgatheDance(g, cx, cy, el);
  else if (key === "edouard") drawEdouardMask(g, cx, cy, el);
}
// Louis : « Allohomora ! » + sort lumineux qui sort de sa baguette (bout en cx+14, cy-8)
function drawLouisSpell(g, cx, cy, el) {
  const wx = cx + 14, wy = cy - 8;
  if (el < 2.3) showBubble(g, cx, cy, "Allohomora !", "#8a1a1a");
  const p = Math.min(1, el / 1.6);
  const bx = wx + p * 90, by = wy - p * 70 - Math.sin(p * Math.PI) * 20;
  // traînée lumineuse
  for (let i = 0; i < 10; i++) {
    const q = Math.max(0, p - i * 0.05);
    const tx = wx + q * 90, ty = wy - q * 70 - Math.sin(q * Math.PI) * 20;
    g.fillStyle = "rgba(255,230,120," + (0.5 * (1 - i / 10)).toFixed(2) + ")";
    g.beginPath(); g.arc(tx, ty, Math.max(0.5, 5 - i * 0.4), 0, Math.PI * 2); g.fill();
  }
  // orbe + halo
  const halo = g.createRadialGradient(bx, by, 1, bx, by, 22);
  halo.addColorStop(0, "rgba(255,255,220,0.95)");
  halo.addColorStop(0.4, "rgba(255,220,100,0.55)");
  halo.addColorStop(1, "rgba(255,200,80,0)");
  g.fillStyle = halo;
  g.beginPath(); g.arc(bx, by, 22, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#fffbe0";
  g.beginPath(); g.arc(bx, by, 5, 0, Math.PI * 2); g.fill();
  // rayons qui tournent
  g.strokeStyle = "rgba(255,240,160,0.8)"; g.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + el * 3;
    const r2 = 14 + Math.sin(el * 10 + i) * 4;
    g.beginPath();
    g.moveTo(bx + Math.cos(a) * 8, by + Math.sin(a) * 8);
    g.lineTo(bx + Math.cos(a) * r2, by + Math.sin(a) * r2);
    g.stroke();
  }
  g.lineWidth = 1;
  // étincelles
  for (let i = 0; i < 6; i++) {
    const a = i * 1.7 + el * 5;
    const r = 10 + ((el * 40 + i * 13) % 26);
    g.fillStyle = ["#fff3b0", "#ffd700", "#ff9a3c"][i % 3];
    g.beginPath(); g.arc(bx + Math.cos(a) * r, by + Math.sin(a) * r, 1.8, 0, Math.PI * 2); g.fill();
  }
  // lueur au bout de la baguette
  g.fillStyle = "rgba(255,240,160,0.9)";
  g.beginPath(); g.arc(wx, wy, 3 + Math.sin(el * 12) * 1.2, 0, Math.PI * 2); g.fill();
}
// Martin à terre (remplace le sprite debout pendant son show)
function drawMartinProne(g, cx, cy) {
  g.save();
  g.translate(cx, cy + 4);
  g.rotate(-Math.PI / 2.2);
  drawCharacter(g, 0, 0, SUSPECTS.martin.look, 0, 0);
  g.restore();
}
// Martin : il tire dans TOUS les sens (traînées + flashes qui tournent)
function drawMartinFire(g, cx, cy, el) {
  if (el < 1.6) showBubble(g, cx, cy, "À terre ! Je tire !", "#55642f");
  const n = 8;
  const base = el * 2.2;
  for (let i = 0; i < n; i++) {
    const a = base + (i / n) * Math.PI * 2;
    const flash = Math.max(0, Math.sin(el * 14 + i * 2.1));
    const len = 26 + flash * 30;
    const x0 = cx + Math.cos(a) * 10, y0 = cy - 4 + Math.sin(a) * 8;
    const x1 = cx + Math.cos(a) * len, y1 = cy - 4 + Math.sin(a) * len;
    g.strokeStyle = "rgba(255,220,120," + (0.25 + flash * 0.6).toFixed(2) + ")";
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.lineWidth = 1;
    if (flash > 0.55) {
      g.fillStyle = "rgba(255,160,60," + (flash * 0.8).toFixed(2) + ")";
      g.beginPath(); g.arc(x1, y1, 7 + flash * 4, 0, Math.PI * 2); g.fill();
      g.fillStyle = "rgba(255,240,160," + flash.toFixed(2) + ")";
      g.beginPath(); g.arc(x1, y1, 4 + flash * 3, 0, Math.PI * 2); g.fill();
    }
  }
  // poussière soulevée au sol
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3 + el * 2;
    g.fillStyle = "rgba(200,190,170," + Math.max(0, 0.5 - el * 0.15).toFixed(2) + ")";
    g.beginPath(); g.arc(cx + Math.cos(a) * (14 + el * 6), cy + 6 + Math.sin(a) * 4, 3, 0, Math.PI * 2); g.fill();
  }
}
// Agathe : grande danse (notes qui jaillissent, étoiles, bulles)
function drawAgatheDance(g, cx, cy, el) {
  if (el < 2.2) showBubble(g, cx, cy, "La la la ! ♪", "#c22a6a");
  for (let i = 0; i < 8; i++) {
    const a = el * 2 + i * 0.8;
    const rise = (el * 26 + i * 9) % 44;
    const nx = cx + Math.cos(a) * (18 + (i % 3) * 8);
    const ny = cy - 26 - rise;
    g.globalAlpha = Math.max(0, 1 - rise / 44);
    g.fillStyle = ["#ff70ff", "#ffd700", "#50e0e0", "#ff5050"][i % 4];
    g.font = "bold 18px serif"; g.textAlign = "center";
    g.fillText(["♪", "♫", "♬", "♩"][i % 4], nx, ny);
    g.globalAlpha = 1;
  }
  g.textAlign = "left";
  // étoiles qui tourbillonnent autour d'elle
  for (let i = 0; i < 5; i++) {
    const a = el * 4 + (i / 5) * Math.PI * 2;
    star4(g, cx + Math.cos(a) * 26, cy - 18 + Math.sin(a) * 10, 4, "rgba(255,215,0,0.9)");
  }
  // traits de mouvement
  g.strokeStyle = "rgba(255,255,255,0.5)"; g.lineWidth = 2;
  for (const s2 of [-1, 1]) {
    g.beginPath();
    g.moveTo(cx + s2 * 20, cy - 30);
    g.lineTo(cx + s2 * 30, cy - 36);
    g.stroke();
  }
  g.lineWidth = 1;
}
// Édouard : masque d'escrime BLANC à grillage + touches de fleuret
function drawEdouardMask(g, cx, cy, el) {
  const hx = cx, hy = cy - 14; // centre de la tête
  // masque blanc
  g.fillStyle = "rgba(245,245,250,0.97)";
  g.beginPath(); g.ellipse(hx, hy, 9.5, 10.5, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#b8b8c4"; g.lineWidth = 1.5;
  g.beginPath(); g.ellipse(hx, hy, 9.5, 10.5, 0, 0, Math.PI * 2); g.stroke();
  // grillage (mailles croisées)
  g.strokeStyle = "rgba(120,120,135,0.85)"; g.lineWidth = 0.8;
  for (let i = -2; i <= 2; i++) {
    g.beginPath(); g.moveTo(hx - 8.5, hy + i * 3.6); g.lineTo(hx + 8.5, hy + i * 3.6); g.stroke();
    g.beginPath(); g.moveTo(hx + i * 3.6, hy - 9.5); g.lineTo(hx + i * 3.6, hy + 9.5); g.stroke();
  }
  g.lineWidth = 1;
  // bavette de protection sous le masque
  g.fillStyle = "rgba(240,240,248,0.95)";
  rr(g, hx - 7, hy + 8, 14, 6, 3); g.fill();
  // étincelle de touche au bout du fleuret pendant les fentes
  const fp = el % 0.9;
  if (fp < 0.45) {
    const lunge = Math.sin((fp / 0.45) * Math.PI);
    const tipX = cx + 18 + lunge * 9, tipY = cy - 5 - lunge * 2;
    star4(g, tipX, tipY, 5 + lunge * 6, "rgba(255,255,200,0.95)");
    star4(g, tipX, tipY, 3 + lunge * 3, "rgba(255,255,255,1)");
  }
  if (el < 1.8) showBubble(g, cx, cy, "En garde !", "#5a5a6a");
}
resetShows(Date.now() / 1000);

// ------------------------------------------------------------- boucle

function drawSuspectExtra(data, cx, cy) {
  {
    if (data.floor !== game.floor) return;
    // Pauline : UN piano DROIT (pas a queue) a sa droite, contre nul mur.
    // Clavier sur la face gauche, dans le sens des doigts de Pauline. Notes qui montent.
    if (data === SUSPECTS.pauline) {
      const t = Date.now() / 1000;
      // Piano DROIT tourné de 90° dans le sens HORAIRE (par rapport à la v73) :
      // corps VERTICAL, et le clavier intégré sur la face GAUCHE du corps,
      // bien FACE à Pauline (elle joue dessus, plus sur le côté).
      const pW = 34, pH = 64;
      const pianoX = cx + 38, pianoY = cy - 36; // coin haut-gauche du corps
      // ombre au sol
      ctx.fillStyle = "rgba(0,0,0,0.20)";
      ctx.beginPath(); ctx.ellipse(pianoX - 6 + pW / 2, pianoY + pH + 9, pW * 0.9, 6, 0, 0, Math.PI * 2); ctx.fill();
      // pieds
      ctx.fillStyle = "#0a0503";
      ctx.fillRect(pianoX + 4, pianoY + pH, 6, 9);
      ctx.fillRect(pianoX + pW - 10, pianoY + pH, 6, 9);
      // corps du piano (bois noir laqué), vertical
      ctx.fillStyle = "#140d08";
      rr(ctx, pianoX, pianoY, pW, pH, 4); ctx.fill();
      // liseré doré + reflet sur le dessus
      ctx.strokeStyle = "#caa04a"; ctx.lineWidth = 1.5;
      rr(ctx, pianoX + 2, pianoY + 2, pW - 4, pH - 4, 3); ctx.stroke(); ctx.lineWidth = 1;
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(pianoX + 4, pianoY + 4, pW - 8, 7);
      // CLAVIER intégré sur la face GAUCHE du corps, tourné vers Pauline :
      // les touches sont empilées verticalement, les noires côté corps (arrière).
      const kbW = 12, kbX = pianoX - kbW, kbY = pianoY + 6, kbH = pH - 12;
      ctx.fillStyle = "#fafaf2"; ctx.fillRect(kbX, kbY, kbW, kbH);
      ctx.strokeStyle = "#c8c8c0"; ctx.lineWidth = 1;
      for (let i = 1; i < 10; i++) {
        ctx.beginPath(); ctx.moveTo(kbX, kbY + i * (kbH / 10)); ctx.lineTo(kbX + kbW, kbY + i * (kbH / 10)); ctx.stroke();
      }
      // touches noires (plus courtes, vers l'arrière = côté droit, contre le corps)
      ctx.fillStyle = "#111";
      for (let i = 0; i < 9; i++) {
        if (i === 2 || i === 6) continue; // pas de noire entre mi-fa ni si-do
        ctx.fillRect(kbX + kbW * 0.45, kbY + (i + 1) * (kbH / 10) - 2, kbW * 0.55, 4);
      }
      ctx.strokeStyle = "#3a2410"; ctx.lineWidth = 1.5; ctx.strokeRect(kbX, kbY, kbW, kbH); ctx.lineWidth = 1;
      // bras de Pauline qui joue : sa main glisse le long des touches (de haut en bas)
      const handY = cy - 2 + Math.sin(t * 7) * 8;
      const handX = kbX + 4 + Math.sin(t * 10) * 1.5;
      ctx.strokeStyle = "#8a3a5a"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(cx + 8, cy - 6); ctx.lineTo(handX, handY); ctx.stroke();
      ctx.lineWidth = 1;
      ctx.fillStyle = "#e8b98a";
      ctx.beginPath(); ctx.arc(handX, handY, 3.5, 0, Math.PI * 2); ctx.fill();
      // NOTES qui montent du piano
      ctx.textAlign = "center";
      for (let n = 0; n < 9; n++) {
        const ph = (t * 0.4 + n * 0.29) % 1;
        const nx = pianoX + pW / 2 + Math.sin(n * 2 + t * 2.5) * 16 + ph * 26;
        const ny = pianoY - 6 - ph * 95;
        ctx.globalAlpha = Math.max(0, 1 - ph);
        ctx.fillStyle = ["#ff5050","#ffd700","#5090ff","#50d050","#ff70ff","#50e0e0"][n % 6];
        ctx.font = "bold " + Math.round(19 + (1 - ph) * 12) + "px serif";
        ctx.fillText(["♪","♫","♩","♬"][n % 4], nx, ny);
        ctx.globalAlpha = 1;
      }
      ctx.textAlign = "left";
    }
    if (data === SUSPECTS.jean) {
      // Jean joue aux échecs : table basse devant lui + échiquier clair et lisible.
      const ts = 6;                         // cases de 6 px -> plateau de 48 px
      const bx = cx - ts * 4, by = cy + 18; // plateau centré devant Jean
      // table basse (plateau + pied central)
      ctx.fillStyle = "#6a4520";
      rr(ctx, bx - 8, by + ts * 8 + 2, ts * 8 + 16, 7, 3); ctx.fill();
      ctx.fillStyle = "#4a2e14";
      ctx.fillRect(cx - 3, by + ts * 8 + 9, 6, 14);
      // échiquier : cadre + 64 cases bien contrastées
      ctx.fillStyle = "#3a2410";
      ctx.fillRect(bx - 3, by - 3, ts * 8 + 6, ts * 8 + 6);
      for (let r = 0; r < 8; r++)
        for (let c = 0; c < 8; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? "#f0d9b5" : "#7a4a22";
          ctx.fillRect(bx + c * ts, by + r * ts, ts, ts);
        }
      // pièces lisibles (rangées arrière + pions)
      ctx.font = "bold 7px serif"; ctx.textAlign = "center";
      const back = ["♜","♞","♝","♛","♚","♝","♞","♜"];
      const wBack = ["♖","♘","♗","♕","♔","♗","♘","♖"];
      for (let c = 0; c < 8; c++) {
        ctx.fillStyle = "#141414"; ctx.fillText(back[c], bx + c * ts + ts / 2, by + ts - 1);
        ctx.fillStyle = "#141414"; ctx.fillText("♟", bx + c * ts + ts / 2, by + 2 * ts - 1);
        ctx.fillStyle = "#f8f8f8"; ctx.fillText("♙", bx + c * ts + ts / 2, by + 7 * ts - 1);
        ctx.fillStyle = "#f8f8f8"; ctx.fillText(wBack[c], bx + c * ts + ts / 2, by + 8 * ts - 1);
      }
      ctx.textAlign = "left";
    }
  }
}



function drawLabels() {
  // étiquettes des suspects présents DANS la pièce affichée (espace écran)
  if (!game.view) return;
  const { s, ox, oy } = game.view;
  const tsec = Date.now() / 1000;
  ctx.font = "bold 38px Georgia, serif";
  ctx.textAlign = "center";
  for (const data of Object.values(SUSPECTS)) {
    if (data.floor !== game.floor) continue;
    const p = suspectPos(data, tsec);
    if (!game.explored[game.floor].has(Math.floor(p[0]) + "," + Math.floor(p[1]))) continue;
    const cx = ox + (p[0] * TILE + 16) * s;
    const cy = oy + (p[1] * TILE + 40) * s;
    const label = data.name;
    // fond sombre pour lisibilité
    const w = ctx.measureText(label).width;
    ctx.fillStyle = "rgba(10,8,16,0.75)";
    rr(ctx, cx - w / 2 - 12, cy - 30, w + 24, 42, 10); ctx.fill();
    ctx.fillStyle = "#ffd700";
    ctx.fillText(label, cx, cy + 4);
  }
  ctx.textAlign = "left";
}

function drawHud() {
  // bandeau haut translucide : la scène occupe tout l'écran
  ctx.fillStyle = "rgba(8,7,12,0.66)";
  ctx.fillRect(0, 0, VIEW_W, 44);
  // liseré guirlande tricolore (esprit Noël)
  const fest = ["#e65a5a", "#3aa050", "#fad250"];
  for (let x = 0, i = 0; x < VIEW_W; x += 24, i++) {
    ctx.fillStyle = fest[i % 3];
    ctx.fillRect(x, 42, 24, 2);
  }

  ctx.font = "13px ui-monospace, Menlo, monospace";
  ctx.textAlign = "left";
  ctx.fillStyle = "#d8c9a0";
  const zn = zoneAt();
  ctx.fillText(`${FLOOR_NAMES[game.floor]} · ${zn}`, 10, 18);
  ctx.font = "11px ui-monospace, Menlo, monospace";
  ctx.fillStyle = "#9a94a8";
  let hint = "E fouiller · B balai · J journal";
  if (game.onSkis) hint = "🎿 Skis aux pieds · E pour les retirer · jardin uniquement";
  else if (nearSkis()) hint = "🎿 E = chausser les skis";
  else if (game.floor === 2 && zn === "Salle de jeux") hint += "  🎴 E = Memory";
  else if (game.floor === 0 && (zn === "Cour" || zn === "Jardin")) hint += "  ☃️ E = Bataille de neige";
  else if (game.floor === 0 && zn === "Cuisine") hint += "  🎂 E = Cuisine";
  ctx.fillText(hint, 10, 36);
  ctx.textAlign = "right";
  ctx.fillStyle = "#6a6478";
  ctx.fillText(VERSION, VIEW_W - 10, 14);
  ctx.fillStyle = "#d8c9a0";
  ctx.fillText(`Indices ${Object.keys(CLUES).length - game.cluesLeft.size}/${Object.keys(CLUES).length} · Témoins ${game.heard.size}/${Object.keys(SUSPECTS).length} · Cadeaux ${game.giftsFound.size}/${HIDDEN_GIFTS.length}`,
               VIEW_W - 12, 28);
  ctx.textAlign = "left";
  if (game.banner && game.state === "play") {
    ctx.fillStyle = COLORS.GREEN;
    ctx.textAlign = "center";
    ctx.fillText(game.banner, VIEW_W / 2, 28);
    ctx.textAlign = "left";
  }
}

// --------------------------------- mini-jeu « pacman » sous la grande table
// Fouiller sous la table reveille Moustache, qui garde l'aquarium ! But :
// recuperer les 6 poissons sans se faire attraper par le chat.
// # mur · P depart · C depart du chat · F poisson a recuperer

// ---- Niveau bonus « Memory de Noël » (v63) --------------------------------
const MEM_CARDS = ["sapin", "cadeau", "bougie", "poisson", "etoile", "bonhomme"];
const MEM_COLS = 3, MEM_ROWS = 4;
const MEM_CARD_W = 240, MEM_CARD_H = 170, MEM_GAP = 16, MEM_ICON_SCALE = 3;

// ---- Niveau bonus « Bataille de boules de neige » (v63) --------------------
const SNOW_TARGETS = 8;
const SNOW_TIME = 45.0;
const SNOW_SPAWN = [[8, 2], [14, 2], [20, 3], [10, 3], [17, 1], [24, 2], [12, 4], [21, 4]];

// ---- Niveau bonus « Cuisine de Noël » (v63) --------------------------------
// CUISINE_STEPS déclaré plus bas

const PACM = [
  "###################",
  "#P.......#.......F#",
  "#.##.###.#.###.##.#",
  "#........F........#",
  "#.##.#.#####.#.##.#",
  "#.F..#...#...#....#",
  "####.###.#.###.####",
  "#....#.......#.F..#",
  "#.##.#.#####.#.##.#",
  "#.#........#....#.#",
  "#F#.##.#.C.#.##.#F#",
  "###################",
];
const PAC_ROWS = PACM.length, PAC_COLS = PACM[0].length;
const PAC_CELL = Math.max(18, Math.min(
  Math.floor((WIDTH - 20) / PAC_COLS), Math.floor((MG_BOTTOM - 110) / PAC_ROWS)));
const PAC_SP = PAC_CELL * 2.7 / 28;        // vitesse de l'enqueteur-pacman
const PAC_CAT_SP = PAC_CELL * 1.8 / 28;    // vitesse de Moustache (ralenti v53)
const PAC_CAT_ACC = 0.14 * PAC_CELL / 28;  // acceleration douce par poisson pris
const PAC_POWER_SPOTS = [[7, 1], [2, 3], [15, 9]];
const PAC_BW = PAC_COLS * PAC_CELL, PAC_BH = PAC_ROWS * PAC_CELL;
const PAC_X0 = Math.floor((WIDTH - PAC_BW) / 2);
const PAC_Y0 = Math.max(96, Math.min(Math.floor((MG_BOTTOM - PAC_BH) / 2) - 12,
  MG_BOTTOM - PAC_BH - 20));
const pac = { introT: 0, winT: 0 };

function pacWall(cx, cy) {
  const row = PACM[cy];
  return !row || !row[cx] || row[cx] === "#";
}
function pacCellsOf(k) {
  const out = [];
  for (let y = 0; y < PAC_ROWS; y++)
    for (let x = 0; x < PAC_COLS; x++) if (PACM[y][x] === k) out.push([x, y]);
  return out;
}
function pacCenter(cx, cy) {
  return { x: PAC_X0 + cx * PAC_CELL + PAC_CELL / 2, y: PAC_Y0 + cy * PAC_CELL + PAC_CELL / 2 };
}
function pacPlace(e, key) {
  const [cx, cy] = pacCellsOf(key)[0];
  const c = pacCenter(cx, cy);
  e.x = c.x; e.y = c.y; e.dx = 0; e.dy = 0; e.dcx = undefined; e.dcy = undefined;
}
function startPacIntro() {
  game.state = "pacintro";
  pac.introT = 0; pac.winT = 0;
  game.banner = "";
}
function initPac() {
  pac.p = { x: 0, y: 0, dx: 0, dy: 0, wx: 0, wy: 0 };
  pac.cat = { x: 0, y: 0, dx: 0, dy: 0 };
  pacPlace(pac.p, "P");
  pacPlace(pac.cat, "C");
  pac.fish = pacCellsOf("F").map(([cx, cy]) => ({ cx, cy, got: false, popT: 0 }));
  pac.powerUps = PAC_POWER_SPOTS.map(([cx, cy]) => ({ cx, cy, got: false }));
  pac.hearts = 3; pac.got = 0; pac.freeze = 0.8; pac.power = 0; pac.score = 0; pac.catFreeze = 0;
  game.banner = "Poissons et super-bulles bleues : à toi de jouer !";
  setMusic("pac"); // musique dediee du mini-jeu pacman
}
function pacPickPac(cx, cy) {
  const p = pac.p;
  if ((p.wx || p.wy) && !pacWall(cx + p.wx, cy + p.wy)) return [p.wx, p.wy];
  if ((p.dx || p.dy) && !pacWall(cx + p.dx, cy + p.dy)) return [p.dx, p.dy];
  return null;
}
function pacPickCat(cx, cy) {
  const c = pac.cat;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => !pacWall(cx + dx, cy + dy));
  if (!dirs.length) return null;
  const cand = dirs.filter(([dx, dy]) => dx !== -c.dx || dy !== -c.dy);
  const pool = cand.length ? cand : dirs;
  const p = pac.p;
  const pcx = Math.round((p.x - PAC_X0 - PAC_CELL / 2) / PAC_CELL);
  const pcy = Math.round((p.y - PAC_Y0 - PAC_CELL / 2) / PAC_CELL);
  const fleeing = pac.power > 0;
  if (Math.random() < (fleeing ? 0.05 : 0.2)) return pool[Math.floor(Math.random() * pool.length)];
  const distance = d => Math.abs(cx + d[0] - pcx) + Math.abs(cy + d[1] - pcy);
  pool.sort((a, b) => fleeing ? distance(b) - distance(a) : distance(a) - distance(b));
  return pool[0];
}
function pacStep(e, sp, choose) {
  const cx = Math.round((e.x - PAC_X0 - PAC_CELL / 2) / PAC_CELL);
  const cy = Math.round((e.y - PAC_Y0 - PAC_CELL / 2) / PAC_CELL);
  const ctr = pacCenter(cx, cy);
  const near = Math.abs(e.x - ctr.x) < sp && Math.abs(e.y - ctr.y) < sp;
  // on decide une seule fois par case, au passage de son centre (ou a
  // l'arret) : sinon une entite posee pile sur un centre est re-snapee a
  // chaque frame (|x - centre| <= sp) et ne peut plus quitter sa case
  // (bug v51 : pacman et chat immobiles) ; et il faut decider AVANT de
  // franchir la frontiere suivante pour ne jamais traverser un mur.
  const undecided = cx !== e.dcx || cy !== e.dcy;
  if (near && (undecided || (e.dx === 0 && e.dy === 0))) {
    e.x = ctr.x; e.y = ctr.y;
    const nd = choose(cx, cy);
    if (nd) { e.dx = nd[0]; e.dy = nd[1]; }
    if (pacWall(cx + e.dx, cy + e.dy)) { e.dx = 0; e.dy = 0; }
    e.dcx = cx; e.dcy = cy;
  }
  e.x = Math.max(PAC_X0 + 2, Math.min(PAC_X0 + PAC_BW - 2, e.x + e.dx * sp));
  e.y = Math.max(PAC_Y0 + 2, Math.min(PAC_Y0 + PAC_BH - 2, e.y + e.dy * sp));
}
function updatePac() {
  if (pac.freeze > 0) { pac.freeze -= 1 / 60; return; }
  if (pac.power > 0) pac.power = Math.max(0, pac.power - 1 / 60);
  if (pac.catFreeze > 0) pac.catFreeze = Math.max(0, pac.catFreeze - 1 / 60);
  const [ax, ay] = moveAxes();
  const p = pac.p;
  if (ax || ay) { p.wx = ax; p.wy = ay; }
  // demi-tour immediat
  if ((p.wx && p.wx === -p.dx) || (p.wy && p.wy === -p.dy)) { p.dx = p.wx; p.dy = p.wy; }
  pacStep(p, PAC_SP, pacPickPac);
  if (pac.catFreeze <= 0) pacStep(pac.cat, PAC_CAT_SP + pac.got * PAC_CAT_ACC, pacPickCat);
  for (const b of pac.powerUps) {
    if (b.got) continue;
    const c = pacCenter(b.cx, b.cy);
    if (Math.hypot(p.x - c.x, p.y - c.y) < PAC_CELL * 0.45) {
      b.got = true; pac.power = 360; pac.score += 50;
      sfxSparkle(); game.banner = "Super-bulle ! Moustache fuit pendant 6 secondes !";
    }
  }
  for (const f of pac.fish) {
    if (f.got) { f.popT += 1 / 60; continue; }
    const c = pacCenter(f.cx, f.cy);
    if (Math.hypot(p.x - c.x, p.y - c.y) < PAC_CELL * 0.45) {
      f.got = true; pac.got++; pac.score += 100;
      sfxWaka();
      if (pac.got >= pac.fish.length) {
        game.state = "pacwin"; pac.winT = 0;
        sfxFanfare();
        setMusic("fish"); // « Les petits poissons dans l'eau »
        return;
      }
    }
  }
  if (pac.catFreeze <= 0 && Math.hypot(p.x - pac.cat.x, p.y - pac.cat.y) < PAC_CELL * 0.6) {
    if (pac.power > 0) {
      pac.score += 300; pac.power = 0;
      pacPlace(pac.cat, "C"); pac.catFreeze = 120;
      sfxSparkle(); game.banner = "Moustache est assommé ! +300 points !";
      return;
    }
    pac.hearts--;
    sfxHurt();
    if (pac.hearts <= 0) {
      initPac();
      game.banner = "Moustache rit ! On retente votre chance...";
      return;
    }
    game.banner = "Aïe ! Encore " + pac.hearts + " coeur" + (pac.hearts > 1 ? "s" : "") + " !";
    pacPlace(p, "P"); pacPlace(pac.cat, "C");
    p.wx = 0; p.wy = 0; pac.power = 0;
    pac.freeze = 1.0;
  }
}
function finishPac() {
  game.fishFound = true;
  game.state = "win";
  game.banner = "Vous avez trouvé les poissons !";
  game.journal.push("[TROUVÉ] Sous la grande table du grenier : le vieil AQUARIUM ! Les six petits poissons récupérés au nez de Moustache... Joyeux Noël !");
  setMusic("jingle"); // belle musique de Noel pour la fin
}
function pacDrawCat(g, x, y, t, k, fleeing) {
  const sc = k || 1;
  const col = fleeing ? "#5ab0e6" : "#e89a3c";
  g.save(); g.translate(x, y); g.scale(sc, sc);
  g.fillStyle = col;
  g.beginPath(); g.ellipse(0, 4, 12, 9, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(0, -6, 8, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(-7, -10); g.lineTo(-4, -17); g.lineTo(-1, -10); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(7, -10); g.lineTo(4, -17); g.lineTo(1, -10); g.closePath(); g.fill();
  g.strokeStyle = col; g.lineWidth = 3;
  g.beginPath();
  g.moveTo(11, 4);
  g.quadraticCurveTo(20, 2 + Math.sin(t / 150) * 5, 18, -8 + Math.sin(t / 150) * 4);
  g.stroke(); g.lineWidth = 1;
  g.fillStyle = "#241a20";
  g.fillRect(-4, -8, 2, 2); g.fillRect(2, -8, 2, 2);
  g.fillStyle = "#fff"; g.fillRect(-5, -3, 3, 2); g.fillRect(2, -3, 3, 2);
  g.restore();
}
function pacDrawFish(g, x, y, t, k, pop) {
  if (pop) {
    g.strokeStyle = "rgba(250,210,80," + Math.max(0, 1 - pop * 2) + ")";
    g.beginPath(); g.arc(x, y, 4 + pop * 26, 0, Math.PI * 2); g.stroke();
    return;
  }
  const bob = Math.sin(t / 200 + k * 1.3) * 2;
  g.fillStyle = k % 2 ? "#e86a4a" : "#f0b03c";
  g.beginPath(); g.ellipse(x, y + bob, 7, 4.5, 0, 0, Math.PI * 2); g.fill();
  g.beginPath();
  g.moveTo(x - 6, y + bob); g.lineTo(x - 11, y - 4 + bob); g.lineTo(x - 11, y + 4 + bob);
  g.closePath(); g.fill();
  g.fillStyle = "#181420"; g.fillRect(x + 3, y - 2 + bob, 2, 2);
}
function drawPac(t) {
  const g = ctx;
  g.fillStyle = "#0b0912";
  g.fillRect(0, 0, WIDTH, HEIGHT);
  g.textAlign = "center";
  if (game.state === "pacintro") {
    g.fillStyle = "#fad250";
    g.font = "bold 52px Georgia, 'Times New Roman', serif";
    g.fillText("Moustache garde l'aquarium !", WIDTH / 2, 150);
    pacDrawCat(g, WIDTH / 2, HEIGHT / 2 - 40, t, 4);
    g.fillStyle = "#f0e8d8";
    g.font = "bold 36px Georgia, 'Times New Roman', serif";
    g.fillText("Récupérez les 6 poissons", WIDTH / 2, HEIGHT / 2 + 120);
    g.fillText("sans vous faire attraper !", WIDTH / 2, HEIGHT / 2 + 180);
    g.fillStyle = "#5ab0e6"; g.font = "bold 25px Georgia, serif";
    g.fillText("Super-bulles bleues : Moustache fuit et devient attrapable !", WIDTH / 2, HEIGHT / 2 + 235);
    g.fillStyle = "#9a94a8";
    g.font = "26px Georgia, serif";
    g.fillText("Flèches ou croix directionnelle pour nager", WIDTH / 2, HEIGHT / 2 + 290);
    g.textAlign = "left";
    return;
  }
  // titres + tableau de bord
  g.fillStyle = "#fad250";
  g.font = "bold 34px Georgia, 'Times New Roman', serif";
  g.fillText("Moustache garde l'aquarium !", WIDTH / 2, 56);
  g.fillStyle = "#f0e8d8";
  g.font = "bold 26px Georgia, 'Times New Roman', serif";
  g.fillText("Poissons " + pac.got + "/6 · Score " + pac.score + "   " + "♥".repeat(Math.max(0, pac.hearts)), WIDTH / 2, 94);
  if (pac.power > 0) {
    g.fillStyle = "#5ab0e6"; g.font = "bold 22px ui-monospace, monospace";
    g.fillText("SUPER-BULLE · Moustache fuit : " + Math.ceil(pac.power / 60) + " s", WIDTH / 2, 126);
  }
  // cadre du plateau
  g.fillStyle = "rgba(8,7,20,0.85)";
  g.fillRect(PAC_X0 - 6, PAC_Y0 - 6, PAC_BW + 12, PAC_BH + 12);
  g.fillStyle = "#26306e";
  for (let cy = 0; cy < PAC_ROWS; cy++) {
    for (let cx = 0; cx < PAC_COLS; cx++) {
      if (!pacWall(cx, cy)) continue;
      const x = PAC_X0 + cx * PAC_CELL, y = PAC_Y0 + cy * PAC_CELL;
      g.fillRect(x + 1, y + 1, PAC_CELL - 2, PAC_CELL - 2);
      g.fillStyle = "#4a58b0"; g.fillRect(x + 1, y + 1, PAC_CELL - 2, 3);
      g.fillStyle = "#26306e";
    }
  }
  g.strokeStyle = "#8a6d3b"; g.lineWidth = 2;
  g.strokeRect(PAC_X0 - 6, PAC_Y0 - 6, PAC_BW + 12, PAC_BH + 12);
  g.lineWidth = 1;
  for (const b of pac.powerUps) {
    if (b.got) continue;
    const c = pacCenter(b.cx, b.cy);
    const pulse = 1 + Math.sin(t / 180 + b.cx) * 0.15;
    g.fillStyle = "rgba(90,176,230,0.22)";
    g.beginPath(); g.arc(c.x, c.y, PAC_CELL * 0.34 * pulse, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#8ad8ff";
    g.beginPath(); g.arc(c.x, c.y, PAC_CELL * 0.18, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#fff";
    g.beginPath(); g.arc(c.x - 3, c.y - 3, 3, 0, Math.PI * 2); g.fill();
  }
  pac.fish.forEach((f, k) => {
    const c = pacCenter(f.cx, f.cy);
    pacDrawFish(g, c.x, c.y, t, k, f.got ? f.popT : 0);
  });
  if (game.state === "pacwin") {
    g.fillStyle = "#8de08d";
    g.font = "bold 46px Georgia, 'Times New Roman', serif";
    g.fillText("BRAVO ! Les 6 poissons sont récupérés !", WIDTH / 2, HEIGHT / 2 - 10);
    g.fillStyle = "#f0e8d8";
    g.font = "bold 32px Georgia, 'Times New Roman', serif";
    g.fillText("Ils retrouvent leur aquarium, bien au chaud.", WIDTH / 2, HEIGHT / 2 + 52);
    g.fillStyle = "#fad250"; g.font = "bold 26px ui-monospace, monospace";
    g.fillText("Score final : " + pac.score, WIDTH / 2, HEIGHT / 2 + 94);
    for (let k = 0; k < 6; k++)
      pacDrawFish(g, WIDTH / 2 - 105 + k * 42, HEIGHT / 2 + 140 + Math.sin(t / 220 + k) * 6, t, k, 0);
  } else {
    if (pac.freeze <= 0 || Math.sin(t / 60) > 0) {
      const p = pac.p;
      g.save();
      g.translate(p.x, p.y);
      let a = 0;
      if (p.dx < 0) a = Math.PI; else if (p.dy < 0) a = -Math.PI / 2; else if (p.dy > 0) a = Math.PI / 2;
      g.rotate(a);
      g.fillStyle = "#fad250";
      const m = (0.2 + 0.18 * Math.sin(t / 70)) * Math.PI;
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, PAC_CELL * 0.42, m, Math.PI * 2 - m);
      g.closePath(); g.fill();
      g.restore();
    }
    if (pac.freeze <= 0 || Math.sin(t / 50) > 0) {
      pacDrawCat(g, pac.cat.x, pac.cat.y, t, PAC_CELL / 28, pac.power > 0);
    }
  }
  g.textAlign = "left";
  drawExitButton();
}

function drawPanel(title, lines, color) {
  ctx.fillStyle = "rgba(8,7,12,0.88)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const bx = 30, by = 24, bw = VIEW_W - 60, bh = HEIGHT - 48;
  ctx.fillStyle = "#171310";
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = "#8a6d3b";
  ctx.lineWidth = 3;
  ctx.strokeRect(bx + 1.5, by + 1.5, bw - 3, bh - 3);
  ctx.strokeStyle = "#6a5430";
  ctx.lineWidth = 1;
  ctx.strokeRect(bx + 7.5, by + 7.5, bw - 15, bh - 15);

  ctx.textAlign = "left";
  ctx.font = "bold 46px Georgia, 'Times New Roman', serif";
  ctx.fillStyle = color;
  ctx.fillText(title, 56, 96);
  ctx.font = "bold 42px Georgia, 'Times New Roman', serif";
  ctx.fillStyle = "#f5efdd";
  let y = 168;
  for (const line of lines) {
    ctx.fillText(line, 56, y);
    y += 54;
  }
}

function drawWin(t) {
  const g = ctx;
  // ciel de nuit etoile (positions deterministes)
  g.fillStyle = "#0b0912";
  g.fillRect(0, 0, WIDTH, HEIGHT);
  const fr = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; i < 110; i++) {
    const sx = fr(i + 1) * WIDTH, sy = fr(i + 51.7) * HEIGHT * 0.85;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t / 480 + i * 1.7));
    const ss = 1 + Math.floor(fr(i + 91.3) * 2);
    g.fillStyle = "rgba(255,250,230," + tw.toFixed(2) + ")";
    g.fillRect(sx, sy, ss, ss);
  }
  // feux d'artifice multicolores
  const cols = ["#ff5a5a", "#ffd24a", "#6ab0ff", "#7ce87c", "#ff9de2", "#ffb347"];
  g.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    const phase = (t / 1500 + i * 0.37) % 1;
    const bx = WIDTH * (0.1 + 0.8 * fr(i + 7.7));
    const by = HEIGHT * (0.08 + 0.3 * fr(i + 23.3));
    const r = phase * (100 + (i % 3) * 45);
    g.globalAlpha = Math.max(0, 1 - phase);
    g.strokeStyle = cols[i % cols.length];
    for (let a = 0; a < 12; a++) {
      const ang = a * Math.PI / 6 + i * 0.7;
      g.beginPath();
      g.moveTo(bx + Math.cos(ang) * r * 0.55, by + Math.sin(ang) * r * 0.55);
      g.lineTo(bx + Math.cos(ang) * r, by + Math.sin(ang) * r);
      g.stroke();
    }
  }
  g.globalAlpha = 1;
  g.lineWidth = 1;
  // anneau dore scintillant + les 6 poissons retrouves en orbite
  const cyc = Math.min(360, MG_BOTTOM - 620);
  g.strokeStyle = "#fad250";
  g.lineWidth = 5;
  g.beginPath();
  g.arc(WIDTH / 2, cyc, 64 + Math.sin(t / 300) * 6, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = "rgba(255,240,180,0.5)";
  g.lineWidth = 2;
  g.beginPath();
  g.arc(WIDTH / 2, cyc, 84 + Math.sin(t / 300 + 1) * 8, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 1;
  for (let k = 0; k < 6; k++) {
    const ang = t / 900 + k * Math.PI / 3;
    const fx = WIDTH / 2 + Math.cos(ang) * 120;
    const fy = cyc + Math.sin(ang) * 46;
    g.save(); g.translate(fx, fy); g.scale(2.2, 2.2);
    pacDrawFish(g, 0, 0, t, k, 0);
    g.restore();
  }
  // bulles qui remontent + neige sur l'écran de victoire (v63)
  for (let b = 0; b < 8; b++) {
    const bp = (t / 1200 + b * 0.37) % 1;
    const bx = WIDTH / 2 + Math.sin(b * 2.3) * 90;
    const by = cyc + 50 - bp * 100;
    const br = 2 + bp * 4;
    g.strokeStyle = "rgba(180,220,250," + (0.7 * (1 - bp)).toFixed(2) + ")";
    g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.stroke();
  }
  for (let b = 0; b < 40; b++) {
    const bp = (t / 3000 + b * 0.173) % 1;
    const bx = (b * 137 + Math.floor(t / 50)) % WIDTH;
    const by = bp * HEIGHT;
    g.fillStyle = "rgba(255,255,255," + (0.8 * (1 - bp * 0.5)).toFixed(2) + ")";
    g.beginPath(); g.arc(bx, by, 2, 0, Math.PI * 2); g.fill();
  }
  // textes festifs
  g.textAlign = "center";
  g.fillStyle = "#fad250";
  g.font = "bold 54px Georgia, 'Times New Roman', serif";
  g.fillText("BRAVO, les poissons sont retrouvés !", WIDTH / 2, cyc + 220);
  g.fillStyle = "#8de08d";
  g.font = "bold 40px Georgia, 'Times New Roman', serif";
  g.fillText("Joyeux Noël !", WIDTH / 2, cyc + 276);
  g.fillStyle = "#f0e8d8";
  g.font = "bold 30px Georgia, 'Times New Roman', serif";
  let sy = cyc + 330;
  for (const l of wrap(SOLUTION, 40)) { g.fillText(l, WIDTH / 2, sy); sy += 40; }
  g.fillStyle = "#9a94a8";
  g.font = "bold 28px Georgia, 'Times New Roman', serif";
  g.fillText(`Indices trouvés : ${Object.keys(CLUES).length - game.cluesLeft.size}/${Object.keys(CLUES).length}   ·   (R pour rejouer)`,
    WIDTH / 2, Math.min(sy + 18, MG_BOTTOM - 16));
}

function draw() {
  const t = Date.now();
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); // base Hi-DPI pour tout le rendu ecran
  if (game.state === "title") { drawTitle(t); return; }
  if (game.state === "intro") { drawIntro(t); return; }
  if (game.state === "platintro" || game.state === "plat" || game.state === "platwin") { drawPlat(t); return; }
  if (game.state === "arkintro" || game.state === "ark" || game.state === "arkwin") { drawArk(t); return; }
  if (game.state === "invintro" || game.state === "inv" || game.state === "invwin") { drawInv(t); return; }
  if (game.state === "pacintro" || game.state === "pac" || game.state === "pacwin") { drawPac(t); return; }
  if (game.state === "memintro" || game.state === "mem") { drawMem(t); return; }
  if (game.state === "memwin") { drawMemWin(t); return; }
  if (game.state === "snowintro" || game.state === "snow") { drawSnowGame(t); return; }
  if (game.state === "snowwin") { drawSnowWin(t); return; }
  if (game.state === "cuisineintro" || game.state === "cuisine") { drawCuisine(t); return; }
  if (game.state === "cuisinewin") { drawCuisineWin(t); return; }
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  updateRoom();
  if (!game.room) {
    game.room = { r: [0, 0, MAP_W, MAP_H], name: FLOOR_NAMES[game.floor] };
    game.roomFloor = game.floor;
  }
  const view = roomView();
  game.view = view;
  const [rx, ry, rw, rh] = game.room.r;

  // fond des bandes noires autour de la pièce
  ctx.fillStyle = "#0b0912";
  ctx.fillRect(0, 0, VIEW_W, HEIGHT);

  // ---- monde : uniquement la pièce courante (clip + zoom)
  ctx.save();
  ctx.setTransform(view.s * DPR, 0, 0, view.s * DPR, view.ox * DPR, view.oy * DPR);
  ctx.beginPath();
  ctx.rect(0, 0, MAP_W * TILE, MAP_H * TILE);
  ctx.clip();
  ctx.imageSmoothingEnabled = view.s < 1; // lissage uniquement au dézoom
  ctx.drawImage(bgCanvases[game.floor], 0, 0, MAP_W * TILE, MAP_H * TILE);
  // murs TRANSLUCIDES : on devine les pieces voisines derriere eux
  ctx.globalAlpha = 0.78;
  ctx.drawImage(bgWalls[game.floor], 0, 0, MAP_W * TILE, MAP_H * TILE);
  ctx.globalAlpha = 1;

  drawGarlands(ctx, t);
  drawTwinkles(ctx, t);
  drawFireAnim(ctx, t);
  drawCandles(ctx, t);
  drawSnow(ctx, t);
  drawFish(ctx, t);

  for (const key of game.cluesLeft) drawClue(ctx, key, t);
  drawSpotMarkers(ctx, t);

  // personnages tries par y (les suspects devant/derriere deviennent coherents)
  // les cadeaux cachés dénichés s'empilent sous le grand sapin du séjour
  if (game.floor === 0 && game.giftsFound.size > 0) {
    let gi = 0;
    for (const gft of HIDDEN_GIFTS) {
      if (!game.giftsFound.has(gft.key)) continue;
      const [col, rib] = GIFT_COLORS[gi % GIFT_COLORS.length];
      drawGift(ctx, 12.05 * TILE + (gi % 3) * 26, 4.35 * TILE + Math.floor(gi / 3) * 17, 15, 11, col, rib);
      gi++;
    }
  }
  drawCritters(ctx, t);
  if (game.floor === 0) drawSkis(ctx);
  // suspects + enquêteur dessinés du plus au moins profond (tri en y)
  {
    const cast = [];
    const tsec = t / 1000;
    for (const [key, data] of Object.entries(SUSPECTS)) {
      if (data.floor !== game.floor) continue;
      // Martin reste figé à sa position pendant son show (il est à terre)
      const p = (key === "martin" && showActive("martin", tsec))
        ? suspectPos(data, SHOWS.martin.startedAt) : suspectPos(data, tsec);
      cast.push([p[1] * TILE + 16, data, p, key]);
    }
    cast.push([game.player.y + 10, null, null]);
    if (game.floor === 0) cast.push([CAR.y + 10, CAR, null]); // la voiture dans le tri par profondeur
    cast.sort((a, b) => a[0] - b[0]);
    for (const [, data, p, key] of cast) {
      if (data === CAR) { drawCar(ctx); continue; }
      if (data) {
        const ph = tsec % 2.6;   // fente d'escrime d'Edouard (periodique)
        let lunge = data.lunge && ph < 0.6 ? Math.sin((ph / 0.6) * Math.PI) : 0;
        let dance = data.dance ? -Math.abs(Math.sin(tsec * 6)) * 5 : 0;
        let sway = data.dance ? Math.sin(tsec * 6) * 5 : 0;
        // v73 : mouvements amplifiés pendant les shows
        if (key && showActive(key, tsec)) {
          const el = tsec - SHOWS[key].startedAt;
          if (key === "agathe") { dance = -Math.abs(Math.sin(el * 9)) * 16; sway = Math.sin(el * 9) * 14; }
          if (key === "edouard") { const fp = el % 0.9; lunge = fp < 0.45 ? Math.sin((fp / 0.45) * Math.PI) : 0; }
        }
        const scx = p[0] * TILE + 16 + lunge * 8 + sway, scy = p[1] * TILE + 16 + dance;
        if (key === "martin" && showActive("martin", tsec)) drawMartinProne(ctx, scx, scy);
        else drawCharacter(ctx, scx, scy, data.look, 0, lunge);
        if (data.sing) drawSingNotes(ctx, p[0] * TILE + 16, p[1] * TILE + 16 + dance, t);
        drawSuspectExtra(data, scx, scy);
        if (key) drawShow(ctx, key, scx, scy, tsec);
      } else if (!game.inCar) drawPlayer(ctx, game.player, game.facing);
    }
  }
  drawFx(ctx);
  // murs HAUTS translucides PAR-DESSUS les personnages : le mur departe
  // vraiment au-dessus de sa tuile et on voit l'enqueteur marcher derriere
  ctx.globalAlpha = 0.72;
  ctx.drawImage(bgFaces[game.floor], 0, 0, MAP_W * TILE, MAP_H * TILE);
  ctx.globalAlpha = 1;

  drawLighting(game.floor, t, game.player.x + 10, game.player.y + 10);
  // Brouillard de guerre : rond fondu centre sur l'enqueteur (plus de tuiles).
  // Un degradé radial doux dessine un halo de lanterne autour du perso.
  const fpx = game.player.x + 10, fpy = game.player.y + 10;
  const fogR = 270;
  const fog = ctx.createRadialGradient(fpx, fpy, fogR * 0.2, fpx, fpy, fogR);
  fog.addColorStop(0, "rgba(5,6,14,0)");
  fog.addColorStop(0.45, "rgba(5,6,14,0.12)");
  fog.addColorStop(0.75, "rgba(5,6,14,0.5)");
  fog.addColorStop(1, "rgba(5,6,14,0.94)");
  ctx.fillStyle = fog;
  ctx.fillRect(0, 0, MAP_W * TILE, MAP_H * TILE);
  ctx.restore();

  // ---- interface (espace écran)
  drawLabels();
  drawVignette();
  if (game.showMap) drawSidebar(t);
  drawHud();

  // indicateur du joystick tactile
  if (joy.on) {
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 34, 0, Math.PI * 2); ctx.stroke();
    const d = Math.min(34, Math.hypot(joy.dx, joy.dy));
    const a = Math.atan2(joy.dy, joy.dx);
    ctx.fillStyle = "rgba(255,255,255,0.3)";
    ctx.beginPath();
    ctx.arc(joy.ox + Math.cos(a) * d, joy.oy + Math.sin(a) * d, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1;
  }

  if (game.state === "arrival") {
    ctx.save();
    ctx.textAlign = "center";
    ctx.font = "bold 30px Georgia, serif";
    ctx.fillStyle = "rgba(240,232,216,0.95)";
    ctx.shadowColor = "rgba(0,0,0,0.8)";
    ctx.shadowBlur = 8;
    ctx.fillText("L'enquêteur arrive… (touchez pour passer)", WIDTH / 2, HEIGHT - 120);
    ctx.restore();
  }

  if (game.state === "dialog") {
    drawPanel("Témoignage / Découverte", ["", ...wrap(game.dialog, 34), "", "(E pour continuer)"], COLORS.GOLD);
  } else if (game.state === "journal") {
    // gros texte : on affiche les entrees les plus recentes qui tiennent
    const maxLines = Math.max(6, Math.floor((HEIGHT - 240) / 54));
    const counts = game.journal.map(l => wrap(l, 34).length + 1);
    let total = 2, start = game.journal.length; // "" + "(J pour fermer)"
    for (let i = game.journal.length - 1; i >= 0; i--) {
      if (total + counts[i] > maxLines) break;
      total += counts[i]; start = i;
    }
    const lines = [""];
    if (start >= game.journal.length) lines.push("Aucun indice pour l'instant.");
    for (let i = start; i < game.journal.length; i++) lines.push(...wrap(game.journal[i], 34), "");
    lines.push("(J pour fermer)");
    drawPanel("Journal d'enquête", lines, COLORS.GOLD);
  } else if (game.state === "win") {
    drawWin(t);
  }
}

function loop() {
  if (game.state === "intro") {
    game.introT += 1 / 60;
    if (game.introT > 7.2) endIntro();
  } else if (game.state === "arrival") {
    updateArrival();
  } else if (game.state === "platintro") {
    plat.introT += 1 / 60;
    if (plat.introT > 3.2) { initPlat(); game.state = "plat"; }
  } else if (game.state === "plat") {
    updatePlat();
  } else if (game.state === "platwin") {
    plat.winT += 1 / 60;
    if (plat.winT > 9.0) continuePlat();
  } else if (game.state === "arkintro") {
    ark.introT += 1 / 60;
    if (ark.introT > 3.2) { initArk(); game.state = "ark"; }
  } else if (game.state === "ark") {
    updateArk();
  } else if (game.state === "arkwin") {
    ark.winT += 1 / 60;
    if (ark.winT > 9.0) continueArk();
  } else if (game.state === "invintro") {
    inv.introT += 1 / 60;
    if (inv.introT > 3.2) { initInv(); game.state = "inv"; }
  } else if (game.state === "inv") {
    updateInv();
  } else if (game.state === "invwin") {
    inv.winT += 1 / 60;
    if (inv.winT > 9.0) continueInv();
  } else if (game.state === "pacintro") {
    pac.introT += 1 / 60;
    if (pac.introT > 3.4) { initPac(); game.state = "pac"; }
  } else if (game.state === "pac") {
    updatePac();
  } else if (game.state === "pacwin") {
    pac.winT += 1 / 60;
    if (pac.winT > 9.0) finishPac();
  } else if (game.state === "memintro") {
    mem.introT += 1 / 60;
    if (mem.introT > 2.5) { initMem(); game.state = "mem"; }
  } else if (game.state === "mem") {
    updateMem(1 / 60);
  } else if (game.state === "memwin") {
    mem.winT += 1 / 60;
  } else if (game.state === "snowintro") {
    if (!snow) snow = { introT: 0 }; snow.introT += 1 / 60;
    if (snow.introT > 2.5) { initSnow(); game.state = "snow"; }
  } else if (game.state === "snow") {
    updateSnow(1 / 60, pressed);
  } else if (game.state === "snowwin") {
    snow.winT += 1 / 60;
  } else if (game.state === "cuisineintro") {
    cuisine.introT += 1 / 60;
    if (cuisine.introT > 2.5) { initCuisine(); game.state = "cuisine"; }
  } else if (game.state === "cuisine") {
    updateCuisine(1 / 60);
  } else if (game.state === "cuisinewin") {
    cuisine.winT += 1 / 60;
  } else if (game.state === "play") {
    const [dx, dy] = moveAxes();
    if (game.onSkis) {
      driveSkis(dx, dy);
    } else if (game.inCar) {
      driveCar(dx, dy);
    } else {
      movePlayer(dx, dy);
      if (dx || dy) { game.stepT -= 1 / 60; if (game.stepT <= 0) { stepFx(); game.stepT = 0.27; } }
      else game.stepT = 0;
      checkStairs();
    }
    updateRoom();
    updateCritters(1 / 60);
    updateShows(Date.now() / 1000);
    updateFx(1 / 60);
    checkSoundCues();
    // astuce près de l'escalier
    const [tx, ty] = playerTile();
    const onStair = (tx === STAIR_UP[0] && ty === STAIR_UP[1]) || (tx === STAIR_DOWN[0] && ty === STAIR_DOWN[1]);
    const nearStair =
      (Math.abs(tx - STAIR_UP[0]) <= 1 && Math.abs(ty - STAIR_UP[1]) <= 1) ||
      (Math.abs(tx - STAIR_DOWN[0]) <= 1 && Math.abs(ty - STAIR_DOWN[1]) <= 1);
    if (nearStair && !onStair && game.floor < 2) {
      game.banner = "Marchez sur l'escalier pour changer d'étage.";
    } else if (game.banner === "Marchez sur l'escalier pour changer d'étage.") {
      game.banner = "";
    }
  }
  draw();
  requestAnimationFrame(loop);
}

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}

// Mise a jour quasi instantanee : version.json (petit fichier, anti-cache
// unique qui contourne aussi le CDN) est verifie au demarrage et a chaque
// retour sur l'app. Si une version plus recente existe, on affiche une
// banniere puis on recharge tout seul — sans attendre l'utilisateur.

// ============================================================ mini-jeux v61
// ---- Memory de Noël ----
const mem = { cards: [], sel: [], moves: 0, t: 0, lock: 0, introT: 0, winT: 0, preview: 0, elapsed: 0 };
function initMem() {
  const cards = MEM_CARDS.concat(MEM_CARDS);
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  mem.cards = cards.map((c) => ({ type: c, face: false, done: false }));
  mem.sel = []; mem.moves = 0; mem.t = 0; mem.lock = 0; mem.preview = 3; mem.elapsed = 0;
  setMusic("jingle");
}
function memCardRect(i) {
  const col = i % MEM_COLS, row = Math.floor(i / MEM_COLS);
  const totalW = MEM_COLS * MEM_CARD_W + (MEM_COLS - 1) * MEM_GAP;
  const totalH = MEM_ROWS * MEM_CARD_H + (MEM_ROWS - 1) * MEM_GAP;
  const x0 = Math.floor((WIDTH - totalW) / 2);
  const y0 = Math.max(110, Math.floor((MG_BOTTOM - totalH) / 2));
  return { x: x0 + col * (MEM_CARD_W + MEM_GAP), y: y0 + row * (MEM_CARD_H + MEM_GAP), w: MEM_CARD_W, h: MEM_CARD_H };
}
function memClick(mx, my) {
  if (game.state !== "mem" || !mem.cards.length || mem.lock > 0 || mem.preview > 0) return;
  for (let i = 0; i < mem.cards.length; i++) {
    const c = mem.cards[i];
    if (c.done || c.face) continue;
    const r = memCardRect(i);
    if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
      c.face = true; mem.sel.push(i); sfxBlip();
      if (mem.sel.length === 2) {
        const [a, b] = mem.sel; mem.moves++;
        if (mem.cards[a].type === mem.cards[b].type) {
          mem.cards[a].done = mem.cards[b].done = true;
          mem.sel = []; sfxSparkle();
        } else { mem.lock = 0.8; }
      }
      return;
    }
  }
}
function updateMem(dt) {
  if (game.state !== "mem") return;
  mem.t += dt;
  if (mem.preview > 0) {
    mem.preview = Math.max(0, mem.preview - dt);
    return;
  }
  mem.elapsed += dt;
  if (mem.lock > 0) {
    mem.lock -= dt;
    if (mem.lock <= 0 && mem.sel.length === 2) {
      for (const i of mem.sel) mem.cards[i].face = false;
      mem.sel = [];
    }
  }
  if (mem.cards.length && mem.cards.every((c) => c.done)) {
    game.state = "memwin"; mem.winT = 0; sfxFanfare();
  }
}
function memRating() {
  return mem.moves <= 8 ? 3 : mem.moves <= 12 ? 2 : 1;
}
function drawMiniGameIntro(title, instruction) {
  const g = ctx;
  g.fillStyle = "#121828"; g.fillRect(0, 0, WIDTH, HEIGHT);
  g.textAlign = "center";
  g.fillStyle = "#fad250"; g.font = "bold 42px Georgia, serif";
  g.fillText(title, WIDTH / 2, MG_BOTTOM / 2 - 40);
  g.fillStyle = "#f0e8d8"; g.font = "26px sans-serif";
  g.fillText(instruction, WIDTH / 2, MG_BOTTOM / 2 + 10);
  g.fillStyle = "#9696aa"; g.font = "20px sans-serif";
  g.fillText("La partie commence dans un instant…", WIDTH / 2, MG_BOTTOM / 2 + 58);
  drawExitButton();
}
function drawMemIcon(g, typ, cx, cy, s) {
  const sc = 28, k = MEM_ICON_SCALE * (s || 1);
  g.save(); g.translate(cx, cy); g.scale(k, k);
  if (typ === "sapin") {
    g.fillStyle = "#227832";
    g.beginPath(); g.moveTo(0, -sc); g.lineTo(-sc / 2, 0); g.lineTo(sc / 2, 0); g.fill();
    g.beginPath(); g.moveTo(0, -sc / 2); g.lineTo(-sc * 0.7, sc / 2); g.lineTo(sc * 0.7, sc / 2); g.fill();
    g.fillStyle = "#5a3c1e"; g.fillRect(-4, sc / 2, 8, 6);
    g.fillStyle = "#fad250"; g.beginPath(); g.arc(0, -sc, 3, 0, Math.PI * 2); g.fill();
  } else if (typ === "cadeau") {
    g.fillStyle = "#d23c3c"; g.fillRect(-sc / 2, -sc / 3, sc, sc * 2 / 3);
    g.fillStyle = "#fad250"; g.fillRect(-3, -sc / 3, 6, sc * 2 / 3); g.fillRect(-sc / 2, -2, sc, 4);
  } else if (typ === "bougie") {
    g.fillStyle = "#f5f0dc"; g.fillRect(-5, -2, 10, sc / 2 + 4);
    g.strokeStyle = "#9a7b4f"; g.lineWidth = 1.2; g.strokeRect(-5, -2, 10, sc / 2 + 4);
    g.fillStyle = "#d9b23a"; g.fillRect(-5, 5, 10, 2);
    g.fillStyle = "#ffc850"; g.beginPath(); g.ellipse(0, -sc / 2 - 2, 4, 6, 0, 0, Math.PI * 2); g.fill();
  } else if (typ === "poisson") {
    g.fillStyle = "#e65a3c"; g.beginPath(); g.ellipse(0, 0, sc / 2, sc / 4, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#bc3c28"; g.beginPath(); g.moveTo(-sc / 2, 0); g.lineTo(-sc / 2 - 6, -5); g.lineTo(-sc / 2 - 6, 5); g.fill();
    g.fillStyle = "#382c2a"; g.beginPath(); g.arc(sc * 0.22, -2, 1.6, 0, Math.PI * 2); g.fill();
  } else if (typ === "etoile") {
    g.fillStyle = "#fad25a"; g.beginPath();
    for (let k = 0; k < 10; k++) {
      const r = k % 2 === 0 ? sc / 2 : sc / 4, a = -Math.PI / 2 + k * Math.PI / 5;
      g[k ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
    }
    g.fill();
  } else if (typ === "bonhomme") {
    g.fillStyle = "#fafafa"; g.strokeStyle = "#7b8794"; g.lineWidth = 1.2;
    g.beginPath(); g.arc(0, -sc / 3, sc / 3, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.arc(0, sc / 4, sc / 4, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = "#33343c";
    g.beginPath(); g.arc(-3, -sc / 3 - 2, 1.3, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(3, -sc / 3 - 2, 1.3, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(0, sc / 4 - 2, 1.4, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(0, sc / 4 + 4, 1.4, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#f08c28"; g.beginPath(); g.moveTo(0, -sc / 3); g.lineTo(6, -sc / 3 - 3); g.lineTo(0, -sc / 3 - 6); g.fill();
  }
  g.restore();
}
function drawMem(t) {
  const g = ctx;
  if (game.state === "memintro") { drawMiniGameIntro("Memory de Noël", "Retrouve les 6 paires après un aperçu de 3 secondes"); return; }
  const preview = mem.preview > 0;
  const pairs = mem.cards.filter(c => c.done).length / 2;
  g.fillStyle = "#121828"; g.fillRect(0, 0, WIDTH, HEIGHT);
  g.fillStyle = "#fad250"; g.font = "bold 30px Georgia, serif"; g.textAlign = "center";
  g.fillText(preview ? "Memorise bien les cartes !" : "Memory de Noël", WIDTH / 2, 42);
  g.fillStyle = preview ? "#8de08d" : "#c8c8dc"; g.font = "bold 20px ui-monospace, monospace";
  const info = preview ? "Début dans " + Math.ceil(mem.preview) + "…"
    : "Paires " + pairs + "/6 · Coups " + mem.moves + " · " + Math.floor(mem.elapsed) + " s";
  g.fillText(info, WIDTH / 2, 74);
  for (let i = 0; i < mem.cards.length; i++) {
    const c = mem.cards[i], r = memCardRect(i);
    if (c.face || c.done || preview) {
      g.fillStyle = "#f0ebdc"; rr(g, r.x, r.y, r.w, r.h, 12); g.fill();
      g.strokeStyle = c.done ? "#b43c3c" : preview ? "#d9b23a" : "#5a6ea0";
      g.lineWidth = 4; rr(g, r.x, r.y, r.w, r.h, 12); g.stroke();
      const iconX = r.x + r.w / 2, iconY = r.y + r.h / 2;
      g.fillStyle = c.done ? "#d7ead7" : "#dce8f5";
      g.beginPath(); g.arc(iconX, iconY, 62, 0, Math.PI * 2); g.fill();
      drawMemIcon(g, c.type, iconX, iconY, 1);
    } else {
      g.fillStyle = "#3c508c"; rr(g, r.x, r.y, r.w, r.h, 12); g.fill();
      g.strokeStyle = "#648cc8"; g.lineWidth = 4; rr(g, r.x, r.y, r.w, r.h, 12); g.stroke();
      g.fillStyle = "#c8dcff"; g.font = "bold 64px Georgia, serif";
      g.fillText("?", r.x + r.w / 2, r.y + r.h / 2 + 22);
    }
  }
  g.fillStyle = "#9696aa"; g.font = "16px ui-monospace, monospace";
  g.fillText(preview ? "Les cartes se cachent automatiquement" : "Touchez les cartes · ESC pour quitter", WIDTH / 2, MG_BOTTOM + 30);
  g.textAlign = "left";
  drawExitButton();
}
function drawMemWin(t) {
  drawMem(t);
  const stars = memRating();
  ctx.fillStyle = "rgba(0,0,20,0.78)"; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.textAlign = "center";
  ctx.fillStyle = "#fad250"; ctx.font = "bold 54px Georgia, serif";
  ctx.fillText("★".repeat(stars) + "☆".repeat(3 - stars), WIDTH / 2, HEIGHT / 2 - 100);
  ctx.fillStyle = "#8de08d"; ctx.font = "bold 36px Georgia, serif";
  ctx.fillText("BRAVO ! Les 6 paires sont trouvées !", WIDTH / 2, HEIGHT / 2 - 40);
  ctx.fillStyle = "#f0e8d8"; ctx.font = "bold 24px ui-monospace, monospace";
  ctx.fillText(mem.moves + " coups · " + Math.floor(mem.elapsed) + " secondes", WIDTH / 2, HEIGHT / 2 + 10);
  ctx.fillStyle = "#fad250"; ctx.font = "bold 22px ui-monospace, monospace";
  ctx.fillText("Touchez pour rejouer · E pour continuer", WIDTH / 2, HEIGHT / 2 + 70);
  ctx.textAlign = "left";
}

// ---- Bataille de boules de neige ----
// ---- Bataille de boules de neige : duel haut/bas style combat ----
// ---- Bataille de boules de neige : style WORMS, terrain montagne destructible ----
// ---- Bataille de neige style WORMS : 2 collines, Alpes, vent, puissance chargee ----
const SNOW_HP = 5;
const TERRAIN_W = 960;
let snow = null;

// Sol remonté au-dessus des touches (MG_BOTTOM = zone des flèches, on prend -230)
const SNOW_GROUND = () => MG_BOTTOM - 230;
const SNOW_SC = 0.85; // dézoom : persos un peu plus petits, espace de jeu plus grand

function makeTerrain(level) {
  const h = new Float32Array(TERRAIN_W), lvl = level === 2 ? 2 : 1;
  for (let x = 0; x < TERRAIN_W; x++) {
    const nx = x / TERRAIN_W;
    let y = 0.55
      + 0.28 * Math.exp(-Math.pow((nx - 0.10) / 0.09, 2))
      + 0.30 * Math.exp(-Math.pow((nx - 0.90) / 0.09, 2))
      + 0.08 * Math.sin(nx * 25) * Math.sin(nx * 7 + 1)
      + 0.04 * Math.sin(nx * 60 + 3);
    if (lvl === 2) y = 0.48
      + 0.24 * Math.exp(-Math.pow((nx - 0.10) / 0.075, 2))
      + 0.26 * Math.exp(-Math.pow((nx - 0.90) / 0.075, 2))
      + 0.20 * Math.exp(-Math.pow((nx - 0.50) / 0.11, 2))
      + 0.11 * Math.sin(nx * 31) * Math.sin(nx * 9 + 2)
      + 0.05 * Math.sin(nx * 73 + 1);
    h[x] = Math.max(0.2, Math.min(0.9, y));
  }
  return h;
}
function terrainYAt(hm, x) {
  const xi = Math.max(0, Math.min(TERRAIN_W - 1, Math.round(x)));
  return SNOW_GROUND() - hm[xi] * (SNOW_GROUND() * 0.7);
}
function digCrater(hm, cx, cy, r) {
  // Destruction = on RETIRE l'intersection entre le cercle (centre = point
  // d'impact, rayon r) et le décor plein. Concrètement, pour chaque colonne,
  // là où le cercle mord dans le sol, la surface descend jusqu'au bord
  // inférieur du cercle : on obtient un vrai trou en arc de cercle.
  const G = SNOW_GROUND();
  for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
    if (x < 0 || x >= TERRAIN_W) continue;
    const dx = x - cx;
    const dy = Math.sqrt(Math.max(0, r * r - dx * dx));
    const circleBottom = cy + dy;       // bord inférieur du cercle sur cette colonne
    const curY = terrainYAt(hm, x);     // surface actuelle du décor
    if (circleBottom > curY) {          // le cercle intersecte bien le décor
      const newH = (G - circleBottom) / (G * 0.7); // hauteur correspondant à ce bord
      hm[x] = Math.max(0.04, Math.min(hm[x], newH)); // on creuse, jamais on ne remonte
    }
  }
}
function initSnow(level) {
  const lvl = level === 2 ? 2 : 1, hm = makeTerrain(lvl), maxHp = lvl === 2 ? 4 : SNOW_HP;
  snow = {
    hm, hm0: Float32Array.from(hm), level: lvl, maxHp,
    me:  { x: 95, y: 0, hp: maxHp, face: 1,  dir: 0, vy: 0, fallStart: null },
    foe: { x: 865, y: 0, hp: maxHp, face: -1, dir: 0, vy: 0, fallStart: null },
    balls: [], particles: [], floatTexts: [], foeShots: 0,
    aim: -Math.PI / 3, power: 0.3, charging: false, chargeStart: 0,
    turn: "me", t: 0, shotActive: false, wind: 0, shake: 0, hitFlash: 0, over: false, winner: "", shotFlash: 0,
    introT: 0, winT: 0,
  };
  snow.me.y = terrainYAt(hm, snow.me.x);
  snow.foe.y = terrainYAt(hm, snow.foe.x);
  setMusic("inv");
}
function updateSnow(dt, keys) {
  if (!snow || snow.over || game.state !== "snow") return;
  snow.t += dt;
  snow.wind = (Math.sin(snow.t / (snow.level === 2 ? 2.1 : 3)) * 40 +
    Math.sin(snow.t / (snow.level === 2 ? 4.5 : 7)) * 20) * (snow.level === 2 ? 1.45 : 1);
  if (snow.shake > 0) snow.shake -= dt * 3;
  if (snow.hitFlash > 0) snow.hitFlash -= dt;
  const held = (code) => keys && typeof keys.has === "function" ? keys.has(code) : !!(keys && keys[code]);
  const p = snow.turn === "me" ? snow.me : snow.foe;
  if (snow.turn === "me") {
    if (held("ArrowLeft") || held("KeyQ") || touchHeld.has("ArrowLeft")) p.face = -1;
    if (held("ArrowRight") || held("KeyD") || touchHeld.has("ArrowRight")) p.face = 1;
    // Visée de TOUT EN BAS (quasi vertical vers le sol, aim > 0) à TOUT EN HAUT
    // (zenith aim = -PI/2, et un peu au-delà pour les cloches en arrière).
    if (held("ArrowUp") || held("KeyW") || touchHeld.has("ArrowUp")) snow.aim = Math.max(-Math.PI / 2 - 0.35, snow.aim - 1.6 * dt);
    if (held("ArrowDown") || held("KeyS") || touchHeld.has("ArrowDown")) snow.aim = Math.min(Math.PI / 2 - 0.18, snow.aim + 1.6 * dt);
  }
  if (snow.charging) {
    // v73 : la jauge OSCILLE en temps réel (0 -> 1 -> 0 -> 1...) tant qu'on
    // maintient : on VOIT le lancer commencer (ça s'anime aussitôt), on dose
    // en relâchant au bon moment, et on voit la fin (flash « TIR ! »).
    const el = snow.t - snow.chargeStart;
    snow.power = 1 - Math.abs(((el * 0.8) % 2) - 1);
  }
  if (snow.shotFlash > 0) snow.shotFlash -= dt;
  for (const pp of [snow.me, snow.foe]) {
    const gy = terrainYAt(snow.hm, pp.x);
    if (pp.y < gy - 1) {
      // chute dans un trou : gravité + poussière à l'atterrissage
      if (pp.fallStart == null) pp.fallStart = pp.y;
      pp.vy = (pp.vy || 0) + 1100 * dt;
      pp.y = Math.min(pp.y + pp.vy * dt, gy);
      if (pp.y >= gy) {
        const fallDist = gy - pp.fallStart;
        pp.vy = 0; pp.fallStart = null;
        burst(pp.x, gy, "#ffffff"); burst(pp.x, gy, "#c8d8e8");
        snow.shake = Math.max(snow.shake, 0.4);
        // Dégâts de chute : tomber de trop haut fait perdre une vie.
        if (fallDist > 45 && !snow.over) {
          pp.hp -= 1;
          snow.hitFlash = 0.5; snow.shake = 1;
          burst(pp.x, gy - 30, "#ff6060");
          sfxHurt();
          snow.floatTexts.push({ x: pp.x, y: gy - 80, text: "-1 ❤ CHUTE !", life: 1.8, color: "#ff6060" });
          if (pp.hp <= 0) {
            snow.over = true; snow.charging = false;
            snow.winner = pp === snow.me ? "L'ADVERSAIRE GAGNE !" : "TU AS GAGNÉ ! 🎉";
            if (pp === snow.foe) sfxFanfare(); else sfxHurt();
            game.state = "snowwin"; snow.winT = 0;
          }
        }
      }
    } else { pp.y = gy; pp.vy = 0; pp.fallStart = null; }
  }
  if (snow.turn === "foe" && !snow.shotActive) {
    if (!snow._foeThinking) { snow._foeThinking = true; snow._foeAt = snow.t; }
    if (snow.t - snow._foeAt >= (snow.level === 2 ? 0.75 : 1.2)) snowFoeShoot();
  }
  for (let i = snow.balls.length - 1; i >= 0; i--) {
    const b = snow.balls[i];
    b.vy += 400 * dt;
    b.vx += snow.wind * dt * 0.3;
    b.x += b.vx * dt; b.y += b.vy * dt;
    const target = b.owner === "me" ? snow.foe : snow.me;
    if (Math.abs(b.x - target.x) < 28 * SNOW_SC && Math.abs(b.y - (target.y - 35 * SNOW_SC)) < 45 * SNOW_SC) {
      target.hp--; snow.hitFlash = 0.5; snow.shake = 1;
      burst(b.x, b.y, "#ffffff"); burst(b.x, b.y, "#ff6060");
      sfxBoom();
      snow.balls.splice(i, 1);
      if (target.hp <= 0) {
        snow.over = true; snow.charging = false;
        snow.winner = target === snow.me ? "L'ADVERSAIRE GAGNE !" : "TU AS GAGNÉ ! 🎉";
        if (target === snow.foe) sfxFanfare(); else sfxHurt();
        game.state = "snowwin"; snow.winT = 0;
      } else finishSnowTurn();
      continue;
    }
    const gy = terrainYAt(snow.hm, b.x);
    if (b.y >= gy) {
      digCrater(snow.hm, b.x, b.y, 62);
      burst(b.x, b.y, "#ffffff"); burst(b.x, b.y, "#c8d8e8"); burst(b.x, b.y, "#8a6a4a");
      snow.shake = 0.9; sfxBoom();
      snow.balls.splice(i, 1);
      finishSnowTurn();
      continue;
    }
    if (b.y > MG_BOTTOM + 200 || b.x < -200 || b.x > WIDTH + 200) {
      snow.balls.splice(i, 1);
      finishSnowTurn();
    }
  }
  for (let i = snow.particles.length - 1; i >= 0; i--) {
    const pp = snow.particles[i];
    pp.x += (pp.vx + snow.wind) * dt; pp.y += pp.vy * dt; pp.vy += 450 * dt; pp.life -= dt;
    if (pp.life <= 0) snow.particles.splice(i, 1);
  }
  for (let i = snow.floatTexts.length - 1; i >= 0; i--) {
    const ft = snow.floatTexts[i];
    ft.y -= 34 * dt; ft.life -= dt;
    if (ft.life <= 0) snow.floatTexts.splice(i, 1);
  }
}
function burst(x, y, color) {
  for (let i = 0; i < 20; i++) {
    const a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 240;
    snow.particles.push({ x, y, vx: Math.cos(a)*s, vy: Math.sin(a)*s - 120, life: 0.4 + Math.random()*0.6, r: 2 + Math.random()*6, color });
  }
}
function snowFire(p, aim, power) {
  // puissance réglable : on peut envoyer la boule très doucement (petit power)
  // aim : 0 = horizontal, négatif = vers le haut, positif = vers le bas.
  const sp = 120 + power * 620;
  snow.balls.push({
    x: p.x + p.face * 30 * SNOW_SC, y: p.y - 40 * SNOW_SC,
    vx: p.face * Math.cos(aim) * sp,
    vy: Math.sin(aim) * sp,
    r: 15, owner: p === snow.me ? "me" : "foe",
  });
  snow.power = power;
  snow.shotActive = true;
  sfxSnow();
}
function finishSnowTurn() {
  if (!snow || snow.over) return;
  snow.shotActive = false;
  snow.charging = false;
  snow.turn = snow.turn === "me" ? "foe" : "me";
  snow._foeThinking = false;
}
function snowChargeStart() {
  if (snow && game.state === "snow" && !snow.over && snow.turn === "me" && !snow.shotActive) {
    snow.charging = true; snow.power = 0.05; snow.chargeStart = snow.t;
  }
}
function snowChargeEnd() {
  if (!snow || !snow.charging) return;
  snow.charging = false;
  snowFire(snow.me, snow.aim, snow.power);
  snow.shotFlash = 0.9; // flash « TIR ! » : on voit bien la fin du lancer
}
function snowShoot() {
  if (snow && game.state === "snow" && !snow.over && snow.turn === "me" && !snow.shotActive) {
    snowFire(snow.me, snow.aim, 0.4);
  }
}
function snowFoeShoot() {
  if (!snow || snow.over || snow.turn !== "foe" || snow.shotActive) return;
  const p = snow.foe;
  snow.foeShots = (snow.foeShots || 0) + 1;
  const dx = Math.max(1, Math.abs(snow.me.x - p.x));
  const relY = (snow.me.y - 24) - (p.y - 34); // torse du joueur vs main de l'adversaire
  p.face = snow.me.x < p.x ? -1 : 1;
  // Visée balistique : on résout la trajectoire (gravité 400) pour viser juste.
  let power = snow.level === 2 ? 0.9 : 0.85;
  const sp = 120 + power * 620;
  const k = 200 * dx * dx / (sp * sp);
  const disc = dx * dx - 4 * k * (k - relY);
  let aim;
  if (disc >= 0) aim = -Math.atan((dx - Math.sqrt(disc)) / (2 * k)); // trajectoire plate
  else aim = -Math.PI / 4; // hors de portée : cloche à 45°
  // Les 4 premiers tirs sont approximatifs ; ensuite l'adversaire s'améliore
  // (mais garde une petite erreur résiduelle pour rester battable).
  const skill = snow.level === 2 ? Math.min(1, 0.35 + Math.max(0, (snow.foeShots - 2) / 5))
    : Math.min(1, Math.max(0, (snow.foeShots - 4) / 4));
  const errA = snow.level === 2 ? 0.05 + 0.20 * (1 - skill) : 0.08 + 0.42 * (1 - skill);
  const errP = snow.level === 2 ? 0.04 + 0.14 * (1 - skill) : 0.06 + 0.26 * (1 - skill);
  aim += (Math.random() - 0.5) * 2 * errA;
  power = Math.max(0.2, Math.min(1, power + (Math.random() - 0.5) * 2 * errP));
  snowFire(p, aim, power);
}
function drawTerrain(g, hm, t) {
  const bottom = MG_BOTTOM + 60;
  const hm0 = (snow && snow.hm0) ? snow.hm0 : hm;
  // 1) Masse de roche : du contour de surface jusqu'en bas de l'écran.
  //    Les cratères creusent le contour -> de vraies cuvettes dans le décor.
  const rockGrad = g.createLinearGradient(0, SNOW_GROUND() - 220, 0, bottom);
  rockGrad.addColorStop(0, "#6a5238");
  rockGrad.addColorStop(0.5, "#4a3826");
  rockGrad.addColorStop(1, "#241a10");
  g.fillStyle = rockGrad;
  g.beginPath(); g.moveTo(0, bottom);
  for (let x = 0; x <= TERRAIN_W; x += 2) g.lineTo(x, terrainYAt(hm, x));
  g.lineTo(TERRAIN_W, bottom); g.closePath(); g.fill();
  // 2) Ombre au fond des cratères : on assombrit le sol là où il a été creusé
  //    (surface actuelle plus bas que la surface d'origine) -> profondeur visible.
  for (let x = 0; x < TERRAIN_W; x += 2) {
    const xi = Math.min(TERRAIN_W - 1, x);
    const y0 = terrainYAt(hm0, xi);
    const y1 = terrainYAt(hm, xi);
    if (y1 > y0 + 2) {
      const depth = Math.min(1, (y1 - y0) / 90);
      const shade = g.createLinearGradient(0, y1, 0, y1 + 34);
      shade.addColorStop(0, "rgba(6,4,2," + (0.30 + 0.5 * depth).toFixed(2) + ")");
      shade.addColorStop(1, "rgba(6,4,2,0)");
      g.fillStyle = shade;
      g.fillRect(x, y1, 2, 34);
    }
  }
  // 3) Manteau de neige en surface : fine bande qui épouse le relief et plonge
  //    dans les trous (le trou reste bien visible car la neige suit le creux).
  g.fillStyle = "#f4f8ff";
  g.beginPath();
  g.moveTo(0, terrainYAt(hm, 0));
  for (let x = 0; x <= TERRAIN_W; x += 2) g.lineTo(x, terrainYAt(hm, x));
  for (let x = TERRAIN_W; x >= 0; x -= 2) g.lineTo(x, terrainYAt(hm, x) + 11);
  g.closePath(); g.fill();
  // 4) liseré bleuté sous la neige pour marquer le relief
  g.strokeStyle = "rgba(150,180,225,0.55)"; g.lineWidth = 2;
  g.beginPath();
  for (let x = 0; x <= TERRAIN_W; x += 3) {
    const y = terrainYAt(hm, x) + 11;
    if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.stroke(); g.lineWidth = 1;
}
function drawAlps(g, t, viewH) {
  // chaîne des Alpes en arrière-plan avec glaciers
  const layers = [
    { col: "rgba(120,140,180,0.45)", base: viewH * 0.42, amp: 90, freq: 0.008 },
    { col: "rgba(160,180,210,0.6)",  base: viewH * 0.52, amp: 70, freq: 0.012 },
    { col: "rgba(210,225,245,0.9)",  base: viewH * 0.62, amp: 55, freq: 0.018 },
  ];
  for (const L of layers) {
    g.fillStyle = L.col;
    g.beginPath(); g.moveTo(0, viewH);
    for (let x = 0; x <= WIDTH; x += 8) {
      const y = L.base - Math.abs(Math.sin(x * L.freq + L.base)) * L.amp - Math.sin(x * L.freq * 3) * L.amp * 0.3;
      g.lineTo(x, y);
    }
    g.lineTo(WIDTH, viewH); g.closePath(); g.fill();
    // neige sur les sommets (couche blanche)
    g.fillStyle = "rgba(255,255,255,0.85)";
    g.beginPath(); g.moveTo(0, viewH);
    for (let x = 0; x <= WIDTH; x += 8) {
      const y = L.base - Math.abs(Math.sin(x * L.freq + L.base)) * L.amp - Math.sin(x * L.freq * 3) * L.amp * 0.3;
      if (y < L.base - L.amp * 0.5) g.lineTo(x, y); else g.lineTo(x, L.base);
    }
    g.lineTo(WIDTH, viewH); g.closePath(); g.fill();
  }
}
function drawFighter(g, p, color, isAiming) {
  const x = p.x, y = p.y;
  g.save();
  g.translate(x, y); g.scale(SNOW_SC, SNOW_SC); g.translate(-x, -y); // dézoom
  // ombre portée
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.beginPath(); g.ellipse(x, y + 3, 24, 6, 0, 0, Math.PI * 2); g.fill();
  // corps (bonhomme de neige style bonhomme = 2 boules) ou perso habillé ? -> perso avec bonnet
  g.fillStyle = "#2a3a6a";
  g.fillRect(x - 13, y - 20, 10, 20); g.fillRect(x + 3, y - 20, 10, 20);
  g.fillStyle = color;
  rr(g, x - 20, y - 58, 40, 42, 11); g.fill();
  g.fillStyle = "rgba(255,255,255,0.3)";
  rr(g, x - 20, y - 58, 40, 10, 11); g.fill();
  g.fillStyle = "#e8b98a";
  g.beginPath(); g.arc(x, y - 68, 15, 0, Math.PI * 2); g.fill();
  g.fillStyle = color;
  g.beginPath(); g.arc(x, y - 72, 15, Math.PI, 0); g.fill();
  g.beginPath(); g.arc(x, y - 86, 5.5, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#222";
  g.beginPath(); g.arc(x - 5 * p.face, y - 68, 2.3, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(x + 5 * p.face, y - 68, 2.3, 0, Math.PI * 2); g.fill();
  if (isAiming && snow) {
    // bras + boule
    const a = snow.aim;
    const hx = x + p.face * 32 * SNOW_SC, hy = y - 38 * SNOW_SC;
    g.strokeStyle = color; g.lineWidth = 7;
    g.beginPath(); g.moveTo(x + 6 * p.face, y - 44); g.lineTo(hx, hy); g.stroke(); g.lineWidth = 1;
    g.fillStyle = "#fff";
    g.beginPath(); g.arc(hx, hy, 11, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#b8c8dc"; g.lineWidth = 2; g.beginPath(); g.arc(hx, hy, 11, 0, Math.PI * 2); g.stroke(); g.lineWidth = 1;
    // preview trajectoire : MEME physique que le vrai tir (dt = 1/60, même gravité)
    const spPrev = 120 + snow.power * 620;
    let px = x + p.face * 30 * SNOW_SC, py = y - 40 * SNOW_SC;
    let pvx = p.face * Math.cos(a) * spPrev, pvy = Math.sin(a) * spPrev;
    const pdt = 1 / 60;
    for (let s2 = 0; s2 < 150; s2++) {
      pvy += 400 * pdt; pvx += snow.wind * pdt * 0.3; px += pvx * pdt; py += pvy * pdt;
      if (s2 % 4 === 0) {
        g.fillStyle = "rgba(20,30,60,0.55)";
        g.beginPath(); g.arc(px, py, 4, 0, Math.PI * 2); g.fill();
        g.fillStyle = "rgba(255,255,255,0.95)";
        g.beginPath(); g.arc(px, py, 2.8, 0, Math.PI * 2); g.fill();
      }
      if (py > terrainYAt(snow.hm, px) || px < 0 || px > WIDTH) break;
    }
  }
  g.restore();
}
function hpBarColor(ratio) {
  return ratio > 0.5 ? "#50e050" : ratio > 0.25 ? "#ffd700" : "#ff4060";
}
function drawHpPanel(g, x, y, w, name, hp, color, active, maxHp) {
  const hearts = maxHp || SNOW_HP, ratio = Math.max(0, Math.min(1, hp / hearts));
  g.fillStyle = active ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.05)";
  rr(g, x, y, w, 44, 10); g.fill();
  g.strokeStyle = active ? color : "rgba(255,255,255,0.18)";
  g.lineWidth = active ? 2.5 : 1;
  rr(g, x, y, w, 44, 10); g.stroke(); g.lineWidth = 1;
  g.textAlign = "left"; g.font = "bold 21px Georgia, serif";
  g.fillStyle = color; g.fillText(name, x + 12, y + 30);
  g.font = "bold 23px sans-serif";
  for (let i = 0; i < hearts; i++) {
    g.fillStyle = i < hp ? hpBarColor(ratio) : "rgba(255,255,255,0.16)";
    g.fillText("❤", x + 80 + i * 26, y + 31);
  }
  g.fillStyle = "#fff"; g.font = "bold 19px sans-serif";
  g.fillText(Math.max(0, hp) + "/" + hearts, x + 80 + hearts * 26 + 6, y + 30);
  const bx = x + 80, by = y + 37, bw = w - 96;
  g.fillStyle = "rgba(255,255,255,0.14)";
  rr(g, bx, by, bw, 5, 2); g.fill();
  if (ratio > 0) {
    g.fillStyle = hpBarColor(ratio);
    rr(g, bx, by, Math.max(4, bw * ratio), 5, 2); g.fill();
  }
}
function drawSnowGame(t) {
  if (game.state === "snowintro" || !snow || !snow.me) {
    drawMiniGameIntro("Bataille de boules de neige", "Vise de tout en bas à tout en haut, dose ta force… et attention aux chutes !");
    return;
  }
  const g = ctx;
  const viewH = MG_BOTTOM;
  const shkX = snow.shake > 0 ? Math.sin(t * 60) * 9 * snow.shake : 0;
  g.save(); g.translate(shkX, 0);
  // ciel alpin crépuscule
  const sky = g.createLinearGradient(0, 0, 0, viewH);
  sky.addColorStop(0, "#0a1535"); sky.addColorStop(0.45, "#3a6aaa"); sky.addColorStop(0.75, "#c8d8f0"); sky.addColorStop(1, "#eef4ff");
  g.fillStyle = sky; g.fillRect(-20, -20, WIDTH + 40, viewH + 40);
  // soleil
  const sun = g.createRadialGradient(WIDTH * 0.75, viewH * 0.3, 0, WIDTH * 0.75, viewH * 0.3, 70);
  sun.addColorStop(0, "rgba(255,250,230,0.95)"); sun.addColorStop(0.4, "rgba(255,230,170,0.4)"); sun.addColorStop(1, "rgba(255,220,150,0)");
  g.fillStyle = sun; g.beginPath(); g.arc(WIDTH * 0.75, viewH * 0.3, 70, 0, Math.PI * 2); g.fill();
  // étoiles hautes
  for (let i = 0; i < 40; i++) {
    g.fillStyle = "rgba(255,255,255," + (0.3 + 0.6 * Math.abs(Math.sin(t / 700 + i))).toFixed(2) + ")";
    g.fillRect((Math.sin(i * 91.7) * 0.5 + 0.5) * WIDTH, (Math.sin(i * 37.3) * 0.5 + 0.5) * viewH * 0.3, 2, 2);
  }
  // ALPES en arrière-plan
  drawAlps(g, t, viewH);
  // NEIGE QUI TOMBE + VENT (les flocons dérivent selon le vent)
  for (let i = 0; i < 120; i++) {
    const baseX = (Math.sin(i * 57.3) * 0.5 + 0.5) * WIDTH;
    const fx = (baseX + t * (snow.wind * 0.8 + 15) + Math.sin(t / 800 + i) * 25) % WIDTH;
    const fy = ((Math.sin(i * 23.7) * 0.5 + 0.5) * viewH + t * (40 + (i % 5) * 15)) % viewH;
    g.fillStyle = "rgba(255,255,255," + (0.5 + 0.5 * ((i % 3) / 3)).toFixed(2) + ")";
    g.beginPath(); g.arc((fx + WIDTH) % WIDTH, fy, 1.5 + (i % 3) * 0.7, 0, Math.PI * 2); g.fill();
  }
  // terrain
  drawTerrain(g, snow.hm, t);
  // sapins
  for (const tx of [50, 260, 480, 700, 910]) {
    const ty = terrainYAt(snow.hm, tx);
    g.fillStyle = "#3a2410"; g.fillRect(tx - 3, ty - 6, 6, 8);
    for (let l = 0; l < 3; l++) {
      const lw = 20 - l * 5, ly = ty - 6 - l * 11;
      g.fillStyle = "#1a4a28";
      g.beginPath(); g.moveTo(tx, ly - 13); g.lineTo(tx - lw, ly); g.lineTo(tx + lw, ly); g.fill();
      g.fillStyle = "rgba(255,255,255,0.9)";
      g.beginPath(); g.moveTo(tx, ly - 13); g.lineTo(tx - lw * 0.4, ly - 5); g.lineTo(tx + lw * 0.4, ly - 5); g.fill();
    }
  }
  // persos (bien visibles sur leurs collines)
  drawFighter(g, snow.me, "#d82828", snow.turn === "me" && !snow.over);
  drawFighter(g, snow.foe, "#2060d8", snow.turn === "foe" && !snow.over);
  // boules
  for (const b of snow.balls) {
    g.fillStyle = "#fff"; g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#b0c0d8"; g.lineWidth = 2; g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.stroke(); g.lineWidth = 1;
  }
  // particules
  for (const p of snow.particles) {
    g.globalAlpha = Math.max(0, p.life * 1.8);
    g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  if (snow.hitFlash > 0) { g.fillStyle = "rgba(255,60,50," + (snow.hitFlash * 0.5).toFixed(2) + ")"; g.fillRect(-20, -20, WIDTH + 40, viewH + 40); }
  g.restore();
  // HUD : vies bien visibles (cœurs pleins/vides + valeur numérique)
  g.fillStyle = "rgba(5,8,25,0.8)"; g.fillRect(0, 0, WIDTH, 58);
  const HPW = 286;
  drawHpPanel(g, 10, 7, HPW, "TOI", snow.me.hp, "#ff5050", snow.turn === "me", snow.maxHp);
  drawHpPanel(g, WIDTH - 96 - HPW, 7, HPW, "ADV.", snow.foe.hp, "#50a0ff", snow.turn === "foe", snow.maxHp);
  const midX = (10 + HPW + (WIDTH - 96 - HPW)) / 2;
  g.textAlign = "center";
  g.font = "bold 19px sans-serif";
  g.fillStyle = snow.turn === "me" ? "#ffd700" : "#aac";
  g.fillText("N" + snow.level + " · " + (snow.turn === "me" ? "☃️ TON TOUR" : "Tour adverse…"), midX, 27);
  g.fillStyle = snow.level === 2 ? "#8ad8ff" : "#aac"; g.font = "16px sans-serif";
  g.fillText((snow.level === 2 ? "💨 TEMPÊTE " : "💨 vent ") + (snow.wind > 0 ? "→" : "←") + " " + Math.abs(Math.round(snow.wind)), midX, 49);
  // JAUGE DE FORCE animée en TEMPS RÉEL (v73) : au repos elle est estompée,
  // dès qu'on MAINTIENT elle s'anime (oscillation 0->1->0) avec bordure dorée
  // pulsée et curseur mobile — on voit le lancer COMMENCER — puis au relâchement
  // flash vert « TIR ! » avec la force verrouillée — on voit le lancer FINIR.
  if (snow.turn === "me" && !snow.over) {
    const gw = 440, gh = 26, gx = (WIDTH - gw) / 2, gy = 78;
    const pw = Math.max(0, Math.min(1, snow.power));
    const charging = snow.charging;
    const justFired = snow.shotFlash > 0;
    g.save();
    if (!charging && !justFired) g.globalAlpha = 0.45; // au repos : estompée
    g.fillStyle = "rgba(5,8,25,0.85)";
    rr(g, gx - 5, gy - 5, gw + 10, gh + 10, 12); g.fill();
    const pulse = 0.55 + 0.45 * Math.abs(Math.sin(snow.t * 8));
    g.strokeStyle = charging ? "rgba(255,215,0," + pulse.toFixed(2) + ")"
      : justFired ? "#50e050" : "rgba(255,255,255,0.55)";
    g.lineWidth = (charging || justFired) ? 3 : 1.5;
    rr(g, gx - 5, gy - 5, gw + 10, gh + 10, 12); g.stroke(); g.lineWidth = 1;
    const grad = g.createLinearGradient(gx, 0, gx + gw, 0);
    grad.addColorStop(0, "#50e050"); grad.addColorStop(0.5, "#ffd700"); grad.addColorStop(1, "#ff3030");
    g.fillStyle = grad;
    rr(g, gx, gy, Math.max(8, gw * pw), gh, 8); g.fill();
    if (charging) { // curseur mobile bien visible pendant la charge
      g.fillStyle = "#fff";
      g.fillRect(gx + gw * pw - 2, gy - 4, 4, gh + 8);
    }
    const txt = charging ? "CHARGE… " + Math.round(pw * 100) + " % · relâche !"
      : justFired ? "TIR ! " + Math.round(pw * 100) + " %"
      : "FORCE " + Math.round(pw * 100) + " % · maintenir";
    g.font = "bold 18px sans-serif"; g.textAlign = "center";
    g.fillStyle = "rgba(0,0,0,0.7)"; g.fillText(txt, WIDTH / 2 + 1, gy + 20);
    g.fillStyle = charging ? "#ffd700" : justFired ? "#50e050" : "#fff";
    g.fillText(txt, WIDTH / 2, gy + 19);
    g.restore();
    g.font = "bold 16px sans-serif"; g.fillStyle = "rgba(255,255,255,0.9)"; g.textAlign = "center";
    g.fillText("◀ ▶ direction · ▲ ▼ viser · MAINTENIR pour charger", WIDTH / 2, gy + 52);
    g.fillText("Relâche pour tirer · attention aux chutes !", WIDTH / 2, gy + 76);
    g.textAlign = "left";
  }
  // textes flottants (dégâts de chute…)
  for (const ft of snow.floatTexts) {
    g.globalAlpha = Math.max(0, Math.min(1, ft.life));
    g.fillStyle = ft.color; g.font = "bold 26px sans-serif"; g.textAlign = "center";
    g.fillText(ft.text, ft.x, ft.y);
  }
  g.globalAlpha = 1;
  g.textAlign = "left";
  drawExitButton();
}
function snowPlayerWon() {
  return !!snow && snow.winner.startsWith("TU AS GAGNÉ");
}
function continueSnow() {
  if (!snow) { game.state = "play"; setMusicFloor(game.floor); return; }
  if (!snowPlayerWon()) { initSnow(snow.level); game.state = "snow"; return; }
  if (snow.level === 1) { initSnow(2); game.state = "snow"; return; }
  game.state = "play"; setMusicFloor(game.floor);
}
function drawSnowWin(t) {
  drawSnowGame(t);
  const won = snowPlayerWon(), next = won && snow.level === 1;
  ctx.fillStyle = "rgba(0,0,20,0.75)"; ctx.fillRect(0, 0, WIDTH, MG_BOTTOM);
  ctx.fillStyle = won ? "#ffd700" : "#ff6060";
  ctx.font = "bold 54px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText(next ? "NIVEAU 1 RÉUSSI !" : won ? "NIVEAU 2 RÉUSSI !" : snow.winner, WIDTH / 2, MG_BOTTOM / 2 - 20);
  ctx.fillStyle = "#fff"; ctx.font = "bold 24px sans-serif";
  const msg = !won ? "Touchez pour réessayer le niveau " + snow.level
    : next ? "Touchez pour affronter la TEMPÊTE" : "Touchez l'écran pour continuer";
  ctx.fillText(msg, WIDTH / 2, MG_BOTTOM / 2 + 40);
  if (next) {
    ctx.font = "bold 19px sans-serif";
    ctx.fillText("Relief différent · vent plus fort · adversaire plus précis", WIDTH / 2, MG_BOTTOM / 2 + 76);
  }
  ctx.textAlign = "left";
}

const CUISINE_STEPS = 20;

// ---- bouton Exit visuel en haut à droite pour tous les mini-jeux ----
function drawExitButton() {
  const g = ctx;
  const bs = 72, bx = WIDTH - bs - 16, by = 16;
  g.fillStyle = "rgba(200,40,40,0.9)";
  rr(g, bx, by, bs, bs, 16); g.fill();
  g.strokeStyle = "#ff8080"; g.lineWidth = 4;
  rr(g, bx, by, bs, bs, 16); g.stroke();
  g.lineWidth = 1;
  g.strokeStyle = "#fff"; g.lineWidth = 7;
  g.beginPath();
  g.moveTo(bx + 20, by + 20); g.lineTo(bx + bs - 20, by + bs - 20);
  g.moveTo(bx + bs - 20, by + 20); g.lineTo(bx + 20, by + bs - 20);
  g.stroke();
  g.lineWidth = 1;
  g.fillStyle = "#fff"; g.font = "bold 16px sans-serif"; g.textAlign = "center";
  g.fillText("QUITTER", bx + bs / 2, by + bs + 18);
  return { x: bx, y: by, w: bs, h: bs };
}
function exitButtonHit(mx, my) {
  const bs = 72, b = { x: WIDTH - bs - 16, y: 16, w: bs, h: bs };
  return mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h;
}

const cuisine = {
  line1: { pos: 0 },   // sablés étoile
  line2: { pos: 0.15 }, // sablés ronds (décalé)
  speed: 0.16, step: 0, score: 0, misses: 0, t: 0,
  flash: 0, lastResult: "", resultT: 0, perfectT: 0, introT: 0, winT: 0,
  stars: [], snowmen: [],
};
function initCuisine() {
  cuisine.line1.pos = 0; cuisine.line2.pos = 0.15;
  cuisine.speed = 0.16; cuisine.step = 0; cuisine.score = 0; cuisine.misses = 0;
  cuisine.t = 0; cuisine.flash = 0; cuisine.lastResult = ""; cuisine.resultT = 0;
  cuisine.perfectT = 0; cuisine.stars = []; cuisine.snowmen = [];
  setMusic("plat");
}
function cuisineMiss(line) {
  line.pos = 0;
  cuisine.step++;
  cuisine.misses++;
  cuisine.lastResult = "RATÉ !";
  cuisine.resultT = 1.2;
  sfxHurt();
  if (cuisine.step >= CUISINE_STEPS) { game.state = "cuisinewin"; cuisine.winT = 0; sfxFanfare(); }
}
function updateCuisine(dt) {
  if (game.state !== "cuisine" || cuisine.step >= CUISINE_STEPS) return;
  cuisine.t += dt;
  cuisine.speed = 0.16 + cuisine.step * 0.02;
  cuisine.line1.pos += cuisine.speed * dt;
  cuisine.line2.pos += cuisine.speed * dt * 0.9;
  if (cuisine.flash > 0) cuisine.flash -= dt;
  if (cuisine.resultT > 0) cuisine.resultT -= dt;
  if (cuisine.perfectT > 0) cuisine.perfectT -= dt;
  if (cuisine.line1.pos >= 1) cuisineMiss(cuisine.line1);
  if (game.state === "cuisine" && cuisine.line2.pos >= 1) cuisineMiss(cuisine.line2);
}
function cuisineHit() {
  if (game.state !== "cuisine" || cuisine.step >= CUISINE_STEPS) return;
  // ligne du haut (étoiles) : zone 45%-55%
  const p1 = cuisine.line1.pos, p2 = cuisine.line2.pos;
  let hit = false, perfect = false;
  if (p1 >= 0.45 && p1 <= 0.55) { hit = true; perfect = Math.abs(p1 - 0.5) < 0.04; }
  else if (p2 >= 0.45 && p2 <= 0.55) { hit = true; perfect = Math.abs(p2 - 0.5) < 0.04; }
  if (hit) {
    if (perfect) {
      cuisine.score += 3; cuisine.lastResult = "⭐ PARFAIT ! ⭐"; cuisine.flash = 0.5; cuisine.perfectT = 1.5;
      cuisine.stars.push({ t: 0, x: 0, y: 0, vy: -100 });
      sfxSparkle(); setTimeout(() => sfxSparkle(), 100);
    } else {
      cuisine.score += 1; cuisine.lastResult = "Bonne étoile !"; cuisine.flash = 0.3; sfxBlip();
      cuisine.stars.push({ t: 0, x: 0, y: 0, vy: -60 });
    }
    if (p1 >= 0.45 && p1 <= 0.55) cuisine.line1.pos = -0.1; else cuisine.line2.pos = -0.1;
  } else {
    cuisine.lastResult = "Trop tôt / tard !"; cuisine.misses++; sfxHurt();
  }
  cuisine.resultT = 0.9;
  cuisine.step++;
  if (cuisine.step >= CUISINE_STEPS) { game.state = "cuisinewin"; cuisine.winT = 0; sfxFanfare(); }
}
function drawStar(g, cx, cy, r, color) {
  g.fillStyle = color || "#ffd700";
  g.beginPath();
  for (let k = 0; k < 10; k++) {
    const rr = k % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + k * Math.PI / 5;
    g[k ? "lineTo" : "moveTo"](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  g.closePath(); g.fill();
}
function drawSnowmanShape(g, cx, cy, s, color) {
  g.fillStyle = color || "#f8f8ff";
  g.beginPath(); g.arc(cx, cy - s * 0.5, s * 0.5, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(cx, cy + s * 0.3, s * 0.7, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#f08c28";
  g.beginPath(); g.moveTo(cx, cy - s * 0.5); g.lineTo(cx + s * 0.4, cy - s * 0.6); g.lineTo(cx, cy - s * 0.7); g.fill();
  g.fillStyle = "#222";
  g.beginPath(); g.arc(cx - s * 0.15, cy - s * 0.6, s * 0.08, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(cx + s * 0.15, cy - s * 0.6, s * 0.08, 0, Math.PI * 2); g.fill();
}

// Un sablé de Noël : doré, avec sucre glace ou pépites selon la forme
function drawSable(g, cx, cy, r, kind) {
  if (kind === "star") {
    // sablé étoile doré
    drawStar(g, cx, cy, r, "#c98a2e");
    drawStar(g, cx, cy - r * 0.06, r * 0.82, "#e8b64c");
    drawStar(g, cx, cy - r * 0.1, r * 0.5, "#f2cd73");
    // sucre glace
    g.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3 + cx;
      g.beginPath();
      g.arc(cx + Math.cos(a) * r * 0.45, cy + Math.sin(a) * r * 0.45, Math.max(1, r * 0.07), 0, Math.PI * 2);
      g.fill();
    }
  } else {
    // sablé rond aux pépites de chocolat
    g.fillStyle = "#c98a2e";
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#e8b64c";
    g.beginPath(); g.arc(cx - r * 0.12, cy - r * 0.14, r * 0.82, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#f2cd73";
    g.beginPath(); g.arc(cx - r * 0.2, cy - r * 0.22, r * 0.5, 0, Math.PI * 2); g.fill();
    // pépites de chocolat
    g.fillStyle = "#4a2a10";
    const chips = [[-0.35, -0.2], [0.3, -0.3], [0.1, 0.25], [-0.25, 0.35], [0.4, 0.15], [-0.05, -0.45]];
    for (const [dx, dy] of chips) {
      g.beginPath(); g.arc(cx + dx * r, cy + dy * r, Math.max(1.2, r * 0.12), 0, Math.PI * 2); g.fill();
    }
  }
}

function drawCuisine(t) {
  const g = ctx;
  if (game.state === "cuisineintro") { drawMiniGameIntro("Cuisine de Noël", "Touche quand un sablé passe sous le presse !"); return; }
  const viewH = MG_BOTTOM;
  // --- fond : cuisine chaleureuse, mur crème + carrelage bas ---
  const wallGrad = g.createLinearGradient(0, 0, 0, viewH);
  wallGrad.addColorStop(0, "#f3e8d2");
  wallGrad.addColorStop(1, "#e6d3b0");
  g.fillStyle = wallGrad; g.fillRect(0, 0, WIDTH, viewH);
  // carrelage mural subtil
  g.strokeStyle = "rgba(200,175,130,0.35)"; g.lineWidth = 1;
  for (let y = 90; y < viewH * 0.62; y += 46) { g.beginPath(); g.moveTo(0, y); g.lineTo(WIDTH, y); g.stroke(); }
  for (let x = 0; x < WIDTH; x += 46) { g.beginPath(); g.moveTo(x, 90); g.lineTo(x, viewH * 0.62); g.stroke(); }
  // plan de travail en bois en bas
    g.fillStyle = "#8a5a2e"; g.fillRect(0, viewH * 0.62, WIDTH, viewH * 0.38);
  g.fillStyle = "#9c6b38"; g.fillRect(0, viewH * 0.62, WIDTH, 10);
  g.strokeStyle = "rgba(90,50,20,0.4)";
  for (let x = 0; x < WIDTH; x += 80) { g.beginPath(); g.moveTo(x, viewH * 0.62); g.lineTo(x, viewH); g.stroke(); }

  // titre
  g.fillStyle = "#5a3a1e"; g.font = "bold 36px Georgia, serif"; g.textAlign = "center";
  g.fillText("🍪 Les sablés de Noël partent au four !", WIDTH / 2, 52);

  // zone des 2 tapis roulants
  const beltX = 30, beltW = WIDTH - 230;
  const beltY1 = viewH * 0.30, beltY2 = viewH * 0.50, beltH = 64;

  for (const [beltY, pos, kind] of [[beltY1, cuisine.line1.pos, "star"], [beltY2, cuisine.line2.pos, "round"]]) {
    // tapis roulant métallique
    g.fillStyle = "#6a6a72"; rr(g, beltX, beltY, beltW, beltH, 8); g.fill();
    g.fillStyle = "#4a4a52"; rr(g, beltX, beltY + beltH - 14, beltW, 14, 6); g.fill();
    g.strokeStyle = "#3a3a42"; g.lineWidth = 2; rr(g, beltX, beltY, beltW, beltH, 8); g.stroke(); g.lineWidth = 1;
    // rouleaux animés
    g.strokeStyle = "#8a8a92"; g.lineWidth = 3;
    for (let x = beltX + 16 - (t / 22) % 32; x < beltX + beltW; x += 32) {
      g.beginPath(); g.moveTo(x, beltY + 5); g.lineTo(x, beltY + beltH - 16); g.stroke();
    }
    g.lineWidth = 1;
    // zone de presse (45-55%)
    const zx = beltX + beltW * 0.45, zw = beltW * 0.10;
    g.fillStyle = cuisine.flash > 0 ? "rgba(140,240,140,0.75)" : "rgba(120,200,120,0.30)";
    g.fillRect(zx, beltY - 10, zw, beltH + 20);
    g.strokeStyle = "#4a9a4a"; g.lineWidth = 3; g.strokeRect(zx, beltY - 10, zw, beltH + 20); g.lineWidth = 1;
    // presse à sablés au centre (piston métallique)
    const cutX = beltX + beltW * 0.5;
    const pressDown = cuisine.flash > 0 ? 10 : 0;
    g.fillStyle = "#9aa0aa";
    rr(g, cutX - 8, beltY - 46 + pressDown, 16, 34, 4); g.fill();
    g.fillStyle = "#c0c8d8";
    if (kind === "star") drawStar(g, cutX, beltY - 8 + pressDown, 15, "#c0c8d8");
    else { g.beginPath(); g.arc(cutX, beltY - 8 + pressDown, 13, 0, Math.PI * 2); g.fill(); }
    // label de la ligne
    g.fillStyle = "#5a3a1e"; g.font = "bold 19px sans-serif"; g.textAlign = "left";
    g.fillText(kind === "star" ? "⭐ Sablés étoile" : "🍪 Sablés pépites", beltX + 6, beltY - 14);
    // le sablé qui avance sur le tapis
    const dx = beltX + pos * beltW;
    if (pos >= 0 && pos <= 1) {
      // ombre portée
      g.fillStyle = "rgba(0,0,0,0.18)";
      g.beginPath(); g.ellipse(dx + 3, beltY + beltH - 12, 26, 7, 0, 0, Math.PI * 2); g.fill();
      drawSable(g, dx, beltY + beltH / 2 - 4, 24, kind);
    }
  }

  // --- FOUR en émail crème, tout joli (à droite) ---
  const fw = 150, fx = WIDTH - fw - 24;
  const fy = viewH * 0.24, fh = viewH * 0.52;
  // ombre au sol
  g.fillStyle = "rgba(0,0,0,0.15)";
  g.beginPath(); g.ellipse(fx + fw / 2, fy + fh + 12, fw * 0.55, 12, 0, 0, Math.PI * 2); g.fill();
  // pieds dorés
  g.fillStyle = "#b8860b";
  g.fillRect(fx + 14, fy + fh - 4, 12, 18); g.fillRect(fx + fw - 26, fy + fh - 4, 12, 18);
  // corps émail crème
  const ovenGrad = g.createLinearGradient(fx, fy, fx + fw, fy);
  ovenGrad.addColorStop(0, "#f7ead0"); ovenGrad.addColorStop(0.5, "#fff6e0"); ovenGrad.addColorStop(1, "#ead9b8");
  g.fillStyle = ovenGrad; rr(g, fx, fy, fw, fh, 14); g.fill();
  g.strokeStyle = "#c8a86a"; g.lineWidth = 3; rr(g, fx, fy, fw, fh, 14); g.stroke(); g.lineWidth = 1;
  // bandeau de commande avec 3 boutons dorés
  g.fillStyle = "#e8d5ae"; rr(g, fx + 8, fy + 8, fw - 16, 34, 8); g.fill();
  for (let i = 0; i < 3; i++) {
    const kx = fx + 34 + i * 41;
    g.fillStyle = "#caa04a"; g.beginPath(); g.arc(kx, fy + 25, 9, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#8a6a20"; g.beginPath(); g.arc(kx, fy + 25, 4, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#5a3a1e"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(kx, fy + 25); g.lineTo(kx + Math.cos(t / 400 + i) * 6, fy + 25 + Math.sin(t / 400 + i) * 6); g.stroke(); g.lineWidth = 1;
  }
  // porte vitrée avec le feu à l'intérieur
  const doorY = fy + 52, doorH = fh - 74;
  g.fillStyle = "#3a2410"; rr(g, fx + 12, doorY, fw - 24, doorH, 10); g.fill();
  // lueur du feu
  const glow = 0.6 + 0.3 * Math.sin(t / 240);
  const fireGrad = g.createRadialGradient(fx + fw / 2, doorY + doorH * 0.7, 4, fx + fw / 2, doorY + doorH * 0.7, doorH * 0.7);
  fireGrad.addColorStop(0, `rgba(255,${170 + Math.floor(60 * glow)},60,0.95)`);
  fireGrad.addColorStop(1, "rgba(120,40,10,0.9)");
  g.fillStyle = fireGrad; rr(g, fx + 16, doorY + 4, fw - 32, doorH - 8, 8); g.fill();
  // flammes
  for (let i = 0; i < 5; i++) {
    const flX = fx + 30 + i * 22 + Math.sin(t / 70 + i * 1.5) * 4;
    const flH = 14 + 10 * Math.sin(t / 50 + i * 2.3);
    g.fillStyle = i % 2 ? "#ff8c1a" : "#ffd24a";
    g.beginPath();
    g.moveTo(flX - 7, doorY + doorH - 12);
    g.lineTo(flX + 7, doorY + doorH - 12);
    g.lineTo(flX, doorY + doorH - 12 - flH);
    g.fill();
  }
  // sablés en train de cuire dans le four
  for (let i = 0; i < 3; i++) {
    drawSable(g, fx + 40 + i * 35, doorY + doorH - 26, 11, i % 2 ? "round" : "star");
  }
  // reflet sur la vitre
  g.fillStyle = "rgba(200,225,255,0.14)";
  g.beginPath();
  g.moveTo(fx + 20, doorY + 6); g.lineTo(fx + 52, doorY + 6);
  g.lineTo(fx + 26, doorY + doorH - 6); g.lineTo(fx + 16, doorY + doorH - 6);
  g.closePath(); g.fill();
  // poignée dorée
  g.fillStyle = "#caa04a"; rr(g, fx + 24, doorY + 8, fw - 48, 9, 4); g.fill();
  g.fillStyle = "#8a6a20"; rr(g, fx + 24, doorY + 17, fw - 48, 4, 2); g.fill();
  // petite plaque "FOUR"
  g.fillStyle = "#5a3a1e"; g.font = "bold 15px sans-serif"; g.textAlign = "center";
  g.fillText("FOUR", fx + fw / 2, fy + fh - 12);

  // --- animation PARFAIT : étoiles dorées qui explosent ---
  if (cuisine.perfectT > 0) {
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6 + t;
      const r = (1.5 - cuisine.perfectT) * 200;
      drawStar(g, WIDTH / 2 + Math.cos(a) * r, viewH * 0.4 + Math.sin(a) * r * 0.6, 10 + 6 * Math.sin(t * 10 + i), "#ffd700");
    }
    g.fillStyle = "rgba(255,215,0,0.15)";
    g.beginPath(); g.arc(WIDTH / 2, viewH * 0.4, (1.5 - cuisine.perfectT) * 300, 0, Math.PI * 2); g.fill();
  }
  // sablés découpés qui volent
  for (const s of cuisine.stars) {
    s.t += 1 / 60; s.y += s.vy * (1 / 60); s.vy += 300 * (1 / 60);
    drawSable(g, WIDTH / 2 + (s.t * 80) % 200 - 100, viewH * 0.4 + s.y, 13, "star");
  }
  cuisine.stars = cuisine.stars.filter(s => s.t < 1.5);

  // --- résultat du dernier coup ---
  if (cuisine.resultT > 0) {
    g.font = "bold 50px Georgia, serif"; g.textAlign = "center";
    if (cuisine.lastResult.includes("RATÉ")) g.fillStyle = "#d02020";
    else if (cuisine.lastResult.includes("PARFAIT")) g.fillStyle = "#c8a000";
    else g.fillStyle = "#2a8a2a";
    g.fillText(cuisine.lastResult, WIDTH / 2, 122);
  }

  // --- compteurs en bas, GROS ---
  const by = viewH - 96;
  g.fillStyle = "rgba(90,58,30,0.92)"; rr(g, 10, by - 34, WIDTH - 20, 118, 14); g.fill();
  g.fillStyle = "#f0e8d8"; g.font = "bold 30px sans-serif"; g.textAlign = "center";
  g.fillText("Fournée " + Math.min(cuisine.step, CUISINE_STEPS) + " / " + CUISINE_STEPS + "    ⭐ " + cuisine.score + "    ❌ " + cuisine.misses, WIDTH / 2, by + 4);
  g.fillStyle = "#ffd700"; g.font = "bold 24px sans-serif";
  g.fillText("👆 TOUCHE quand un sablé passe sous la presse !", WIDTH / 2, by + 44);

  drawExitButton();
}
function drawCuisineWin(t) {
  drawCuisine(t);
  ctx.fillStyle = "rgba(0,0,0,0.7)"; ctx.fillRect(0, 0, WIDTH, MG_BOTTOM);
  ctx.fillStyle = "#ffd700"; ctx.font = "bold 56px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText("🎉 FOURNÉE TERMINÉE ! 🎉", WIDTH / 2, MG_BOTTOM / 2 - 40);
  ctx.fillStyle = "#fff"; ctx.font = "bold 36px sans-serif";
  ctx.fillText("⭐ " + cuisine.score + " points   ❌ " + cuisine.misses + " ratés", WIDTH / 2, MG_BOTTOM / 2 + 20);
  ctx.fillStyle = "#8de08d"; ctx.font = "bold 28px sans-serif";
  ctx.fillText("Touchez l'écran pour continuer", WIDTH / 2, MG_BOTTOM / 2 + 80);
}

let updateCheckedAt = 0;
function checkUpdate(force) {
  if (!force && Date.now() - updateCheckedAt < 30000) return;
  updateCheckedAt = Date.now();
  try {
    const cb = Date.now();
    // raw.githubusercontent d'abord (pas de CDN intermediaire perime),
    // repli sur version.json local si ce domaine est inaccessible.
    fetch("https://raw.githubusercontent.com/econbarthelemy/Game-test/main/docs/version.json?cb=" + cb, { cache: "no-store" })
      .catch(() => fetch("version.json?cb=" + cb, { cache: "no-store" }))
      .then((r) => (r && r.ok ? r.json() : null))
      .then((data) => {
        const latest = parseInt(String(data && data.v || "").replace(/^v/, ""), 10);
        const current = parseInt(VERSION.replace(/^v/, ""), 10);
        if (!Number.isFinite(latest) || latest <= current) {
          if (latest === current) { try { sessionStorage.removeItem("maj-n"); } catch (e) {} }
          return;
        }
        // garde-fous anti-boucle a duree limitee : 1 essai par minute,
        // au plus 5 essais par 10 minutes (puis le SW repare le cache).
        let tries = 0, lastT = 0;
        try {
          tries = +sessionStorage.getItem("maj-n") || 0;
          lastT = +sessionStorage.getItem("maj-t") || 0;
        } catch (e) {}
        if (tries && Date.now() - lastT < 60000) return;
        if (tries >= 5 && Date.now() - lastT < 600000) return;
        try {
          sessionStorage.setItem("maj-n", String(tries + 1));
          sessionStorage.setItem("maj-t", String(Date.now()));
        } catch (e) {}
        game.banner = "Nouvelle version " + data.v + " : mise \u00e0 jour\u2026";
        if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
          navigator.serviceWorker.getRegistration().then((reg) => reg && reg.update()).catch(() => {});
        }
        setTimeout(() => location.reload(), 1500);
      })
      .catch(() => {});
  } catch (e) { /* pas grave : la version actuelle continue de fonctionner */ }
}
checkUpdate();
if (typeof document.addEventListener === "function") {
  document.addEventListener("visibilitychange", () => checkUpdate());
}
// Le SW previent quand une copie fraiche du HTML a remplace une copie perimee
// en cache : on revifie immediatement et on recharge si une version plus
// recente existe (reparation automatique apres un demarrage sur copie perimee).
if (navigator.serviceWorker && navigator.serviceWorker.addEventListener) {
  navigator.serviceWorker.addEventListener("message", (e) => {
    if (e.data && e.data.type === "fresh-html") checkUpdate(true);
  });
}

loop();
