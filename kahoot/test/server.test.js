"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createGameServer } = require("../server");
const { QUESTIONS } = require("../game");

async function startServer(t, options = {}) {
  const app = createGameServer({ questionDuration: 1000, revealDuration: 100, tickInterval: 20, ...options });
  t.after(async () => {
    await app.close();
  });
  await new Promise((resolve, reject) => {
    app.server.once("error", reject);
    app.server.listen(0, "127.0.0.1", resolve);
  });
  return { app, base: `http://127.0.0.1:${app.server.address().port}` };
}

async function request(base, path, method = "GET", body) {
  const response = await fetch(base + path, {
    method,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let data = {};
  try {
    data = JSON.parse(text);
  } catch {
    data = { text };
  }
  return { response, data };
}

async function ok(base, path, method = "GET", body, expected = 200) {
  const result = await request(base, path, method, body);
  assert.equal(result.response.status, expected, JSON.stringify(result.data));
  return result.data;
}

async function openEvents(base, code, token, t) {
  const controller = new AbortController();
  const response = await fetch(`${base}/api/rooms/${code}/events?token=${encodeURIComponent(token)}`, {
    signal: controller.signal,
  });
  assert.equal(response.status, 200);
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  t.after(() => controller.abort());

  async function nextState() {
    const deadline = Date.now() + 3000;
    while (Date.now() < deadline) {
      const boundary = buffer.indexOf("\n\n");
      if (boundary >= 0) {
        const frame = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        if (!frame.includes("event: state")) continue;
        const line = frame.split("\n").find((candidate) => candidate.startsWith("data:"));
        return JSON.parse(line.slice(5).trim());
      }
      let timeout;
      try {
        const result = await Promise.race([
          reader.read(),
          new Promise((_, reject) => {
            timeout = setTimeout(() => reject(new Error("Événement temps réel expiré.")), Math.max(1, deadline - Date.now()));
          }),
        ]);
        if (result.done) throw new Error("Flux temps réel fermé.");
        buffer += decoder.decode(result.value, { stream: true });
      } finally {
        clearTimeout(timeout);
      }
    }
    throw new Error("Événement temps réel expiré.");
  }

  async function waitFor(predicate) {
    const deadline = Date.now() + 3000;
    while (Date.now() < deadline) {
      const next = await nextState();
      if (predicate(next)) return next;
    }
    throw new Error("État temps réel attendu non reçu.");
  }

  return { nextState, waitFor };
}

test("deux joueurs et l'animateur jouent une partie complète en direct", async (t) => {
  const { base } = await startServer(t, { questionDuration: 60000, revealDuration: 60000 });
  const host = await ok(base, "/api/rooms", "POST", { name: "Hôte" }, 201);
  const alice = await ok(base, `/api/rooms/${host.code}/join`, "POST", { name: "Alice" });
  const bob = await ok(base, `/api/rooms/${host.code}/join`, "POST", { name: "Bob" });
  const hostEvents = await openEvents(base, host.code, host.token, t);
  const aliceEvents = await openEvents(base, host.code, alice.token, t);
  const bobEvents = await openEvents(base, host.code, bob.token, t);

  const initial = await Promise.all([hostEvents.nextState(), aliceEvents.nextState(), bobEvents.nextState()]);
  for (const state of initial) assert.equal(state.players.length, 2);

  await ok(base, `/api/rooms/${host.code}/start`, "POST", { token: host.token });
  const questions = await Promise.all([
    hostEvents.waitFor((state) => state.status === "question"),
    aliceEvents.waitFor((state) => state.status === "question"),
    bobEvents.waitFor((state) => state.status === "question"),
  ]);
  assert.equal(questions[0].question.answers.length, 4);
  assert.equal(questions[1].correctAnswer, null);

  const correct = QUESTIONS[0].correct;
  await Promise.all([
    ok(base, `/api/rooms/${host.code}/answer`, "POST", { token: alice.token, answer: correct }),
    ok(base, `/api/rooms/${host.code}/answer`, "POST", { token: bob.token, answer: (correct + 1) % 4 }),
  ]);
  const answered = await hostEvents.waitFor((state) => state.status === "question" && state.answerCount === 2);
  assert.equal(answered.answerCount, 2);
  await Promise.all([
    aliceEvents.waitFor((state) => state.you && state.you.answer !== null),
    bobEvents.waitFor((state) => state.you && state.you.answer !== null),
  ]);

  await ok(base, `/api/rooms/${host.code}/next`, "POST", { token: host.token });
  const revealed = await Promise.all([
    hostEvents.waitFor((state) => state.status === "reveal"),
    aliceEvents.waitFor((state) => state.status === "reveal"),
    bobEvents.waitFor((state) => state.status === "reveal"),
  ]);
  assert.equal(revealed[0].correctAnswer, correct);
  assert.equal(revealed[1].you.answerCorrect, true);
  assert.equal(revealed[2].you.answerCorrect, false);
  assert.equal(revealed[0].answerCounts.reduce((sum, count) => sum + count, 0), 2);

  for (let index = 1; index < QUESTIONS.length; index += 1) {
    await ok(base, `/api/rooms/${host.code}/next`, "POST", { token: host.token });
    await Promise.all([
      hostEvents.waitFor((state) => state.status === "question" && state.currentQuestion === index),
      aliceEvents.waitFor((state) => state.status === "question" && state.currentQuestion === index),
      bobEvents.waitFor((state) => state.status === "question" && state.currentQuestion === index),
    ]);
    const answer = QUESTIONS[index].correct;
    await Promise.all([
      ok(base, `/api/rooms/${host.code}/answer`, "POST", { token: alice.token, answer }),
      ok(base, `/api/rooms/${host.code}/answer`, "POST", { token: bob.token, answer: (answer + 1) % 4 }),
    ]);
    await hostEvents.waitFor((state) => state.status === "question" && state.currentQuestion === index && state.answerCount === 2);
    await ok(base, `/api/rooms/${host.code}/next`, "POST", { token: host.token });
    await Promise.all([
      hostEvents.waitFor((state) => state.status === "reveal" && state.currentQuestion === index),
      aliceEvents.waitFor((state) => state.status === "reveal" && state.currentQuestion === index),
      bobEvents.waitFor((state) => state.status === "reveal" && state.currentQuestion === index),
    ]);
  }

  await ok(base, `/api/rooms/${host.code}/next`, "POST", { token: host.token });
  const finals = await Promise.all([
    hostEvents.waitFor((state) => state.status === "finished"),
    aliceEvents.waitFor((state) => state.status === "finished"),
    bobEvents.waitFor((state) => state.status === "finished"),
  ]);
  assert.equal(finals[0].players[0].name, "Alice");
  assert.ok(finals[0].players[0].score > finals[0].players[1].score);

  await ok(base, `/api/rooms/${host.code}/restart`, "POST", { token: host.token });
  const lobby = await hostEvents.waitFor((state) => state.status === "lobby");
  assert.equal(lobby.players.length, 2);
  assert.ok(lobby.players.every((player) => player.score === 0));
});

test("le minuteur du serveur révèle et termine sans action de l'animateur", async (t) => {
  const { base } = await startServer(t, { questions: [QUESTIONS[0]], questionDuration: 60, revealDuration: 60, tickInterval: 10 });
  const host = await ok(base, "/api/rooms", "POST", { name: "Hôte" }, 201);
  const player = await ok(base, `/api/rooms/${host.code}/join`, "POST", { name: "Alice" });
  const events = await openEvents(base, host.code, host.token, t);
  await events.nextState();
  await ok(base, `/api/rooms/${host.code}/start`, "POST", { token: host.token });
  const revealed = await events.waitFor((state) => state.status === "reveal");
  assert.equal(revealed.correctAnswer, QUESTIONS[0].correct);
  const final = await events.waitFor((state) => state.status === "finished");
  assert.equal(final.players[0].id, player.playerId);
});

test("le serveur sert le sous-espace et rejette les accès invalides", async (t) => {
  const { base } = await startServer(t);
  const page = await fetch(base + "/");
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Quiz Party/);
  const script = await fetch(base + "/kahoot/app.js");
  assert.equal(script.status, 200);
  assert.match(script.headers.get("content-type"), /javascript/);
  const traversal = await fetch(base + "/kahoot/%2e%2e%2fserver.js");
  assert.equal(traversal.status, 403);
  await ok(base, "/api/rooms/INCONNU/join", "POST", { name: "Alice" }, 404);
  const host = await ok(base, "/api/rooms", "POST", { name: "Hôte" }, 201);
  await ok(base, `/api/rooms/${host.code}/start`, "POST", { token: host.token }, 409);
  await ok(base, `/api/rooms/${host.code}/resume`, "POST", { token: "invalide" }, 403);
  const health = await ok(base, "/api/health");
  assert.equal(health.ok, true);
});
