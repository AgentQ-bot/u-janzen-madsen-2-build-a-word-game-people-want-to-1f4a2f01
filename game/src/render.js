// Rendering: draw the current state into the page — tiles, the word being
// built, feedback, score, played words, and the end-of-round summary.

import { currentWord, wordsLeft } from "./game-state.js";
import { TARGET_SCORE, WORDS_PER_ROUND } from "./scoring.js";

const el = (id) => document.getElementById(id);

export function render(state, helpOpen = false) {
  el("hud-score").textContent = String(state.score);
  el("hud-target").textContent = String(TARGET_SCORE);
  el("hud-words").textContent = String(wordsLeft(state));
  const showHowto = helpOpen || state.screen === "howto";
  el("howto").hidden = !showHowto;
  el("board").hidden = showHowto || state.screen !== "playing";
  el("end").hidden = showHowto || state.screen !== "ended";
  el("btn-help").hidden = state.screen === "howto";
  el("btn-help").textContent = helpOpen ? "Close help" : "How to play";
  el("btn-start").textContent = state.screen === "howto" ? "Start round" : "Back to the round";
  if (!showHowto && state.screen === "playing") renderBoard(state);
  if (!showHowto && state.screen === "ended") renderEnd(state);
  el("status").textContent = state.feedback;
}

function renderBoard(state) {
  const feedback = el("feedback");
  feedback.textContent = state.feedback;
  feedback.className = state.feedbackKind;

  const wordBox = el("current-word");
  wordBox.innerHTML = "";
  if (state.placed.length === 0) {
    const note = document.createElement("span");
    note.className = "empty-note";
    note.textContent = "Your word appears here — type letters or click tiles.";
    wordBox.append(note);
  } else {
    state.placed.forEach((tileId, position) => {
      const tile = state.tiles.find((t) => t.id === tileId);
      const chip = document.createElement("span");
      chip.className = "placed";
      chip.textContent = tile.letter;
      chip.dataset.position = String(position);
      chip.title = "Click to take this letter back";
      wordBox.append(chip);
    });
  }

  const rack = el("rack");
  rack.innerHTML = "";
  for (const tile of state.tiles) {
    const node = document.createElement("span");
    node.className = "tile clickable";
    if (tile.mutatedFrom) node.classList.add("mutated");
    if (state.placed.includes(tile.id)) node.classList.add("used");
    node.dataset.tileId = String(tile.id);
    node.append(document.createTextNode(tile.letter));
    if (tile.mutatedFrom) {
      const was = document.createElement("small");
      was.textContent = `was ${tile.mutatedFrom}`;
      node.append(was);
    }
    rack.append(node);
  }

  const moves = el("moves");
  moves.innerHTML = "";
  for (let i = 0; i < WORDS_PER_ROUND; i++) {
    const pip = document.createElement("span");
    pip.className = i < state.played.length ? "move-pip done" : "move-pip";
    pip.textContent = i < state.played.length ? "✓" : String(i + 1);
    moves.append(pip);
  }

  const list = el("played-list");
  list.innerHTML = "";
  if (state.played.length === 0) {
    const item = document.createElement("li");
    item.textContent = "Nothing yet — your first word goes here.";
    list.append(item);
  }
  for (const entry of state.played) {
    const item = document.createElement("li");
    item.append(document.createTextNode(`${entry.word} `));
    const pts = document.createElement("span");
    pts.className = "pts";
    pts.textContent = `+${entry.points}`;
    item.append(pts);
    list.append(item);
  }
}

function renderEnd(state) {
  el("end-title").textContent = state.won ? "You win — target reached!" : "Round over — target missed";
  el("end-summary").textContent =
    `${state.feedback} Final score ${state.score} of ${TARGET_SCORE} in ${state.played.length} words.`;
  const list = el("end-list");
  list.innerHTML = "";
  for (const entry of state.played) {
    const item = document.createElement("li");
    item.append(document.createTextNode(`${entry.word} `));
    const pts = document.createElement("span");
    pts.className = "pts";
    pts.textContent = `+${entry.points}`;
    item.append(pts);
    list.append(item);
  }
  if (currentWord(state)) el("end-summary").textContent += ` Unplayed letters: ${currentWord(state)}.`;
}
