"use strict";

const TILE = 32;
const MAP_W = 30, MAP_H = 20;
const HUD_H = 64;
const WIDTH = MAP_W * TILE, HEIGHT = MAP_H * TILE + HUD_H;

const COLORS = {
  WHITE: "#f0f0f0", YELLOW: "#fad250", GREEN: "#78dc78", RED: "#e65a5a",
  BLUE: "#6ea0fa", PURPLE: "#be78e6", ORANGE: "#f0a046", GOLD: "#e8d5a0",
};

const ZONES = [
  { r: [0, 0, 30, 2], name: "Jardin" },
  { r: [0, 2, 8, 18], name: "Jardin" },
  { r: [8, 2, 14, 4], name: "Allée" },
  { r: [0, 18, 30, 2], name: "Jardin" },
  { r: [22, 2, 8, 18], name: "Jardin" },
  { r: [8, 2, 14, 18], name: "Manoir" },
  { r: [8, 6, 6, 6], name: "Grand salon" },
  { r: [8, 12, 6, 8], name: "Cuisine" },
  { r: [14, 6, 8, 5], name: "Bibliothèque" },
  { r: [14, 11, 8, 9], name: "Couloir / chambres" },
  { r: [19, 14, 3, 3], name: "Chambre d'Iris" },
];

const WALLS = [
  [8, 5, 14, 1], [13, 6, 1, 6], [13, 12, 1, 8], [14, 11, 8, 1],
  [18, 6, 1, 5], [18, 12, 1, 8], [14, 14, 3, 1], [17, 16, 1, 2],
  [22, 6, 1, 5], [22, 12, 1, 8],
];

const DOORS = [[11, 5], [20, 5], [10, 11], [14, 14], [16, 14], [18, 11], [21, 11], [17, 16], [21, 16]];

const SUSPECTS = {
  iris: {
    name: "Madame Iris", pos: [20, 15],
    look: { body: "#7a3a8a", hair: "#241a20", skin: "#e8b98a" },
    testimony: "Madame Iris : « J'ai passé toute la soirée dans ma chambre, à lire près de la bougie. Je n'ai rien entendu. »",
  },
  marcel: {
    name: "Marcel le cuisinier", pos: [10, 15],
    look: { body: "#d8d2c8", hair: "#5a3a1e", skin: "#dfa878", hat: "#f0ede6" },
    testimony: "Marcel : « J'étais en cuisine. Vers minuit, j'ai vu une silhouette violette traverser le couloir... et une odeur de cire chaude. »",
  },
  gardien: {
    name: "Le gardien", pos: [11, 3],
    look: { body: "#2e4a72", hair: "#3a2a1a", skin: "#d8a878", hat: "#22364e" },
    testimony: "Le gardien : « Il pleuvait hier. Seule Madame Iris est sortie au jardin ce matin-là, ses chaussures étaient propres pourtant... »",
  },
};

const CLUES = {
  carnet: {
    name: "Carnet intime", pos: [20, 16],
    text: "Un carnet : « Rendez-vous à minuit, signé I. » La page est arrachée d'urgence.",
  },
  tissu: {
    name: "Tissu violet", pos: [9, 17],
    text: "Un morceau de tissu violet accroché à la porte de la cuisine.",
  },
  bougie: {
    name: "Bougie tiède", pos: [16, 8],
    text: "Dans la bibliothèque, une bougie éteinte... encore tiède à 6h du matin.",
  },
  chaussures: {
    name: "Chaussures boueuses", pos: [3, 9],
    text: "Au jardin, des chaussures boueuses cachées sous un buisson. Taille fine, femme.",
  },
};

const CULPRIT = "iris";
const SOLUTION =
  "Le carnet (« signé I. »), le tissu violet, la bougie tiède contredisant son alibi et les chaussures boueuses cachées accablent Madame Iris.";

// ---------------------------------------------------------------- rendu

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function zoneNameAt(tx, ty) {
  for (const z of ZONES) {
    const [x, y, w, h] = z.r;
    if (tx >= x && tx < x + w && ty >= y && ty < y + h) return z.name;
  }
  return "Manoir";
}

function isWallTile(tx, ty) {
  if (tx === 0 || ty === 0 || tx === MAP_W - 1 || ty === MAP_H - 1) return true;
  for (const [x, y, w, h] of WALLS) {
    if (tx >= x && tx < x + w && ty >= y && ty < y + h) return true;
  }
  return false;
}

function isDoorTile(tx, ty) {
  return DOORS.some(([dx, dy]) => dx === tx && dy === ty);
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const gg = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return `rgb(${r},${gg},${b})`;
}

function grassTile(g, x, y, rng) {
  g.fillStyle = shade("#2f5a34", 0.92 + rng() * 0.16);
  g.fillRect(x, y, TILE, TILE);
  for (let i = 0; i < 7; i++) {
    const hx = x + rng() * (TILE - 2), hy = y + rng() * (TILE - 4);
    g.strokeStyle = rng() > 0.5 ? "rgba(120,190,120,0.35)" : "rgba(20,50,25,0.4)";
    g.beginPath();
    g.moveTo(hx, hy + 3);
    g.lineTo(hx + (rng() - 0.5) * 3, hy);
    g.stroke();
  }
}

function pathTile(g, x, y, rng) {
  g.fillStyle = shade("#7d7466", 0.95 + rng() * 0.1);
  g.fillRect(x, y, TILE, TILE);
  for (let i = 0; i < 9; i++) {
    g.fillStyle = rng() > 0.5 ? "rgba(150,140,125,0.5)" : "rgba(95,88,78,0.5)";
    g.beginPath();
    g.arc(x + 3 + rng() * (TILE - 6), y + 3 + rng() * (TILE - 6), 1 + rng() * 1.6, 0, Math.PI * 2);
    g.fill();
  }
}

function woodTile(g, x, y, rng, base) {
  g.fillStyle = shade(base, 0.9 + rng() * 0.2);
  g.fillRect(x, y, TILE, TILE);
  g.strokeStyle = "rgba(30,18,8,0.45)";
  g.lineWidth = 1;
  for (let i = 0; i <= TILE; i += 16) {
    g.beginPath();
    g.moveTo(x + i + 0.5, y);
    g.lineTo(x + i + 0.5, y + TILE);
    g.stroke();
  }
  g.strokeStyle = "rgba(30,18,8,0.25)";
  const seam = y + 8 + Math.floor(rng() * 16);
  g.beginPath();
  g.moveTo(x, seam + 0.5);
  g.lineTo(x + TILE, seam + 0.5);
  g.stroke();
  if (rng() > 0.75) {
    g.fillStyle = "rgba(40,22,8,0.4)";
    g.beginPath();
    g.arc(x + 6 + rng() * 20, y + 6 + rng() * 20, 1.6, 0, Math.PI * 2);
    g.fill();
  }
}

function checkerTile(g, x, y, tx, ty) {
  const light = "#8a8378", dark = "#6e685e";
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      g.fillStyle = (tx + ty + i + j) % 2 === 0 ? light : dark;
      g.fillRect(x + i * 16, y + j * 16, 16, 16);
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

function stoneTile(g, x, y, tx, ty, rng) {
  g.fillStyle = shade("#5f5e68", 0.94 + rng() * 0.12);
  g.fillRect(x, y, TILE, TILE);
  g.strokeStyle = "rgba(40,38,48,0.8)";
  g.lineWidth = 1;
  const off = (ty % 2) * 16;
  g.beginPath();
  g.moveTo(x + ((off + 16) % 32) + 0.5, y);
  g.lineTo(x + ((off + 16) % 32) + 0.5, y + 16);
  g.moveTo(x + 0.5, y + 16);
  g.lineTo(x + TILE + 0.5, y + 16);
  g.stroke();
  g.fillStyle = "rgba(255,255,255,0.05)";
  g.fillRect(x, y, TILE, 2);
}

function wallTile(g, x, y, tx, ty, rng) {
  g.fillStyle = shade("#54515c", 0.92 + rng() * 0.16);
  g.fillRect(x, y, TILE, TILE);
  g.strokeStyle = "rgba(30,28,38,0.85)";
  g.lineWidth = 1;
  const row = ty * 2;
  const off = (row % 2) * 16;
  g.beginPath();
  g.moveTo(x + 0.5, y + 16); g.lineTo(x + TILE + 0.5, y + 16);
  g.moveTo(x + ((off + 16) % 32) + 0.5, y); g.lineTo(x + ((off + 16) % 32) + 0.5, y + 16);
  g.stroke();
  g.fillStyle = "rgba(255,255,255,0.07)";
  g.fillRect(x, y, TILE, 2);
  g.fillStyle = "rgba(0,0,0,0.18)";
  g.fillRect(x, y + TILE - 2, TILE, 2);
}

function hedgeTile(g, x, y, rng) {
  g.fillStyle = shade("#24422a", 0.9 + rng() * 0.2);
  g.fillRect(x, y, TILE, TILE);
  for (let i = 0; i < 10; i++) {
    g.fillStyle = rng() > 0.5 ? "rgba(80,140,80,0.3)" : "rgba(10,30,15,0.4)";
    g.beginPath();
    g.arc(x + rng() * TILE, y + rng() * TILE, 2 + rng() * 3, 0, Math.PI * 2);
    g.fill();
  }
}

function doorTile(g, x, y) {
  g.fillStyle = "#5d4326";
  g.fillRect(x, y, TILE, TILE);
  g.strokeStyle = "rgba(25,14,4,0.6)";
  for (let i = 6; i < TILE; i += 8) {
    g.beginPath();
    g.moveTo(x + i, y); g.lineTo(x + i, y + TILE);
    g.stroke();
  }
  g.fillStyle = "#3a2a14";
  g.fillRect(x, y, 3, TILE);
  g.fillRect(x + TILE - 3, y, 3, TILE);
}

function drawSalonRug(g) {
  const [zx, zy, zw, zh] = ZONES[6].r;
  const x = zx * TILE + 12, y = zy * TILE + 12, w = zw * TILE - 24, h = zh * TILE - 24;
  g.fillStyle = "#6e2a30";
  g.fillRect(x, y, w, h);
  g.strokeStyle = "#caa04a";
  g.lineWidth = 2;
  g.strokeRect(x + 4, y + 4, w - 8, h - 8);
  g.strokeStyle = "rgba(202,160,74,0.3)";
  g.lineWidth = 1;
  for (let i = -h; i < w; i += 20) {
    g.beginPath();
    g.moveTo(x + Math.max(0, i), y + Math.max(0, -i));
    g.lineTo(x + Math.min(w, i + h), y + Math.min(h, w - i));
    g.stroke();
  }
  g.lineWidth = 2;
}

function drawChambreRug(g) {
  const cx = 20 * TILE + 16, cy = 15 * TILE + 48;
  g.fillStyle = "#4a2a5a";
  g.beginPath();
  g.arc(cx, cy, 26, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#caa04a";
  g.lineWidth = 2;
  g.stroke();
}

const WINDOWS = [
  [9, 5], [15, 5], [17, 5],
  [13, 7], [13, 9], [18, 7], [18, 9],
  [22, 7], [22, 9], [16, 11], [20, 11],
  [15, 14], [13, 14], [13, 17], [18, 15],
];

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
  if (!lit) {
    g.strokeStyle = "rgba(160,190,230,0.35)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x + 2, y + h - 2); g.lineTo(x + w - 8, y + 2);
    g.stroke();
  }
}

const LIT_WINDOWS = new Set(["9,5", "17,5", "22,7", "16,11"]);

function drawFireplace(g) {
  const x = 9.6 * TILE, y = 5.9 * TILE, w = 3 * TILE - 6, h = 34;
  g.fillStyle = "#6e6a76";
  g.fillRect(x, y, w, h);
  g.strokeStyle = "rgba(30,28,38,0.7)";
  g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  g.fillStyle = "#8a6d3b";
  g.fillRect(x - 3, y - 4, w + 6, 6);
  g.fillStyle = "#14100c";
  g.fillRect(x + 10, y + 8, w - 20, h - 12);
}

function drawTable(g, cx, cy, r) {
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.beginPath();
  g.ellipse(cx + 3, cy + 5, r, r * 0.7, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#7a5230";
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#8f6440";
  g.beginPath();
  g.arc(cx, cy - 2, r - 4, 0, Math.PI * 2);
  g.fill();
}

function drawChair(g, cx, cy) {
  g.fillStyle = "rgba(0,0,0,0.25)";
  g.fillRect(cx - 6, cy - 4, 14, 14);
  g.fillStyle = "#5d4326";
  g.fillRect(cx - 7, cy - 6, 14, 14);
  g.fillStyle = "#6e5230";
  g.fillRect(cx - 5, cy - 4, 10, 10);
}

function drawCouch(g) {
  const x = 8.2 * TILE, y = 7 * TILE, w = 26, h = 84;
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.fillRect(x + 4, y + 6, w, h);
  g.fillStyle = "#7a2a2e";
  g.fillRect(x, y, w, h);
  g.fillStyle = "#8f3a3e";
  g.fillRect(x + 4, y + 6, w - 8, 34);
  g.fillRect(x + 4, y + 44, w - 8, 34);
  g.fillStyle = "#5e1e22";
  g.fillRect(x, y, 6, h);
  g.fillRect(x, y, w, 6);
  g.fillRect(x, y + h - 6, w, 6);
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

function drawStove(g) {
  const x = 8.2 * TILE, y = 12.2 * TILE, w = 58, h = 86;
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.fillRect(x + 4, y + 6, w, h);
  g.fillStyle = "#45454e";
  g.fillRect(x, y, w, h);
  g.fillStyle = "#2e2e36";
  g.fillRect(x + 6, y + 8, w - 12, h - 16);
  for (let i = 0; i < 4; i++) {
    g.fillStyle = "#1a1a20";
    g.beginPath();
    g.arc(x + 16 + (i % 2) * 26, y + 20 + Math.floor(i / 2) * 26, 9, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "rgba(200,200,210,0.25)";
    g.beginPath();
    g.arc(x + 16 + (i % 2) * 26, y + 20 + Math.floor(i / 2) * 26, 9, 0, Math.PI * 2);
    g.stroke();
  }
  g.fillStyle = "#8a3030";
  g.fillRect(x + 8, y + h - 14, w - 16, 6);
}

function drawBed(g) {
  const x = 19.4 * TILE, y = 14.2 * TILE, w = 76, h = 56;
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.fillRect(x + 5, y + 7, w, h);
  g.fillStyle = "#5d4326";
  g.fillRect(x, y, w, h);
  g.fillStyle = "#d8d2c8";
  g.fillRect(x + 4, y + 4, w - 8, h - 8);
  g.fillStyle = "#7a3a8a";
  g.fillRect(x + 4, y + 22, w - 8, h - 26);
  g.fillStyle = "#8f4aa0";
  g.fillRect(x + 4, y + 22, w - 8, 6);
  g.fillStyle = "#efe9df";
  g.fillRect(x + 8, y + 7, 24, 12);
  g.fillStyle = "#5d4326";
  g.fillRect(x, y, w, 5);
}

function drawNightstand(g) {
  const x = 21.2 * TILE, y = 14.3 * TILE;
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.fillRect(x + 3, y + 5, 26, 26);
  g.fillStyle = "#6e5230";
  g.fillRect(x, y, 26, 26);
  g.fillStyle = "#5d4326";
  g.fillRect(x, y + 12, 26, 2);
  g.fillStyle = "#caa04a";
  g.fillRect(x + 11, y + 5, 4, 2);
  g.fillStyle = "#e8e2d2";
  g.fillRect(x + 10, y - 10, 7, 12);
}

function drawDesk(g) {
  const x = 15.7 * TILE, y = 8.3 * TILE, w = 64, h = 42;
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.fillRect(x + 4, y + 6, w, h);
  g.fillStyle = "#5d4326";
  g.fillRect(x, y, w, h);
  g.fillStyle = "#6e5230";
  g.fillRect(x + 3, y + 3, w - 6, h - 6);
  g.fillStyle = "#e8e2d2";
  g.fillRect(x + 12, y + 12, 40, 18);
  g.strokeStyle = "rgba(60,50,30,0.6)";
  g.beginPath();
  g.moveTo(x + 32, y + 12); g.lineTo(x + 32, y + 30);
  g.stroke();
}

function drawCounter(g) {
  const x = 8.2 * TILE, y = 13.6 * TILE, w = 26, h = 96;
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.fillRect(x + 4, y + 6, w, h);
  g.fillStyle = "#6b4a2f";
  g.fillRect(x, y, w, h);
  g.fillStyle = "#8a8378";
  g.fillRect(x, y, w, 8);
  g.fillStyle = "#55555e";
  g.beginPath();
  g.arc(x + 13, y + 30, 9, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#77777f";
  g.beginPath();
  g.arc(x + 13, y + 30, 6, 0, Math.PI * 2);
  g.fill();
}

function drawKitchenTable(g) {
  const x = 10.2 * TILE, y = 15.3 * TILE, w = 92, h = 50;
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.fillRect(x + 5, y + 7, w, h);
  g.fillStyle = "#7a5230";
  g.fillRect(x, y, w, h);
  g.fillStyle = "#8f6440";
  g.fillRect(x + 4, y + 4, w - 8, h - 8);
  g.fillStyle = "#c8a86a";
  g.fillRect(x + 12, y + 14, 26, 18);
  g.strokeStyle = "rgba(90,60,20,0.5)";
  g.strokeRect(x + 12, y + 14, 26, 18);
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

function drawSideTable(g) {
  const x = 14.3 * TILE, y = 15.4 * TILE, w = 30, h = 40;
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.fillRect(x + 4, y + 6, w, h);
  g.fillStyle = "#5d4326";
  g.fillRect(x, y, w, h);
  g.fillStyle = "#6e5230";
  g.fillRect(x + 3, y + 3, w - 6, h - 6);
  g.fillStyle = "#3a6a8a";
  g.beginPath();
  g.arc(x + 15, y - 2, 6, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#d8d2c8";
  g.fillRect(x + 12, y - 10, 6, 9);
}

function drawBush(g, tx, ty, seed) {
  const rng = mulberry32(seed);
  const cx = tx * TILE + 16, cy = ty * TILE + 16;
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.beginPath();
  g.ellipse(cx + 3, cy + 8, 16, 8, 0, 0, Math.PI * 2);
  g.fill();
  for (const [dx, dy, r] of [[-8, 0, 10], [6, -3, 11], [-1, 4, 9]]) {
    g.fillStyle = shade("#2e5a34", 0.85 + rng() * 0.3);
    g.beginPath();
    g.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = "rgba(120,190,120,0.25)";
  g.beginPath();
  g.arc(cx - 4, cy - 6, 4, 0, Math.PI * 2);
  g.fill();
}

function drawFountain(g) {
  const cx = 5 * TILE + 16, cy = 13 * TILE + 16;
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.beginPath();
  g.ellipse(cx + 3, cy + 5, 20, 15, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#8a8a92";
  g.beginPath();
  g.arc(cx, cy, 19, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#3a6a8a";
  g.beginPath();
  g.arc(cx, cy, 14, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#5a8aaa";
  g.beginPath();
  g.arc(cx, cy, 8, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#8a8a92";
  g.beginPath();
  g.arc(cx, cy, 4, 0, Math.PI * 2);
  g.fill();
}

function drawLanternPost(g, tx, ty) {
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
}

const bgCanvas = document.createElement("canvas");
bgCanvas.width = WIDTH;
bgCanvas.height = HEIGHT - HUD_H;

function buildBackground() {
  const g = bgCanvas.getContext("2d");
  const rng = mulberry32(20240601);

  for (let ty = 0; ty < MAP_H; ty++) {
    for (let tx = 0; tx < MAP_W; tx++) {
      const x = tx * TILE, y = ty * TILE;
      if (isWallTile(tx, ty)) {
        if (ty === 0 || ty === MAP_H - 1 || tx === 0 || tx === MAP_W - 1) hedgeTile(g, x, y, rng);
        else wallTile(g, x, y, tx, ty, rng);
      } else if (isDoorTile(tx, ty)) {
        doorTile(g, x, y);
      } else {
        const name = zoneNameAt(tx, ty);
        if (name === "Jardin") grassTile(g, x, y, rng);
        else if (name === "Allée") pathTile(g, x, y, rng);
        else if (name === "Cuisine") checkerTile(g, x, y, tx, ty);
        else if (name === "Couloir / chambres") stoneTile(g, x, y, tx, ty, rng);
        else if (name === "Bibliothèque") woodTile(g, x, y, rng, "#4e3a24");
        else woodTile(g, x, y, rng, "#6b4a2f");
      }
    }
  }

  drawSalonRug(g);
  drawChambreRug(g);

  for (const [tx, ty] of WINDOWS) drawWindow(g, tx, ty, LIT_WINDOWS.has(`${tx},${ty}`));

  drawFireplace(g);
  drawTable(g, 10.5 * TILE, 8.6 * TILE, 22);
  drawChair(g, 9.7 * TILE, 8.6 * TILE);
  drawChair(g, 11.3 * TILE, 8.6 * TILE);
  drawCouch(g);
  drawStove(g);
  drawCounter(g);
  drawKitchenTable(g);
  drawShelf(g, 14.3 * TILE, 6.2 * TILE, 150, 26, 11);
  drawShelf(g, 18.4 * TILE, 6.2 * TILE, 100, 26, 22);
  drawShelf(g, 21.5 * TILE, 6.8 * TILE, 24, 86, 33);
  drawDesk(g);
  drawBed(g);
  drawNightstand(g);
  drawSideTable(g);
  drawPainting(g, 15, 11, 7);
  drawPainting(g, 19, 11, 13);
  drawPainting(g, 17, 5, 5);

  drawBush(g, 3, 6, 101);
  drawBush(g, 5, 11, 102);
  drawBush(g, 25, 8, 103);
  drawBush(g, 27, 13, 104);
  drawBush(g, 2, 15, 105);
  drawBush(g, 26, 3, 106);
  drawBush(g, 26, 17, 107);
  drawFountain(g);
  drawLanternPost(g, 10, 4);
  drawLanternPost(g, 19, 4);

  for (let i = 0; i < 26; i++) {
    const tx = Math.floor(rng() * MAP_W), ty = Math.floor(rng() * MAP_H);
    if (zoneNameAt(tx, ty) !== "Jardin" || isWallTile(tx, ty)) continue;
    g.fillStyle = rng() > 0.5 ? "rgba(216,216,160,0.8)" : "rgba(200,106,138,0.8)";
    g.beginPath();
    g.arc(tx * TILE + 4 + rng() * 24, ty * TILE + 4 + rng() * 24, 1.5, 0, Math.PI * 2);
    g.fill();
  }
}

buildBackground();

const LIGHTS = [
  { pos: [11 * TILE, 6.4 * TILE], r: 110, warm: 0.5, speed: 9, phase: 0 },
  { pos: [10.5 * TILE + 16, 8.6 * TILE + 16], r: 55, warm: 0.6, speed: 7, phase: 1.3 },
  { pos: [16.5 * TILE + 16, 8.8 * TILE + 16], r: 55, warm: 0.6, speed: 8, phase: 2.1 },
  { pos: [21.5 * TILE + 13, 14.3 * TILE - 6], r: 60, warm: 0.6, speed: 6, phase: 0.7 },
  { pos: [16.5 * TILE, 11.6 * TILE], r: 50, warm: 0.5, speed: 8, phase: 3.0 },
  { pos: [10.5 * TILE, 4.2 * TILE], r: 70, warm: 0.4, speed: 5, phase: 2.6 },
  { pos: [19.5 * TILE, 4.2 * TILE], r: 70, warm: 0.4, speed: 5, phase: 4.2 },
];

const lightCanvas = document.createElement("canvas");
lightCanvas.width = WIDTH;
lightCanvas.height = HEIGHT - HUD_H;

function drawLighting(t, px, py) {
  const g = lightCanvas.getContext("2d");
  g.globalCompositeOperation = "source-over";
  g.clearRect(0, 0, WIDTH, HEIGHT - HUD_H);
  g.fillStyle = "rgba(6,8,24,0.5)";
  g.fillRect(0, 0, WIDTH, HEIGHT - HUD_H);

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
  for (const L of LIGHTS) {
    const r = L.r * (1 + 0.07 * Math.sin(t / 100 + L.phase));
    hole(L.pos[0], L.pos[1], r, 0.95);
  }
  hole(px, py, 150, 0.95);
  hole(px, py, 260, 0.35);

  ctx.drawImage(lightCanvas, 0, 0);

  ctx.globalCompositeOperation = "lighter";
  for (const L of LIGHTS) {
    if (L.warm <= 0) continue;
    const r = L.r * (1 + 0.07 * Math.sin(t / 100 + L.phase));
    const grad = ctx.createRadialGradient(L.pos[0], L.pos[1], 0, L.pos[0], L.pos[1], r * 0.7);
    grad.addColorStop(0, `rgba(255,170,70,${0.16 * L.warm})`);
    grad.addColorStop(1, "rgba(255,170,70,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(L.pos[0], L.pos[1], r * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = "source-over";
}

function drawVignette() {
  const grad = ctx.createRadialGradient(WIDTH / 2, (HEIGHT - HUD_H) / 2, HEIGHT * 0.3, WIDTH / 2, (HEIGHT - HUD_H) / 2, HEIGHT * 0.75);
  grad.addColorStop(0, "rgba(5,5,15,0)");
  grad.addColorStop(1, "rgba(5,5,15,0.45)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WIDTH, HEIGHT - HUD_H);
}

function drawCharacter(g, cx, cy, look, facing) {
  g.fillStyle = "rgba(0,0,0,0.35)";
  g.beginPath();
  g.ellipse(cx, cy + 10, 11, 4.5, 0, 0, Math.PI * 2);
  g.fill();

  g.fillStyle = look.body;
  g.beginPath();
  g.roundRect(cx - 9, cy - 8, 18, 16, 5);
  g.fill();

  g.fillStyle = look.skin;
  g.beginPath();
  g.arc(cx, cy - 14, 7, 0, Math.PI * 2);
  g.fill();

  g.fillStyle = look.hair;
  g.beginPath();
  g.arc(cx, cy - 16, 7, Math.PI * 0.95, Math.PI * 2.05);
  g.fill();

  if (look.hat) {
    g.fillStyle = look.hat;
    g.beginPath();
    g.ellipse(cx, cy - 19, 10, 3.5, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.arc(cx, cy - 21, 6, Math.PI, 0);
    g.fill();
  }

  const eo = facing * 1.5;
  g.fillStyle = "#1a1a1a";
  g.beginPath();
  g.arc(cx - 2.5 + eo, cy - 14, 1.2, 0, Math.PI * 2);
  g.arc(cx + 2.5 + eo, cy - 14, 1.2, 0, Math.PI * 2);
  g.fill();
}

function drawPlayer(g, p, facing) {
  drawCharacter(g, p.x + 10, p.y + 10, { body: "#2e3a2e", hair: "#3a2a1a", skin: "#e8b98a", hat: "#4a3a26" }, facing);
  g.fillStyle = "#caa04a";
  g.fillRect(p.x + 2, p.y + 2, 4, 3);
  g.fillRect(p.x + 14, p.y + 2, 4, 3);
}

function drawClueObject(g, key, cx, cy) {
  if (key === "carnet") {
    g.fillStyle = "#3a3a52";
    g.fillRect(cx - 7, cy - 5, 14, 10);
    g.fillStyle = "#e8e2d2";
    g.fillRect(cx - 5, cy - 4, 11, 8);
    g.strokeStyle = "rgba(40,40,60,0.6)";
    g.beginPath();
    g.moveTo(cx, cy - 4); g.lineTo(cx, cy + 4);
    g.stroke();
  } else if (key === "tissu") {
    g.fillStyle = "#be78e6";
    g.beginPath();
    g.moveTo(cx - 8, cy + 4); g.lineTo(cx - 2, cy - 6); g.lineTo(cx + 2, cy + 2);
    g.lineTo(cx + 8, cy - 4); g.lineTo(cx + 6, cy + 5);
    g.closePath();
    g.fill();
  } else if (key === "bougie") {
    g.fillStyle = "#e8e2d2";
    g.fillRect(cx - 3, cy - 6, 6, 12);
    g.fillStyle = "#caa04a";
    g.fillRect(cx - 5, cy + 5, 10, 3);
    g.fillStyle = "#f0a046";
    g.fillRect(cx - 1, cy - 11, 2, 5);
  } else if (key === "chaussures") {
    g.fillStyle = "#5d4326";
    g.fillRect(cx - 8, cy - 4, 6, 8);
    g.fillRect(cx + 1, cy - 4, 6, 8);
    g.fillStyle = "#3a2a14";
    g.fillRect(cx - 8, cy + 2, 6, 2);
    g.fillRect(cx + 1, cy + 2, 6, 2);
  }
}

function drawClue(g, key, t) {
  const [tx, ty] = CLUES[key].pos;
  const cx = tx * TILE + 16, cy = ty * TILE + 16;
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

// ---------------------------------------------------------------- logique

let solids = [];
function buildSolids() {
  solids = [];
  for (const [x, y, w, h] of WALLS) {
    for (let tx = x; tx < x + w; tx++) {
      for (let ty = y; ty < y + h; ty++) {
        if (!isDoorTile(tx, ty)) solids.push([tx * TILE, ty * TILE, TILE, TILE]);
      }
    }
  }
  for (let tx = 0; tx < MAP_W; tx++) {
    solids.push([tx * TILE, 0, TILE, TILE]);
    solids.push([tx * TILE, (MAP_H - 1) * TILE, TILE, TILE]);
  }
  for (let ty = 0; ty < MAP_H; ty++) {
    solids.push([0, ty * TILE, TILE, TILE]);
    solids.push([(MAP_W - 1) * TILE, ty * TILE, TILE, TILE]);
  }
}
buildSolids();

const game = {
  player: { x: 11 * TILE + 6, y: 3 * TILE + 6, w: 20, h: 20, speed: 3 },
  cluesLeft: new Set(Object.keys(CLUES)),
  journal: [],
  heard: new Set(),
  state: "play",
  banner: "Fouillez le manoir (E), interrogez les suspects, puis accusez (A).",
  dialog: null,
  accuseIndex: 0,
  facing: 1,
};

function reset() {
  game.player.x = 11 * TILE + 6;
  game.player.y = 3 * TILE + 6;
  game.cluesLeft = new Set(Object.keys(CLUES));
  game.journal = [];
  game.heard = new Set();
  game.state = "play";
  game.banner = "Fouillez le manoir (E), interrogez les suspects, puis accusez (A).";
  game.dialog = null;
  game.accuseIndex = 0;
  game.facing = 1;
}

function playerRect() {
  return { x: game.player.x, y: game.player.y, w: game.player.w, h: game.player.h };
}

function intersects(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function movePlayer(dx, dy) {
  const p = game.player;
  if (dx !== 0) game.facing = dx;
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

function zoneAt() {
  const cx = Math.floor((game.player.x + 10) / TILE);
  const cy = Math.floor((game.player.y + 10) / TILE);
  return zoneNameAt(cx, cy);
}

const SENSE = 56;
function near(pos) {
  const c = { x: game.player.x + 10, y: game.player.y + 10 };
  return Math.abs(c.x - (pos[0] * TILE + 16)) < SENSE / 2 && Math.abs(c.y - (pos[1] * TILE + 16)) < SENSE / 2;
}

function interact() {
  for (const key of [...game.cluesLeft]) {
    const data = CLUES[key];
    if (near(data.pos)) {
      game.cluesLeft.delete(key);
      game.journal.push(`[INDICE] ${data.name} — ${data.text}`);
      game.dialog = data.text;
      game.state = "dialog";
      return;
    }
  }
  for (const [key, data] of Object.entries(SUSPECTS)) {
    if (near(data.pos)) {
      game.heard.add(key);
      game.dialog = data.testimony;
      game.state = "dialog";
      return;
    }
  }
  game.banner = "Rien à fouiller ici.";
}

function accuse() {
  const keys = Object.keys(SUSPECTS);
  game.state = "accuse";
  game.banner = "Qui accusez-vous ? (◀ ▶ + Fouiller)";
  if (keys[game.accuseIndex] === CULPRIT) {
    game.state = "win";
    game.banner = "L'affaire est résolue !";
  } else {
    game.state = "lose";
    game.banner = "Fausse accusation... le vrai coupable s'est enfui.";
  }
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

// ---------------------------------------------------------------- entrées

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
  if (game.state === "play") {
    if (code === "KeyE" || code === "Enter") interact();
    else if (code === "KeyJ") game.state = "journal";
    else if (code === "KeyA") {
      game.state = "accuse";
      game.banner = "Qui accusez-vous ? (◀ ▶ + Fouiller)";
    }
  } else if (game.state === "dialog") {
    if (code === "KeyE" || code === "Enter" || code === "Space") {
      game.state = "play";
      game.banner = "";
    }
  } else if (game.state === "journal") {
    if (code === "KeyJ") game.state = "play";
  } else if (game.state === "accuse") {
    const keys = Object.keys(SUSPECTS);
    if (code === "ArrowLeft") game.accuseIndex = (game.accuseIndex - 1 + keys.length) % keys.length;
    else if (code === "ArrowRight") game.accuseIndex = (game.accuseIndex + 1) % keys.length;
    else if (code === "KeyE" || code === "Enter") accuse();
    else if (code === "KeyA") {
      game.state = "play";
      game.banner = "";
    }
  } else if (game.state === "win" || game.state === "lose") {
    if (code === "KeyR") reset();
  }
}

window.addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
  if (!e.repeat) handleKey(e.code);
  pressed.add(e.code);
});
window.addEventListener("keyup", (e) => pressed.delete(e.code));
window.addEventListener("blur", () => pressed.clear());

document.querySelectorAll("[data-key]").forEach((btn) => {
  const key = btn.dataset.key;
  const down = (e) => {
    e.preventDefault();
    handleKey(key);
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(key)) touchHeld.add(key);
  };
  const up = (e) => {
    e.preventDefault();
    touchHeld.delete(key);
  };
  btn.addEventListener("pointerdown", down);
  btn.addEventListener("pointerup", up);
  btn.addEventListener("pointerleave", up);
  btn.addEventListener("pointercancel", up);
});

// ---------------------------------------------------------------- boucle

function drawSuspects() {
  for (const data of Object.values(SUSPECTS)) {
    const cx = data.pos[0] * TILE + 16, cy = data.pos[1] * TILE + 16;
    drawCharacter(ctx, cx, cy, data.look, 0);
    ctx.font = "12px ui-monospace, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    const label = data.name.split(" ")[0];
    ctx.fillText(label, cx + 1, cy + 24);
    ctx.fillStyle = "#f0e8d8";
    ctx.fillText(label, cx, cy + 23);
    ctx.textAlign = "left";
  }
}

function drawHud() {
  const y0 = MAP_H * TILE;
  const grad = ctx.createLinearGradient(0, y0, 0, y0 + HUD_H);
  grad.addColorStop(0, "#14121a");
  grad.addColorStop(1, "#0c0b12");
  ctx.fillStyle = grad;
  ctx.fillRect(0, y0, WIDTH, HUD_H);
  ctx.fillStyle = "#8a6d3b";
  ctx.fillRect(0, y0, WIDTH, 2);

  ctx.font = "14px ui-monospace, Menlo, monospace";
  ctx.textAlign = "left";
  ctx.fillStyle = "#d8c9a0";
  ctx.fillText(`Lieu : ${zoneAt()}`, 10, y0 + 24);
  ctx.fillStyle = COLORS.YELLOW;
  ctx.textAlign = "right";
  ctx.fillText(
    `Indices : ${game.journal.length}/${Object.keys(CLUES).length}   Témoignages : ${game.heard.size}/${Object.keys(SUSPECTS).length}`,
    WIDTH - 10, y0 + 24
  );
  ctx.textAlign = "left";
  ctx.fillStyle = "#9a94a8";
  ctx.fillText("E fouiller/parler   J journal   A accuser", 10, y0 + 50);
  if (game.banner && (game.state === "play" || game.state === "accuse")) {
    ctx.fillStyle = COLORS.GREEN;
    ctx.textAlign = "center";
    ctx.fillText(game.banner, WIDTH / 2, y0 + 38);
    ctx.textAlign = "left";
  }
}

function drawPanel(title, lines, color) {
  ctx.fillStyle = "rgba(8,7,12,0.88)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT - HUD_H);

  const bx = 30, by = 24, bw = WIDTH - 60, bh = HEIGHT - HUD_H - 48;
  ctx.fillStyle = "#171310";
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = "#8a6d3b";
  ctx.lineWidth = 3;
  ctx.strokeRect(bx + 1.5, by + 1.5, bw - 3, bh - 3);
  ctx.strokeStyle = "#6a5430";
  ctx.lineWidth = 1;
  ctx.strokeRect(bx + 7.5, by + 7.5, bw - 15, bh - 15);

  ctx.textAlign = "left";
  ctx.font = "bold 30px Georgia, 'Times New Roman', serif";
  ctx.fillStyle = color;
  ctx.fillText(title, 56, 78);
  ctx.font = "16px ui-monospace, Menlo, monospace";
  ctx.fillStyle = "#f0e8d8";
  let y = 116;
  for (const line of lines) {
    ctx.fillText(line, 56, y);
    y += 24;
  }
}

function draw() {
  const t = Date.now();
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.drawImage(bgCanvas, 0, 0);

  for (const key of game.cluesLeft) drawClue(ctx, key, t);

  drawSuspects();
  drawPlayer(ctx, game.player, game.facing);

  drawLighting(t, game.player.x + 10, game.player.y + 10);
  drawVignette();
  drawHud();

  if (game.state === "dialog") {
    drawPanel("Témoignage / Découverte", ["", ...wrap(game.dialog, 64), "", "(E pour continuer)"], COLORS.GOLD);
  } else if (game.state === "journal") {
    const lines = [""];
    if (game.journal.length === 0) lines.push("Aucun indice pour l'instant.");
    lines.push(...game.journal, "", "(J pour fermer)");
    drawPanel("Journal d'enquête", lines, COLORS.GOLD);
  } else if (game.state === "accuse") {
    const lines = ["", "Choisissez un suspect :"];
    Object.values(SUSPECTS).forEach((s, i) => {
      lines.push(`${i === game.accuseIndex ? ">" : " "} ${s.name}`);
    });
    lines.push("", "(Fouiller = accuser, A pour revenir)");
    drawPanel("Accusation", lines, COLORS.RED);
  } else if (game.state === "win" || game.state === "lose") {
    const title = game.state === "win" ? "BRAVO, l'affaire est résolue !" : "Raté...";
    const lines = [
      "",
      game.state === "win" ? SOLUTION : "Le coupable était Madame Iris.",
      "",
      `Indices trouvés : ${game.journal.length}/${Object.keys(CLUES).length}`,
      "",
      "(R pour rejouer)",
    ];
    drawPanel(title, lines, game.state === "win" ? COLORS.GREEN : COLORS.RED);
  }
}

function loop() {
  if (game.state === "play") {
    const [dx, dy] = moveAxes();
    movePlayer(dx, dy);
  }
  draw();
  requestAnimationFrame(loop);
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}

loop();
