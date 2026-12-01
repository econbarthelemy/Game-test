"use strict";

const TILE = 32;
const MAP_W = 30, MAP_H = 20;
const HUD_H = 64;
const WIDTH = MAP_W * TILE, HEIGHT = MAP_H * TILE + HUD_H;

const COLORS = {
  FLOOR: "#34343c", WALL: "#6e5a46", CARPET: "#5a282d", GRASS: "#2c5430",
  PATH: "#786e5f", DARK: "#181820", HUD: "#101016",
  WHITE: "#f0f0f0", YELLOW: "#fad250", GREEN: "#78dc78", RED: "#e65a5a",
  BLUE: "#6ea0fa", PURPLE: "#be78e6", ORANGE: "#f0a046",
};

const ZONES = [
  { r: [0, 0, 30, 2], color: COLORS.GRASS, name: "Jardin" },
  { r: [0, 2, 8, 18], color: COLORS.GRASS, name: "Jardin" },
  { r: [8, 2, 14, 4], color: COLORS.PATH, name: "Allée" },
  { r: [0, 18, 30, 2], color: COLORS.GRASS, name: "Jardin" },
  { r: [22, 2, 8, 18], color: COLORS.GRASS, name: "Jardin" },
  { r: [8, 2, 14, 18], color: COLORS.FLOOR, name: "Manoir" },
  { r: [8, 6, 6, 6], color: COLORS.CARPET, name: "Grand salon" },
  { r: [8, 12, 6, 8], color: COLORS.FLOOR, name: "Cuisine" },
  { r: [14, 6, 8, 5], color: COLORS.FLOOR, name: "Bibliothèque" },
  { r: [14, 11, 8, 9], color: COLORS.FLOOR, name: "Couloir / chambres" },
  { r: [19, 14, 3, 3], color: COLORS.CARPET, name: "Chambre d'Iris" },
];

const WALLS = [
  [8, 5, 14, 1],
  [13, 6, 1, 6],
  [13, 12, 1, 8],
  [14, 11, 8, 1],
  [18, 6, 1, 5],
  [18, 12, 1, 8],
  [14, 14, 3, 1],
  [17, 16, 1, 2],
  [22, 6, 1, 5],
  [22, 12, 1, 8],
];

const DOORS = [[11, 5], [20, 5], [10, 11], [14, 14], [16, 14], [18, 11], [21, 11], [17, 16], [21, 16]];

const SUSPECTS = {
  iris: {
    name: "Madame Iris", color: COLORS.PURPLE, pos: [20, 15],
    testimony: "Madame Iris : « J'ai passé toute la soirée dans ma chambre, à lire près de la bougie. Je n'ai rien entendu. »",
  },
  marcel: {
    name: "Marcel le cuisinier", color: COLORS.ORANGE, pos: [10, 15],
    testimony: "Marcel : « J'étais en cuisine. Vers minuit, j'ai vu une silhouette violette traverser le couloir... et une odeur de cire chaude. »",
  },
  gardien: {
    name: "Le gardien", color: COLORS.BLUE, pos: [11, 3],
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

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

let solids = [];
function buildSolids() {
  solids = [];
  const inDoors = (x, y) => DOORS.some(([dx, dy]) => dx === x && dy === y);
  for (const [x, y, w, h] of WALLS) {
    for (let tx = x; tx < x + w; tx++) {
      for (let ty = y; ty < y + h; ty++) {
        if (!inDoors(tx, ty)) solids.push([tx * TILE, ty * TILE, TILE, TILE]);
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
}

function playerRect() {
  return { x: game.player.x, y: game.player.y, w: game.player.w, h: game.player.h };
}

function intersects(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function movePlayer(dx, dy) {
  const p = game.player;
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
  for (const z of ZONES) {
    const [x, y, w, h] = z.r;
    if (cx >= x && cx < x + w && cy >= y && cy < y + h) return z.name;
  }
  return "Manoir";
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

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function drawWorld() {
  for (const z of ZONES) {
    ctx.fillStyle = z.color;
    ctx.fillRect(z.r[0] * TILE, z.r[1] * TILE, z.r[2] * TILE, z.r[3] * TILE);
  }
  ctx.fillStyle = COLORS.WALL;
  for (const [x, y, w, h] of solids) ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = COLORS.DARK;
  ctx.lineWidth = 3;
  ctx.strokeRect(8 * TILE, 2 * TILE, 14 * TILE, 18 * TILE);

  const pulse = Math.floor(Date.now() / 400) % 2 === 0 ? 4 : 2;
  for (const key of game.cluesLeft) {
    const [x, y] = CLUES[key].pos;
    const cx = x * TILE + 16, cy = y * TILE + 16;
    ctx.fillStyle = COLORS.YELLOW;
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.WHITE;
    ctx.lineWidth = pulse;
    ctx.stroke();
  }

  ctx.font = "14px ui-monospace, Menlo, monospace";
  ctx.textAlign = "center";
  for (const data of Object.values(SUSPECTS)) {
    const x = data.pos[0] * TILE + 4, y = data.pos[1] * TILE + 4;
    ctx.fillStyle = data.color;
    roundRect(x, y, 24, 24, 6);
    ctx.fillStyle = COLORS.DARK;
    ctx.fillText(data.name.split(" ")[0], x + 12, y + 38);
  }

  const p = playerRect();
  ctx.fillStyle = COLORS.GREEN;
  roundRect(p.x, p.y, p.w, p.h, 6);
  ctx.fillStyle = COLORS.DARK;
  ctx.beginPath();
  ctx.arc(p.x + 6, p.y + 6, 2, 0, Math.PI * 2);
  ctx.arc(p.x + 14, p.y + 6, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = "left";
}

function drawHud() {
  ctx.fillStyle = COLORS.HUD;
  ctx.fillRect(0, MAP_H * TILE, WIDTH, HUD_H);
  ctx.font = "14px ui-monospace, Menlo, monospace";
  ctx.fillStyle = COLORS.BLUE;
  ctx.fillText(`Lieu : ${zoneAt()}`, 10, MAP_H * TILE + 22);
  ctx.fillStyle = COLORS.YELLOW;
  const goal = `Indices : ${game.journal.length}/${Object.keys(CLUES).length}   Témoignages : ${game.heard.size}/${Object.keys(SUSPECTS).length}`;
  ctx.textAlign = "right";
  ctx.fillText(goal, WIDTH - 10, MAP_H * TILE + 22);
  ctx.textAlign = "left";
  ctx.fillStyle = COLORS.WHITE;
  ctx.fillText("E fouiller/parler   J journal   A accuser", 10, MAP_H * TILE + 50);
  if (game.banner && (game.state === "play" || game.state === "accuse")) {
    ctx.fillStyle = COLORS.GREEN;
    ctx.textAlign = "center";
    ctx.fillText(game.banner, WIDTH / 2, MAP_H * TILE + 36);
    ctx.textAlign = "left";
  }
}

function drawPanel(title, lines, color) {
  ctx.fillStyle = "rgba(10,10,16,0.88)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT - HUD_H);
  ctx.textAlign = "left";
  ctx.font = "bold 26px ui-monospace, Menlo, monospace";
  ctx.fillStyle = color;
  ctx.fillText(title, 40, 60);
  ctx.font = "16px ui-monospace, Menlo, monospace";
  ctx.fillStyle = COLORS.WHITE;
  let y = 96;
  for (const line of lines) {
    ctx.fillText(line, 40, y);
    y += 24;
  }
}

function draw() {
  drawWorld();
  drawHud();

  if (game.state === "dialog") {
    drawPanel("Témoignage / Découverte", ["", ...wrap(game.dialog, 70), "", "(E pour continuer)"], COLORS.YELLOW);
  } else if (game.state === "journal") {
    const lines = [""];
    if (game.journal.length === 0) lines.push("Aucun indice pour l'instant.");
    lines.push(...game.journal, "", "(J pour fermer)");
    drawPanel("Journal d'enquête", lines, COLORS.WHITE);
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
