// Round state: the rack, the word being built, the score, and every move
// a player can make. Rendering and input read this state; they never own it.

import { dealRack, hintWord, makeRng, mutateTile, rescueRack, shuffleTiles } from "./rack.js";
import { HINT_COST, TARGET_SCORE, WORDS_PER_ROUND, endLine, hintLine, isFullRack, judgeWord, scoredLine } from "./scoring.js";

export function newRound(seed) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    screen: "howto", // "howto" | "playing" | "ended"
    tiles: dealRack(rng),
    placed: [], // tile ids, in the order the player placed them
    usedWords: new Set(),
    played: [], // { word, points } in play order
    score: 0,
    feedback: "Build a word from your tiles.",
    feedbackKind: "", // "" | "good" | "bad" | "mutation"
    lastMutation: null,
    won: false,
  };
}

export function startRound(state) {
  state.screen = "playing";
  state.feedback = "Build a word from your tiles. Three letters or more.";
  state.feedbackKind = "";
  return state;
}

export function currentWord(state) {
  return state.placed.map((id) => state.tiles.find((t) => t.id === id).letter).join("");
}

export function wordsLeft(state) {
  return WORDS_PER_ROUND - state.played.length;
}

// Place the first unused tile showing this letter, if one is free.
export function placeLetter(state, letter) {
  const tile = state.tiles.find((t) => t.letter === letter && !state.placed.includes(t.id));
  if (!tile) {
    state.feedback = `No free ${letter} tile on your rack.`;
    state.feedbackKind = "bad";
    return state;
  }
  state.placed.push(tile.id);
  state.feedback = `${currentWord(state)} — Enter plays it, Backspace takes a letter back.`;
  state.feedbackKind = "";
  return state;
}

export function placeTile(state, tileId) {
  if (state.placed.includes(tileId)) {
    state.feedback = "That tile is already in your word — click its letter above to take it back.";
    state.feedbackKind = "bad";
    return state;
  }
  state.placed.push(tileId);
  state.feedback = `${currentWord(state)} — Enter plays it, click a placed letter to take it back.`;
  state.feedbackKind = "";
  return state;
}

export function removePlaced(state, position) {
  state.placed.splice(position, 1);
  state.feedback = state.placed.length ? `${currentWord(state)} — keep building.` : "Build a word from your tiles.";
  state.feedbackKind = "";
  return state;
}

export function clearPlaced(state) {
  state.placed = [];
  state.feedback = "Cleared. Build a word from your tiles.";
  state.feedbackKind = "";
  return state;
}

export function shuffleRack(state) {
  state.tiles = shuffleTiles(state.tiles, state.rng);
  state.feedback = "Rack shuffled. The letters are the same, the order is new.";
  state.feedbackKind = "";
  return state;
}

export function takeHint(state) {
  const word = hintWord(state.tiles, state.usedWords);
  if (word) state.score = Math.max(0, state.score - HINT_COST);
  state.feedback = hintLine(word);
  state.feedbackKind = word ? "mutation" : "bad";
  return state;
}

// Play the word on the board: score it, mutate its first tile, rescue the
// rack if it holds nothing playable, and end the round when it is decided.
export function playWord(state) {
  const word = currentWord(state);
  const verdict = judgeWord(word, state.tiles, state.usedWords);
  if (!verdict.ok) {
    state.feedback = verdict.reason;
    state.feedbackKind = "bad";
    return state;
  }
  const firstTileId = state.placed[0];
  const fullRack = isFullRack(word, state.tiles);
  state.score += verdict.points;
  state.usedWords.add(word);
  state.played.push({ word, points: verdict.points });
  state.placed = [];
  for (const tile of state.tiles) tile.mutatedFrom = null;
  const mutation = mutateTile(state.tiles, firstTileId, state.rng);
  const rescue = rescueRack(state.tiles, state.usedWords, state.rng);
  state.lastMutation = rescue || mutation;
  state.feedback = scoredLine(word, verdict.points, state.lastMutation, fullRack);
  state.feedbackKind = "good";
  if (state.score >= TARGET_SCORE || wordsLeft(state) === 0) {
    state.won = state.score >= TARGET_SCORE;
    state.screen = "ended";
    state.feedback = endLine(state.won, state.score, state.played.length);
    state.feedbackKind = state.won ? "good" : "bad";
  }
  return state;
}

export function playAgain(state) {
  return startRound(newRound(state.seed + 1));
}
