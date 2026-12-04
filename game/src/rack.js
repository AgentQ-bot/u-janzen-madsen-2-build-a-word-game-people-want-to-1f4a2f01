// The tile rack: dealing an opening rack from a seed word, mutating one
// tile after each played word, and checking that a playable word remains.

import { SEED_RACKS, WORD_BANK } from "./wordbank.js";

// Letters a mutation can land on, weighted toward the letters words use most.
const MUTATION_POOL = "ETAOINSHRDLUETAOINSHRDLUCMFWYPVBGKETAOINSHRDLUCMFWYPVBGKQXJZ";
const VOWELS = "AEIOU";

// A small deterministic generator so a ?seed= link deals the same rack.
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleTiles(tiles, rng) {
  const order = tiles.slice();
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

// Deal a fresh rack: the letters of one seed word, shuffled into tiles.
export function dealRack(rng) {
  const seedWord = SEED_RACKS[Math.floor(rng() * SEED_RACKS.length)];
  const tiles = [...seedWord].map((letter, index) => ({ id: index, letter, mutatedFrom: null }));
  return shuffleTiles(tiles, rng);
}

export function rackLetters(tiles) {
  return tiles.map((tile) => tile.letter);
}

function letterCounts(letters) {
  const counts = {};
  for (const letter of letters) counts[letter] = (counts[letter] || 0) + 1;
  return counts;
}

// Can this word be built from these letters, each letter used once?
export function canBuild(word, letters) {
  const counts = letterCounts(letters);
  for (const letter of word) {
    if (!counts[letter]) return false;
    counts[letter] -= 1;
  }
  return true;
}

// Every bank word the rack can still build that has not been played yet.
export function playableWords(tiles, usedWords) {
  const letters = rackLetters(tiles);
  const found = [];
  for (const word of WORD_BANK) {
    if (!usedWords.has(word) && canBuild(word, letters)) found.push(word);
  }
  return found;
}

// The hint word: the longest playable word, ties broken alphabetically.
export function hintWord(tiles, usedWords) {
  const found = playableWords(tiles, usedWords);
  if (found.length === 0) return null;
  found.sort((a, b) => b.length - a.length || (a < b ? -1 : 1));
  return found[0];
}

function randomMutationLetter(rng, avoid) {
  let letter = avoid;
  while (letter === avoid) {
    letter = MUTATION_POOL[Math.floor(rng() * MUTATION_POOL.length)];
  }
  return letter;
}

// Mutate one tile in place and report what changed for the feedback line.
export function mutateTile(tiles, tileId, rng) {
  const tile = tiles.find((t) => t.id === tileId);
  if (!tile) return null;
  const before = tile.letter;
  tile.letter = randomMutationLetter(rng, before);
  tile.mutatedFrom = before;
  return { tileId, before, after: tile.letter };
}

// If the rack holds no playable word, mutate tiles until one exists again.
// Tries vowels first, then letters from a fresh seed word, so it always ends.
export function rescueRack(tiles, usedWords, rng) {
  if (playableWords(tiles, usedWords).length > 0) return null;
  for (const vowel of VOWELS) {
    for (const tile of tiles) {
      const before = tile.letter;
      tile.letter = vowel;
      if (playableWords(tiles, usedWords).length > 0) {
        tile.mutatedFrom = before;
        return { tileId: tile.id, before, after: vowel };
      }
      tile.letter = before;
    }
  }
  const seedWord = SEED_RACKS[Math.floor(rng() * SEED_RACKS.length)];
  tiles.forEach((tile, index) => {
    tile.mutatedFrom = tile.letter;
    tile.letter = seedWord[index];
  });
  return { tileId: tiles[0].id, before: tiles[0].mutatedFrom, after: tiles[0].letter, wholeRack: true };
}
