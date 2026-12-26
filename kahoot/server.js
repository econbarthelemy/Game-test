"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { GameError, QuizHub, cleanCode } = require("./game");

const PUBLIC_DIR = path.join(__dirname, "public");
const MAX_BODY_SIZE = 16384;
const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

function sendJson(response, status, payload) {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  response.end(body);
}

async function readJson(request) {
  let size = 0;
  let body = "";
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_SIZE) throw new GameError("Requête trop volumineuse.", 413);
    body += chunk.toString("utf8");
  }
  if (!body.trim()) return {};
  try {
    const parsed = JSON.parse(body);
    if (!parsed || Array.isArray(parsed) || typeof parsed !== "object") {
      throw new Error("invalid");
    }
    return parsed;
  } catch {
    throw new GameError("JSON invalide.");
  }
}

function createGameServer(options = {}) {
  const hub = options.hub || new QuizHub(options);
  const roomClients = new Map();

  function writeState(client, code) {
    if (client.response.writableEnded || client.response.destroyed) return;
    try {
      const state = hub.stateFor(code, client.token);
      client.response.write(`event: state\ndata: ${JSON.stringify(state)}\n\n`);
    } catch {
      client.response.end();
    }
  }

  function broadcast(code) {
    const clients = roomClients.get(code);
    if (!clients) return;
    for (const client of clients) writeState(client, code);
  }

  function handleEvents(request, response, code, url) {
    const token = url.searchParams.get("token") || "";
    hub.connect(code, token);
    response.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
    response.write("retry: 3000\n\n");

    const client = { response, token };
    if (!roomClients.has(code)) roomClients.set(code, new Set());
    roomClients.get(code).add(client);
    broadcast(code);

    const heartbeat = setInterval(() => {
      if (!response.writableEnded && !response.destroyed) response.write(": heartbeat\n\n");
    }, 15000);
    let closed = false;
    response.on("close", () => {
      if (closed) return;
      closed = true;
      clearInterval(heartbeat);
      const clients = roomClients.get(code);
      if (clients) {
        clients.delete(client);
        if (clients.size === 0) roomClients.delete(code);
      }
      hub.disconnect(code, token);
      broadcast(code);
    });
  }

  async function handleApi(request, response, url) {
    const pathname = url.pathname;
    if (pathname === "/api/health" && request.method === "GET") {
      sendJson(response, 200, { ok: true, rooms: hub.rooms.size });
      return;
    }

    if (pathname === "/api/rooms" && request.method === "POST") {
      const body = await readJson(request);
      const identity = hub.createRoom(body.name || body.hostName || "Animateur");
      sendJson(response, 201, { ...identity, state: hub.stateFor(identity.code, identity.token) });
      return;
    }

    const match = pathname.match(/^\/api\/rooms\/([^/]+)(?:\/(events|join|resume|start|answer|next|restart))?$/);
    if (!match) {
      sendJson(response, 404, { error: "Route introuvable." });
      return;
    }
    const code = cleanCode(match[1]);
    const action = match[2];

    if (action === "events") {
      if (request.method !== "GET") {
        sendJson(response, 405, { error: "Méthode non autorisée." });
        return;
      }
      handleEvents(request, response, code, url);
      return;
    }
    if (request.method !== "POST") {
      sendJson(response, 405, { error: "Méthode non autorisée." });
      return;
    }

    const body = await readJson(request);
    if (action === "join") {
      const identity = hub.joinRoom(code, body.name, body.token);
      broadcast(code);
      sendJson(response, 200, { ...identity, state: hub.stateFor(code, identity.token) });
      return;
    }
    if (action === "resume") {
      const identity = hub.resume(code, body.token);
      sendJson(response, 200, { ...identity, state: hub.stateFor(code, identity.token) });
      return;
    }
    if (!action) {
      sendJson(response, 404, { error: "Route introuvable." });
      return;
    }

    const token = body.token;
    if (action === "start") hub.start(code, token);
    else if (action === "answer") hub.answer(code, token, body.answer);
    else if (action === "next") hub.next(code, token);
    else if (action === "restart") hub.restart(code, token);
    else {
      sendJson(response, 404, { error: "Route introuvable." });
      return;
    }
    broadcast(code);
    sendJson(response, 200, { ok: true, state: hub.stateFor(code, token) });
  }

  async function serveStatic(request, response, url) {
    if (url.pathname === "/" || url.pathname === "/kahoot") {
      response.writeHead(302, { Location: "/kahoot/" });
      response.end();
      return;
    }
    if (!url.pathname.startsWith("/kahoot/")) {
      sendJson(response, 404, { error: "Page introuvable." });
      return;
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      sendJson(response, 405, { error: "Méthode non autorisée." });
      return;
    }

    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      throw new GameError("Chemin invalide.");
    }
    let relative = pathname.slice("/kahoot/".length) || "index.html";
    if (relative.endsWith("/")) relative += "index.html";
    const file = path.resolve(PUBLIC_DIR, relative);
    if (file !== PUBLIC_DIR && !file.startsWith(PUBLIC_DIR + path.sep)) {
      throw new GameError("Accès refusé.", 403);
    }

    let stat;
    try {
      stat = await fs.promises.stat(file);
    } catch {
      sendJson(response, 404, { error: "Ressource introuvable." });
      return;
    }
    if (!stat.isFile()) {
      sendJson(response, 404, { error: "Ressource introuvable." });
      return;
    }
    const data = await fs.promises.readFile(file);
    response.writeHead(200, {
      "Content-Type": CONTENT_TYPES[path.extname(file)] || "application/octet-stream",
      "Content-Length": data.length,
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
    });
    response.end(request.method === "HEAD" ? undefined : data);
  }

  const server = http.createServer((request, response) => {
    (async () => {
      const url = new URL(request.url, "http://localhost");
      if (url.pathname.startsWith("/api/")) await handleApi(request, response, url);
      else await serveStatic(request, response, url);
    })().catch((error) => {
      if (response.headersSent) {
        response.end();
        return;
      }
      const status = error instanceof GameError ? error.status : 500;
      if (status === 500) console.error(error);
      sendJson(response, status, { error: status === 500 ? "Erreur interne du serveur." : error.message });
    });
  });

  const timer = setInterval(() => {
    for (const code of hub.tick()) broadcast(code);
  }, options.tickInterval || 250);

  async function close() {
    clearInterval(timer);
    for (const clients of roomClients.values()) {
      for (const client of clients) client.response.end();
    }
    roomClients.clear();
    if (!server.listening) return;
    await new Promise((resolve) => {
      server.close(resolve);
      if (typeof server.closeAllConnections === "function") server.closeAllConnections();
    });
  }

  return { server, hub, broadcast, close };
}

if (require.main === module) {
  const port = Number.parseInt(process.env.PORT || "3000", 10);
  const host = process.env.HOST || "127.0.0.1";
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error("PORT doit être un numéro de port valide.");
  }
  const app = createGameServer();
  app.server.listen(port, host, () => {
    console.log(`Quiz Party disponible sur http://${host}:${port}/kahoot/`);
  });
}

module.exports = { createGameServer };
