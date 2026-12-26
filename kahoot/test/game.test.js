"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { QUESTIONS, QuizHub } = require("../game");

function makeGame(options = {}) {
  const hub = new QuizHub({ questionDuration: 1000, revealDuration: 200, ...options });
  const host = hub.createRoom("Hôte", 0);
  const alice = hub.joinRoom(host.code, "Alice", null, 0);
  const bob = hub.joinRoom(host.code, "Bob", null, 0);
  return { hub, host, alice, bob, code: host.code };
}

test("un animateur crée un salon et plusieurs joueurs le rejoignent", () => {
  const { hub, host, alice, bob, code } = makeGame();
  assert.equal(host.role, "host");
  assert.equal(alice.role, "player");
  assert.equal(bob.role, "player");
  assert.notEqual(alice.token, bob.token);
  const state = hub.stateFor(code, host.token, 0);
  assert.equal(state.status, "lobby");
  assert.equal(state.players.length, 2);
  assert.deepEqual(state.players.map((player) => player.name).sort(), ["Alice", "Bob"]);
  assert.equal(hub.resume(code, alice.token).playerId, alice.playerId);
  assert.equal(hub.resume(code, host.token).role, "host");
});

test("les pseudos dupliqués et les actions non autorisées sont refusés", () => {
  const { hub, host, alice, code } = makeGame();
  assert.throws(() => hub.joinRoom(code, "alice"), (error) => error.status === 409);
  assert.throws(() => hub.start(code, alice.token, 0), (error) => error.status === 403);
  const empty = hub.createRoom("Solo", 0);
  assert.throws(() => hub.start(empty.code, empty.token, 0), (error) => error.status === 409);
  assert.throws(() => hub.stateFor(code, "invalide", 0), (error) => error.status === 403);
  assert.equal(hub.stateFor(code, host.token, 0).correctAnswer, null);
});

test("le score récompense la justesse et la rapidité sans révélation prématurée", () => {
  const { hub, host, alice, bob, code } = makeGame();
  hub.start(code, host.token, 0);
  const correct = QUESTIONS[0].correct;
  hub.answer(code, alice.token, correct, 100);
  hub.answer(code, bob.token, correct, 900);
  assert.throws(() => hub.answer(code, alice.token, correct, 950), (error) => error.status === 409);
  const during = hub.stateFor(code, alice.token, 950);
  assert.equal(during.correctAnswer, null);
  assert.equal(during.you.answer, correct);
  assert.equal(during.you.answerCorrect, null);
  hub.next(code, host.token, 1000);
  const aliceState = hub.stateFor(code, alice.token, 1000);
  const bobState = hub.stateFor(code, bob.token, 1000);
  assert.equal(aliceState.status, "reveal");
  assert.equal(aliceState.correctAnswer, correct);
  assert.equal(aliceState.you.answerCorrect, true);
  assert.equal(bobState.you.answerCorrect, true);
  assert.ok(aliceState.you.answerPoints > bobState.you.answerPoints);
  assert.ok(aliceState.you.answerPoints <= 1000);
  assert.equal(aliceState.answerCounts.reduce((sum, count) => sum + count, 0), 2);
});

test("une mauvaise réponse ne rapporte aucun point", () => {
  const { hub, host, alice, code } = makeGame();
  hub.start(code, host.token, 0);
  const wrong = (QUESTIONS[0].correct + 1) % 4;
  hub.answer(code, alice.token, wrong, 100);
  hub.next(code, host.token, 200);
  const state = hub.stateFor(code, alice.token, 200);
  assert.equal(state.you.answerCorrect, false);
  assert.equal(state.you.answerPoints, 0);
  assert.equal(state.you.score, 0);
});

test("le minuteur révèle puis termine automatiquement la dernière question", () => {
  const hub = new QuizHub({ questions: [QUESTIONS[0]], questionDuration: 100, revealDuration: 50 });
  const host = hub.createRoom("Hôte", 0);
  const player = hub.joinRoom(host.code, "Alice", null, 0);
  hub.start(host.code, host.token, 0);
  assert.deepEqual(hub.tick(99), []);
  assert.deepEqual(hub.tick(100), [host.code]);
  assert.equal(hub.stateFor(host.code, host.token, 100).status, "reveal");
  assert.deepEqual(hub.tick(149), []);
  assert.deepEqual(hub.tick(150), [host.code]);
  const final = hub.stateFor(host.code, player.token, 150);
  assert.equal(final.status, "finished");
  assert.equal(final.question, null);
  hub.restart(host.code, host.token, 200);
  const lobby = hub.stateFor(host.code, host.token, 200);
  assert.equal(lobby.status, "lobby");
  assert.equal(lobby.players[0].score, 0);
});

test("la reconnexion conserve le joueur et la présence est synchronisée", () => {
  const { hub, host, alice, code } = makeGame();
  const resumed = hub.joinRoom(code, "Nouveau nom", alice.token, 10);
  assert.equal(resumed.playerId, alice.playerId);
  assert.equal(hub.stateFor(code, host.token, 10).players.length, 2);
  hub.connect(code, alice.token, 20);
  assert.equal(hub.stateFor(code, host.token, 20).players.find((player) => player.id === alice.playerId).connected, true);
  hub.disconnect(code, alice.token, 30);
  assert.equal(hub.stateFor(code, host.token, 30).players.find((player) => player.id === alice.playerId).connected, false);
  assert.equal(hub.resume(code, host.token).role, "host");
});

test("les réponses hors temps et les indices invalides sont rejetés", () => {
  const { hub, host, alice, code } = makeGame();
  hub.start(code, host.token, 0);
  assert.throws(() => hub.answer(code, alice.token, 99, 100), (error) => error.status === 400);
  assert.throws(() => hub.answer(code, alice.token, 0, 1000), (error) => error.status === 409);
  assert.throws(() => hub.next(code, alice.token, 100), (error) => error.status === 403);
});
