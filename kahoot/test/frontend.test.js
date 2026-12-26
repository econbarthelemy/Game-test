"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadFrontend() {
  const elements = new Map();
  const document = {
    getElementById(id) {
      if (!elements.has(id)) {
        elements.set(id, { id, hidden: false, innerHTML: "", textContent: "", dataset: {}, style: {} });
      }
      return elements.get(id);
    },
    querySelectorAll() {
      return [];
    },
  };
  const sandbox = { console, document, Date, Math, Number, String, Array, Object, JSON, Promise };
  vm.createContext(sandbox);
  const filename = path.join(__dirname, "../public/app.js");
  let source = fs.readFileSync(filename, "utf8");
  const boundary = source.indexOf('byId("create-form").addEventListener');
  assert.ok(boundary > 0);
  source = source.slice(0, boundary);
  source += "\nglobalThis.__frontend = { escapeHtml, render, setState(value) { state = value; }, setPending(value) { pendingAnswer = value; } };";
  vm.runInContext(source, sandbox, { filename });
  return { api: sandbox.__frontend, elements };
}

function questionState(role = "host") {
  return {
    code: "ABCDE",
    role,
    status: "question",
    hostName: "Hôte",
    serverNow: 0,
    currentQuestion: 0,
    totalQuestions: 6,
    players: [
      { id: "1", name: "Alice", score: 800, connected: true, answered: true },
      { id: "2", name: "Bob", score: 400, connected: true, answered: false },
    ],
    answerCount: 1,
    answerCounts: null,
    correctAnswer: null,
    question: {
      text: "Quelle est la bonne réponse ?",
      answers: ["Un", "Deux", "Trois", "Quatre"],
      duration: 20000,
      endsAt: 20000,
      revealEndsAt: 0,
    },
    you: role === "player" ? { id: "1", name: "Alice", score: 800, answer: null, answerCorrect: null, answerPoints: null } : undefined,
  };
}

test("les contenus dynamiques sont échappés", () => {
  const { api } = loadFrontend();
  assert.equal(api.escapeHtml("<>&\"'"), "&lt;&gt;&amp;&quot;&#039;");
});

test("le rendu animateur affiche la question, le timer et le classement", () => {
  const { api, elements } = loadFrontend();
  api.setState(questionState());
  api.render();
  const html = elements.get("game-content").innerHTML;
  assert.equal(elements.get("game-screen").hidden, false);
  assert.equal(elements.get("home-screen").hidden, true);
  assert.match(html, /Quelle est la bonne réponse/);
  assert.match(html, /Classement/);
  assert.equal((html.match(/data-timer-bar/g) || []).length, 1);
  assert.match(html, /data-action="next"/);
});

test("le salon joueur n'injecte pas le HTML d'un pseudo", () => {
  const { api, elements } = loadFrontend();
  const malicious = "<img src=x onerror=alert(1)>";
  const state = questionState("player");
  state.status = "lobby";
  state.question = null;
  state.you.name = malicious;
  state.players[0].name = malicious;
  api.setState(state);
  api.render();
  const html = elements.get("lobby-content").innerHTML;
  assert.equal(elements.get("lobby-screen").hidden, false);
  assert.equal(html.includes("<img"), false);
  assert.match(html, /&lt;img/);
  assert.match(html, /En attente de l'animateur/);
});

test("le rendu joueur révèle la bonne réponse et les points", () => {
  const { api, elements } = loadFrontend();
  const state = questionState("player");
  state.status = "reveal";
  state.correctAnswer = 1;
  state.answerCounts = [0, 1, 0, 0];
  state.question.endsAt = 0;
  state.question.revealEndsAt = 5000;
  state.you.answer = 1;
  state.you.answerCorrect = true;
  state.you.answerPoints = 800;
  api.setState(state);
  api.render();
  const html = elements.get("game-content").innerHTML;
  assert.match(html, /Bonne réponse/);
  assert.match(html, /800 points/);
  assert.match(html, /answer-button answer-1 selected correct/);
  assert.match(html, /answer-button answer-0 dimmed/);
});

test("le podium final et la rejouabilité sont rendus pour l'animateur", () => {
  const { api, elements } = loadFrontend();
  const state = questionState();
  state.status = "finished";
  state.question = null;
  state.players = [
    { id: "1", name: "Alice", score: 5000, connected: true },
    { id: "2", name: "Bob", score: 3000, connected: true },
    { id: "3", name: "Chloé", score: 1000, connected: true },
  ];
  api.setState(state);
  api.render();
  const html = elements.get("final-content").innerHTML;
  assert.equal(elements.get("final-screen").hidden, false);
  assert.match(html, /podium-place first/);
  assert.match(html, /Classement général/);
  assert.match(html, /data-action="restart"/);
});
