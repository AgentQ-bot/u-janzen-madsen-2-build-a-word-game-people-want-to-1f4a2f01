// Scoring and verdicts: what a word is worth, and the exact reason a
// word is accepted or turned away, so every guess gets clear feedback.

import { isBankWord } from "./wordbank.js";
import { canBuild, rackLetters } from "./rack.js";

export const TARGET_SCORE = 55;
export const WORDS_PER_ROUND = 10;
export const MIN_WORD_LENGTH = 3;
export const HINT_COST = 3;

const POINTS_BY_LENGTH = { 3: 3, 4: 6, 5: 10, 6: 15, 7: 24 };

export function pointsFor(word) {
  return POINTS_BY_LENGTH[word.length] || 0;
}

export function isFullRack(word, tiles) {
  return word.length === tiles.length;
}

// Judge one submitted word against the rack and the words already played.
// Returns { ok, points } or { ok: false, reason } with a player-facing line.
export function judgeWord(word, tiles, usedWords) {
  if (word.length < MIN_WORD_LENGTH) {
    return { ok: false, reason: `Too short — a word needs at least ${MIN_WORD_LENGTH} letters.` };
  }
  const missing = firstMissingLetter(word, tiles);
  if (missing) {
    return { ok: false, reason: `The letter ${missing} is not on your rack.` };
  }
  if (usedWords.has(word)) {
    return { ok: false, reason: `${word} has already been played this round.` };
  }
  if (!isBankWord(word)) {
    return { ok: false, reason: `${word} is not in the word bank — try another word.` };
  }
  return { ok: true, points: pointsFor(word) };
}

function firstMissingLetter(word, tiles) {
  const letters = rackLetters(tiles);
  if (canBuild(word, letters)) return null;
  const counts = {};
  for (const letter of letters) counts[letter] = (counts[letter] || 0) + 1;
  for (const letter of word) {
    if (!counts[letter]) return letter;
    counts[letter] -= 1;
  }
  return null;
}

// The line shown after a word scores, naming the mutation it caused.
export function scoredLine(word, points, mutation, fullRack) {
  const head = fullRack ? `FULL RACK! ${word} scores ${points}.` : `${word} scores ${points}.`;
  if (!mutation) return head;
  if (mutation.wholeRack) return `${head} The rack held no playable word, so every tile mutated.`;
  return `${head} Tile mutated: ${mutation.before} → ${mutation.after}.`;
}

export function hintLine(word) {
  if (!word) return "No hint available — the rack is being rescued.";
  return `Hint (−${HINT_COST}): a ${word.length}-letter word starting with ${word[0]} is playable.`;
}

export function endLine(won, score, wordsPlayed) {
  if (won && wordsPlayed < WORDS_PER_ROUND) {
    const spare = WORDS_PER_ROUND - wordsPlayed;
    return `Target smashed with ${spare} word${spare === 1 ? "" : "s"} to spare — ${score} points.`;
  }
  if (won) return `You reached the target on your last word — ${score} points.`;
  return `Out of words at ${score} points, ${TARGET_SCORE - score} short of the target.`;
}
