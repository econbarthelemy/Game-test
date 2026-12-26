"use strict";

const { randomBytes, randomUUID } = require("node:crypto");

const QUESTIONS = [
  {
    text: "Quelle planète est surnommée la planète rouge ?",
    answers: ["Vénus", "Mars", "Jupiter", "Mercure"],
    correct: 1,
  },
  {
    text: "Combien de côtés possède un hexagone ?",
    answers: ["Cinq", "Sept", "Six", "Huit"],
    correct: 2,
  },
  {
    text: "Qui a peint La Joconde ?",
    answers: ["Léonard de Vinci", "Claude Monet", "Pablo Picasso", "Vincent van Gogh"],
    correct: 0,
  },
  {
    text: "Quel est le plus grand océan du monde ?",
    answers: ["L'Atlantique", "L'Indien", "L'Arctique", "Le Pacifique"],
    correct: 3,
  },
  {
    text: "Quelle est la capitale du Japon ?",
    answers: ["Kyoto", "Tokyo", "Osaka", "Séoul"],
    correct: 1,
  },
  {
    text: "En quelle année Apollo 11 a-t-il marché sur la Lune ?",
    answers: ["1959", "1965", "1969", "1975"],
    correct: 2,
  },
];

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const MAX_PLAYERS = 50;

class GameError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "GameError";
    this.status = status;
  }
}

function cleanName(value, fallback = "") {
  const name = String(value ?? fallback).trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 20) {
    throw new GameError("Le pseudo doit contenir entre 2 et 20 caractères.");
  }
  return name;
}

function cleanCode(value) {
  return String(value ?? "").trim().toUpperCase();
}

function defaultCode() {
  const bytes = randomBytes(5);
  return Array.from(bytes, (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("");
}

class QuizHub {
  constructor(options = {}) {
    this.questions = options.questions || QUESTIONS;
    this.questionDuration = options.questionDuration || 20000;
    this.revealDuration = options.revealDuration || 5000;
    this.roomTtl = options.roomTtl || 2 * 60 * 60 * 1000;
    this.codeGenerator = options.codeGenerator || defaultCode;
    this.tokenGenerator = options.tokenGenerator || (() => randomUUID());
    this.rooms = new Map();

    if (!Array.isArray(this.questions) || this.questions.length === 0) {
      throw new Error("Le quiz doit contenir au moins une question.");
    }
    for (const question of this.questions) {
      if (!question.text || !Array.isArray(question.answers) || question.answers.length !== 4 ||
          !Number.isInteger(question.correct) || question.correct < 0 || question.correct > 3) {
        throw new Error("Chaque question doit avoir quatre réponses et une bonne réponse valide.");
      }
    }
    if (this.questionDuration <= 0 || this.revealDuration <= 0) {
      throw new Error("Les durées doivent être positives.");
    }
  }

  room(value) {
    const code = cleanCode(value);
    const room = this.rooms.get(code);
    if (!room) throw new GameError("Ce salon n'existe pas ou a expiré.", 404);
    return room;
  }

  identity(room, token) {
    if (token && token === room.hostToken) {
      return { role: "host", token };
    }
    const player = room.players.find((candidate) => candidate.token === token);
    if (player) return { role: "player", token, player };
    throw new GameError("Session invalide ou expirée.", 403);
  }

  payload(room, identity) {
    return {
      code: room.code,
      token: identity.token,
      role: identity.role,
      playerId: identity.player ? identity.player.id : null,
    };
  }

  assertHost(room, token) {
    const identity = this.identity(room, token);
    if (identity.role !== "host") {
      throw new GameError("Seul l'animateur peut effectuer cette action.", 403);
    }
    return identity;
  }

  touch(room, now) {
    room.updatedAt = now;
  }

  createRoom(hostName = "Animateur", now = Date.now()) {
    let code = cleanCode(this.codeGenerator());
    while (this.rooms.has(code)) code = cleanCode(this.codeGenerator());
    const token = this.tokenGenerator();
    const room = {
      code,
      hostName: cleanName(hostName || "Animateur"),
      hostToken: token,
      status: "lobby",
      players: [],
      currentQuestion: 0,
      answers: new Map(),
      questionEndsAt: 0,
      revealEndsAt: 0,
      connections: new Map(),
      createdAt: now,
      updatedAt: now,
    };
    this.rooms.set(code, room);
    return this.payload(room, { role: "host", token });
  }

  joinRoom(value, name, token, now = Date.now()) {
    const room = this.room(value);
    if (token) {
      const identity = this.identity(room, token);
      if (identity.role !== "player") {
        throw new GameError("Cette session appartient à l'animateur.", 403);
      }
      return this.payload(room, identity);
    }

    const clean = cleanName(name);
    if (room.players.length >= MAX_PLAYERS) {
      throw new GameError("Ce salon est complet.", 409);
    }
    if (room.players.some((player) => player.name.toLocaleLowerCase("fr") === clean.toLocaleLowerCase("fr"))) {
      throw new GameError("Ce pseudo est déjà utilisé dans ce salon.", 409);
    }

    const player = {
      id: randomUUID(),
      token: this.tokenGenerator(),
      name: clean,
      score: 0,
      joinedAt: now,
    };
    room.players.push(player);
    this.touch(room, now);
    return this.payload(room, { role: "player", token: player.token, player });
  }

  resume(value, token) {
    const room = this.room(value);
    return this.payload(room, this.identity(room, token));
  }

  start(value, token, now = Date.now()) {
    const room = this.room(value);
    this.assertHost(room, token);
    if (room.status !== "lobby") {
      throw new GameError("La partie a déjà commencé.", 409);
    }
    if (room.players.length === 0) {
      throw new GameError("Au moins un joueur doit rejoindre le salon.", 409);
    }
    for (const player of room.players) player.score = 0;
    room.currentQuestion = 0;
    room.answers = new Map();
    room.status = "question";
    room.questionEndsAt = now + this.questionDuration;
    room.revealEndsAt = 0;
    this.touch(room, now);
  }

  answer(value, token, answerIndex, now = Date.now()) {
    const room = this.room(value);
    const identity = this.identity(room, token);
    if (identity.role !== "player") {
      throw new GameError("L'animateur ne peut pas répondre à la place des joueurs.", 403);
    }
    if (room.status !== "question" || now >= room.questionEndsAt) {
      throw new GameError("Les réponses ne sont plus ouvertes.", 409);
    }
    const question = this.questions[room.currentQuestion];
    if (!Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex >= question.answers.length) {
      throw new GameError("Réponse invalide.");
    }
    if (room.answers.has(identity.player.id)) {
      throw new GameError("Tu as déjà répondu à cette question.", 409);
    }

    const correct = answerIndex === question.correct;
    const remainingRatio = Math.max(0, (room.questionEndsAt - now) / this.questionDuration);
    const points = correct ? Math.round((500 + 500 * remainingRatio) / 10) * 10 : 0;
    identity.player.score += points;
    room.answers.set(identity.player.id, {
      answer: answerIndex,
      correct,
      points,
      answeredAt: now,
    });
    this.touch(room, now);
  }

  reveal(room, now) {
    if (room.status !== "question") return;
    room.status = "reveal";
    room.questionEndsAt = now;
    room.revealEndsAt = now + this.revealDuration;
    this.touch(room, now);
  }

  advance(room, now) {
    if (room.status !== "reveal") return;
    room.answers = new Map();
    room.revealEndsAt = 0;
    if (room.currentQuestion >= this.questions.length - 1) {
      room.status = "finished";
      room.questionEndsAt = 0;
    } else {
      room.currentQuestion += 1;
      room.status = "question";
      room.questionEndsAt = now + this.questionDuration;
    }
    this.touch(room, now);
  }

  next(value, token, now = Date.now()) {
    const room = this.room(value);
    this.assertHost(room, token);
    if (room.status === "question") this.reveal(room, now);
    else if (room.status === "reveal") this.advance(room, now);
    else throw new GameError("Aucune question n'est en cours.", 409);
  }

  restart(value, token, now = Date.now()) {
    const room = this.room(value);
    this.assertHost(room, token);
    if (room.status !== "finished") {
      throw new GameError("La partie n'est pas terminée.", 409);
    }
    room.status = "lobby";
    room.currentQuestion = 0;
    room.answers = new Map();
    room.questionEndsAt = 0;
    room.revealEndsAt = 0;
    for (const player of room.players) player.score = 0;
    this.touch(room, now);
  }

  connect(value, token, now = Date.now()) {
    const room = this.room(value);
    const identity = this.identity(room, token);
    const count = room.connections.get(token) || 0;
    room.connections.set(token, count + 1);
    this.touch(room, now);
    return identity;
  }

  disconnect(value, token, now = Date.now()) {
    const room = this.rooms.get(cleanCode(value));
    if (!room || !room.connections.has(token)) return;
    const count = room.connections.get(token);
    if (count <= 1) room.connections.delete(token);
    else room.connections.set(token, count - 1);
    this.touch(room, now);
  }

  tick(now = Date.now()) {
    const changed = [];
    for (const [code, room] of this.rooms) {
      if (room.connections.size === 0 && now - room.updatedAt > this.roomTtl) {
        this.rooms.delete(code);
        continue;
      }
      if (room.status === "question" && now >= room.questionEndsAt) {
        this.reveal(room, now);
        changed.push(code);
      } else if (room.status === "reveal" && now >= room.revealEndsAt) {
        this.advance(room, now);
        changed.push(code);
      }
    }
    return changed;
  }

  stateFor(value, token, now = Date.now()) {
    const room = this.room(value);
    const identity = this.identity(room, token);
    const question = this.questions[room.currentQuestion];
    const hasQuestion = room.status === "question" || room.status === "reveal";
    const revealed = room.status === "reveal";
    const players = room.players.map((player) => ({
      id: player.id,
      name: player.name,
      score: player.score,
      joinedAt: player.joinedAt,
      connected: (room.connections.get(player.token) || 0) > 0,
      answered: room.answers.has(player.id),
    })).sort((a, b) => b.score - a.score || a.joinedAt - b.joinedAt || a.name.localeCompare(b.name, "fr"));

    const state = {
      code: room.code,
      role: identity.role,
      status: room.status,
      hostName: room.hostName,
      serverNow: now,
      currentQuestion: room.currentQuestion,
      totalQuestions: this.questions.length,
      players,
      answerCount: room.answers.size,
      answerCounts: null,
      correctAnswer: null,
      question: hasQuestion ? {
        text: question.text,
        answers: question.answers.slice(),
        duration: this.questionDuration,
        endsAt: room.questionEndsAt,
        revealEndsAt: room.revealEndsAt,
      } : null,
    };

    if (revealed) {
      state.correctAnswer = question.correct;
      state.answerCounts = question.answers.map((_, index) =>
        Array.from(room.answers.values()).filter((answer) => answer.answer === index).length);
    }

    if (identity.role === "player") {
      const answer = room.answers.get(identity.player.id);
      state.you = {
        id: identity.player.id,
        name: identity.player.name,
        score: identity.player.score,
        answer: answer ? answer.answer : null,
        answerCorrect: revealed && answer ? answer.correct : null,
        answerPoints: revealed && answer ? answer.points : null,
      };
    }
    return state;
  }
}

module.exports = { QUESTIONS, GameError, QuizHub, cleanCode, cleanName };
