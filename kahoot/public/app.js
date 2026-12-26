"use strict";

const SHAPES = ["▲", "◆", "●", "■"];
const SCREEN_IDS = ["home-screen", "lobby-screen", "game-screen", "final-screen"];
const SESSION_KEY = "quiz-party-session";

let session = null;
let state = null;
let source = null;
let serverOffset = 0;
let pendingAnswer = null;
let lastQuestionKey = "";
let toastTimer = null;

const byId = (id) => document.getElementById(id);

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#039;",
  })[character]);
}

function initials(name) {
  return String(name || "?").trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join("").toUpperCase();
}

function avatar(player, index = 0) {
  return `<span class="avatar avatar-${index % 6}" aria-hidden="true">${escapeHtml(initials(player.name))}</span>`;
}

function formatPoints(points) {
  return Number(points || 0).toLocaleString("fr-FR");
}

function showScreen(id) {
  for (const screenId of SCREEN_IDS) byId(screenId).hidden = screenId !== id;
}

function setConnection(mode, label) {
  const element = byId("connection");
  element.dataset.state = mode;
  byId("connection-label").textContent = label;
}

function toast(message) {
  const element = byId("toast");
  clearTimeout(toastTimer);
  element.textContent = message;
  element.hidden = false;
  toastTimer = setTimeout(() => {
    element.hidden = true;
  }, 3500);
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Le serveur ne répond pas.");
  return data;
}

function post(path, body) {
  return api(path, { method: "POST", body: JSON.stringify(body) });
}

function roomPath(code, action) {
  return `/api/rooms/${encodeURIComponent(code)}/${action}`;
}

function saveSession() {
  if (!session) return;
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    return;
  }
}

function clearSession() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    return;
  }
}

function acceptState(nextState) {
  if (!nextState) return;
  state = nextState;
  serverOffset = Number(nextState.serverNow || Date.now()) - Date.now();
  if (session) {
    session.code = nextState.code;
    session.role = nextState.role;
    saveSession();
  }
  const questionKey = `${nextState.code}:${nextState.currentQuestion}:${nextState.status}`;
  if (questionKey !== lastQuestionKey) {
    pendingAnswer = null;
    lastQuestionKey = questionKey;
  }
  if (nextState.you && nextState.you.answer !== null) pendingAnswer = null;
  render();
}

function connect(code, token) {
  if (source) source.close();
  setConnection("connecting", "Connexion…");
  source = new EventSource(`/api/rooms/${encodeURIComponent(code)}/events?token=${encodeURIComponent(token)}`);
  source.onopen = () => setConnection("online", "En direct");
  source.onerror = () => setConnection("connecting", "Reconnexion…");
  source.addEventListener("state", (event) => {
    try {
      acceptState(JSON.parse(event.data));
      setConnection("online", "En direct");
    } catch {
      toast("Une mise à jour n'a pas pu être lue.");
    }
  });
}

function applyIdentity(identity) {
  session = {
    code: identity.code,
    token: identity.token,
    role: identity.role,
  };
  saveSession();
  acceptState(identity.state);
  connect(identity.code, identity.token);
}

function playerList(players) {
  if (!players.length) return `<div class="empty-state">Les joueurs apparaîtront ici dès qu'ils auront rejoint le salon.</div>`;
  return `<ul class="player-list">${players.map((player, index) => `
    <li class="player-chip">
      ${avatar(player, index)}
      <span class="player-chip-name">${escapeHtml(player.name)}</span>
      <span class="presence ${player.connected ? "online" : ""}">${player.connected ? "● En ligne" : "○ Absent"}</span>
    </li>`).join("")}</ul>`;
}

function scoreList(players, limit = 5) {
  if (!players.length) return `<div class="empty-state">Les scores apparaîtront après le début de la partie.</div>`;
  return `<ol class="score-list">${players.slice(0, limit).map((player, index) => `
    <li class="score-row">
      <span class="score-rank">${index + 1}</span>
      ${avatar(player, index)}
      <span class="score-name">${escapeHtml(player.name)}</span>
      <span class="score-points">${formatPoints(player.score)} pts</span>
    </li>`).join("")}</ol>`;
}

function timerHtml() {
  return `<span class="timer-value" data-timer role="timer" aria-live="off">--</span>`;
}

function timerTrackHtml() {
  return `<div class="timer-track" aria-hidden="true"><div class="timer-bar" data-timer-bar></div></div>`;
}

function renderLobby() {
  const isHost = state.role === "host";
  const heading = isHost ? `Bienvenue, ${escapeHtml(state.hostName)}` : `Tu es dans le salon, ${escapeHtml(state.you.name)}`;
  const roomPanel = `
    <section class="panel room-panel">
      <p class="room-label">CODE DE LA PARTIE</p>
      <button class="room-code" type="button" data-action="copy-code" title="Copier le code">${escapeHtml(state.code)}</button>
      <p class="room-hint">Partage ce code avec les joueurs.<br>Ils peuvent aussi utiliser le lien d'invitation.</p>
      <button class="ghost-button" type="button" data-action="copy-invite">Copier le lien d'invitation</button>
    </section>`;
  const playersPanel = `
    <section class="panel players-panel">
      <div class="player-count"><h2>Joueurs</h2><span class="count-badge">${state.players.length} / 50</span></div>
      ${playerList(state.players)}
    </section>`;
  const actions = isHost ? `
    <div class="lobby-actions">
      <button class="ghost-button" type="button" data-action="leave">Quitter</button>
      <button class="primary-button" type="button" data-action="start" ${state.players.length ? "" : "disabled"}><span>Lancer le quiz</span><span aria-hidden="true">→</span></button>
    </div>` : `
    <div class="lobby-actions">
      <button class="ghost-button" type="button" data-action="leave">Quitter le salon</button>
    </div>`;
  const waiting = isHost ? "" : `
    <section class="panel waiting-card">
      <div class="loader" aria-hidden="true"><i></i><i></i><i></i></div>
      <h2>En attente de l'animateur…</h2>
      <p>La partie démarrera automatiquement sur ton écran.<br>Garde cette page ouverte.</p>
    </section>`;
  byId("lobby-content").innerHTML = `
    <div class="lobby-heading"><p class="eyebrow">SALON OUVERT</p><h1>${heading}</h1><p>${isHost ? "Le quiz commence quand tout le monde est prêt." : "Prépare-toi, la partie va bientôt commencer."}</p></div>
    <div class="lobby-grid">${roomPanel}${playersPanel}</div>
    ${waiting}${actions}`;
}

function hostAnswers() {
  const revealed = state.status === "reveal";
  return state.question.answers.map((answer, index) => {
    const classes = ["answer-card", `answer-${index}`];
    if (revealed) classes.push(index === state.correctAnswer ? "correct" : "dimmed");
    const count = revealed && state.answerCounts ? `<span class="answer-count">${state.answerCounts[index] || 0} choix</span>` : "";
    return `<div class="${classes.join(" ")}"><span class="answer-shape" aria-hidden="true">${SHAPES[index]}</span><span class="answer-text">${escapeHtml(answer)}</span>${count}</div>`;
  }).join("");
}

function playerAnswers() {
  const answered = state.you && state.you.answer !== null;
  const revealed = state.status === "reveal";
  return state.question.answers.map((answer, index) => {
    const classes = ["answer-button", `answer-${index}`];
    if (answered && state.you.answer === index) classes.push("selected");
    if (pendingAnswer === index) classes.push("selected");
    if (revealed) classes.push(index === state.correctAnswer ? "correct" : "dimmed");
    const disabled = state.status !== "question" || answered || pendingAnswer !== null;
    return `<button class="${classes.join(" ")}" type="button" data-action="answer" data-answer="${index}" aria-label="${escapeHtml(answer)}" aria-pressed="${answered && state.you.answer === index ? "true" : "false"}" ${disabled ? "disabled" : ""}><span class="answer-shape" aria-hidden="true">${SHAPES[index]}</span><span class="answer-text">${escapeHtml(answer)}</span></button>`;
  }).join("");
}

function playerFeedback() {
  const you = state.you;
  if (state.status === "reveal") {
    if (!you || you.answer === null) return { text: "Temps écoulé ! Découvre la bonne réponse et le classement.", className: "" };
    if (you.answerCorrect) return { text: `Bonne réponse ! +${formatPoints(you.answerPoints)} points.`, className: "success" };
    return { text: `Raté ! La bonne réponse rapportait des points aux plus rapides.`, className: "error" };
  }
  if (pendingAnswer !== null || (you && you.answer !== null)) return { text: "Réponse envoyée ! En attente des autres joueurs…", className: "success" };
  return { text: "Choisis une réponse. La vitesse fait la différence !", className: "" };
}

function renderHostGame() {
  const nextLabel = state.status === "question" ? "Révéler la réponse" : state.currentQuestion === state.totalQuestions - 1 ? "Voir le classement" : "Question suivante";
  byId("game-content").innerHTML = `
    <div class="game-layout">
      <section class="panel question-panel">
        <div class="game-meta"><span>QUESTION ${state.currentQuestion + 1} / ${state.totalQuestions}</span>${timerHtml()}</div>${timerTrackHtml()}
        <h1 class="question-title">${escapeHtml(state.question.text)}</h1>
        <div class="answer-grid">${hostAnswers()}</div>
        <div class="host-actions"><span class="answer-progress">${state.answerCount} / ${state.players.length} réponses reçues</span><button class="primary-button" type="button" data-action="next"><span>${nextLabel}</span><span aria-hidden="true">→</span></button></div>
      </section>
      <aside class="panel scoreboard"><h2>Classement</h2>${scoreList(state.players)}<p class="scoreboard-note">Les points sont attribués selon la justesse et la rapidité. Le classement se met à jour en direct.</p></aside>
    </div>`;
}

function renderPlayerGame() {
  const feedback = playerFeedback();
  byId("game-content").innerHTML = `
    <div class="player-game">
      <div class="player-status"><span>Score <strong>${formatPoints(state.you.score)} pts</strong></span><span>Q ${state.currentQuestion + 1}/${state.totalQuestions}</span>${timerHtml()}</div>${timerTrackHtml()}
      <h1 class="player-question">${escapeHtml(state.question.text)}</h1>
      <p class="answer-feedback ${feedback.className}" role="status" aria-live="polite">${escapeHtml(feedback.text)}</p>
      <div class="answer-grid">${playerAnswers()}</div>
      <div class="player-footer"><button class="ghost-button" type="button" data-action="leave">Quitter la partie</button></div>
    </div>`;
}

function renderGame() {
  if (!state.question) {
    renderLobby();
    showScreen("lobby-screen");
    return;
  }
  if (state.role === "host") renderHostGame();
  else renderPlayerGame();
  showScreen("game-screen");
}

function podiumPlace(player, rank) {
  const classes = ["podium-place", rank === 1 ? "first" : rank === 2 ? "second" : "third"];
  return `<div class="${classes.join(" ")}"><span class="podium-rank">${rank}</span>${avatar(player, rank)}<strong class="podium-name">${escapeHtml(player.name)}</strong><span class="podium-score">${formatPoints(player.score)} pts</span></div>`;
}

function renderFinal() {
  const podiumPlayers = [state.players[1], state.players[0], state.players[2]].filter(Boolean);
  const podium = podiumPlayers.length ? `<div class="podium">${podiumPlayers.map((player) => podiumPlace(player, state.players.indexOf(player) + 1)).join("")}</div>` : "";
  const restart = state.role === "host" ? `<button class="primary-button" type="button" data-action="restart"><span>Revenir au salon</span><span aria-hidden="true">↻</span></button>` : "";
  byId("final-content").innerHTML = `
    <div class="final-heading"><span class="trophy" aria-hidden="true">🏆</span><p class="eyebrow">PARTIE TERMINÉE</p><h1>Bravo aux champions !</h1><p>Voici le classement final de votre salon ${escapeHtml(state.code)}.</p></div>
    ${podium}
    <section class="panel final-panel"><h2>Classement général</h2>${scoreList(state.players, 50)}</section>
    <div class="final-actions"><button class="ghost-button" type="button" data-action="leave">Quitter</button>${restart}</div>`;
}

function render() {
  if (!state) {
    showScreen("home-screen");
    return;
  }
  if (state.status === "lobby") {
    renderLobby();
    showScreen("lobby-screen");
  } else if (state.status === "finished") {
    renderFinal();
    showScreen("final-screen");
  } else {
    renderGame();
  }
  updateTimer();
}

function updateTimer() {
  if (!state || !state.question) return;
  const isQuestion = state.status === "question";
  const target = isQuestion ? state.question.endsAt : state.question.revealEndsAt;
  const total = isQuestion ? state.question.duration : Math.max(1, state.question.revealEndsAt - state.question.endsAt);
  const remaining = Math.max(0, Number(target) - (Date.now() + serverOffset));
  const ratio = Math.max(0, Math.min(1, remaining / total));
  for (const element of document.querySelectorAll("[data-timer]")) {
    element.textContent = `${Math.ceil(remaining / 1000)} s`;
  }
  for (const element of document.querySelectorAll("[data-timer-bar]")) {
    element.style.width = `${ratio * 100}%`;
  }
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.className = "clipboard-helper";
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand("copy");
    area.remove();
    if (!copied) throw new Error("Copie impossible sur ce navigateur.");
  }
}

async function handleAction(button) {
  const action = button.dataset.action;
  if (action === "leave") {
    if (source) source.close();
    source = null;
    session = null;
    state = null;
    pendingAnswer = null;
    lastQuestionKey = "";
    clearSession();
    setConnection("offline", "Hors ligne");
    render();
    return;
  }
  if (action === "copy-code" && session) {
    try {
      await copyText(session.code);
      toast("Code copié !");
    } catch (error) {
      toast(error.message);
    }
    return;
  }
  if (action === "copy-invite" && session) {
    try {
      await copyText(`${window.location.origin}/kahoot/?code=${encodeURIComponent(session.code)}`);
      toast("Lien d'invitation copié !");
    } catch (error) {
      toast(error.message);
    }
    return;
  }
  if (!session) return;

  button.disabled = true;
  try {
    let result;
    if (action === "start") result = await post(roomPath(session.code, "start"), { token: session.token });
    else if (action === "next") result = await post(roomPath(session.code, "next"), { token: session.token });
    else if (action === "restart") result = await post(roomPath(session.code, "restart"), { token: session.token });
    else if (action === "answer") {
      pendingAnswer = Number(button.dataset.answer);
      render();
      result = await post(roomPath(session.code, "answer"), { token: session.token, answer: pendingAnswer });
    }
    if (result && result.state) acceptState(result.state);
  } catch (error) {
    pendingAnswer = null;
    toast(error.message);
    render();
  } finally {
    button.disabled = false;
  }
}

async function submitForm(form, callback) {
  const button = form.querySelector("button[type='submit']");
  button.disabled = true;
  try {
    await callback();
  } catch (error) {
    toast(error.message);
  } finally {
    button.disabled = false;
  }
}

async function restoreSession() {
  let saved = null;
  try {
    saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
  } catch {
    saved = null;
  }
  if (saved && saved.code && saved.token) {
    try {
      const identity = await post(roomPath(saved.code, "resume"), { token: saved.token });
      applyIdentity(identity);
      return;
    } catch {
      clearSession();
    }
  }
  const code = new URLSearchParams(window.location.search).get("code");
  if (code) byId("room-code").value = code.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5);
  setConnection("offline", "Prêt à jouer");
}

byId("create-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  submitForm(form, async () => {
    const identity = await post("/api/rooms", { name: byId("host-name").value });
    applyIdentity(identity);
  });
});

byId("join-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  submitForm(form, async () => {
    const code = byId("room-code").value.trim().toUpperCase();
    const identity = await post(roomPath(code, "join"), { name: byId("player-name").value });
    applyIdentity(identity);
  });
});

byId("room-code").addEventListener("input", (event) => {
  event.target.value = event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5);
});

document.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (button) handleAction(button);
});

setInterval(updateTimer, 200);
restoreSession();
