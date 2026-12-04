// Input: keyboard letters, tile clicks, and buttons, translated into
// state moves. Every move re-renders so feedback is immediate.

import { clearPlaced, placeLetter, placeTile, playWord, removePlaced, shuffleRack, takeHint } from "./game-state.js";

export function bindInput(getState, setState, draw) {
  const act = (move) => {
    const state = getState();
    if (state.screen !== "playing") return;
    setState(move(state));
    draw();
  };

  document.addEventListener("keydown", (event) => {
    const state = getState();
    if (state.screen !== "playing") return;
    if (/^[a-zA-Z]$/.test(event.key)) {
      act((s) => placeLetter(s, event.key.toUpperCase()));
    } else if (/^[1-7]$/.test(event.key)) {
      const position = Number(event.key) - 1;
      act((s) => (s.tiles[position] ? placeTile(s, s.tiles[position].id) : s));
    } else if (event.key === "Backspace") {
      event.preventDefault();
      act((s) => (s.placed.length ? removePlaced(s, s.placed.length - 1) : s));
    } else if (event.key === "Enter") {
      event.preventDefault();
      act(playWord);
    } else if (event.key === "Escape") {
      act(clearPlaced);
    }
  });

  document.getElementById("rack").addEventListener("click", (event) => {
    const tileId = event.target.closest("[data-tile-id]")?.dataset.tileId;
    if (tileId !== undefined) act((s) => placeTile(s, Number(tileId)));
  });

  document.getElementById("current-word").addEventListener("click", (event) => {
    const position = event.target.closest("[data-position]")?.dataset.position;
    if (position !== undefined) act((s) => removePlaced(s, Number(position)));
  });

  // Blur after a click so a later Enter keypress cannot re-fire the button.
  const wire = (id, move) => document.getElementById(id).addEventListener("click", (event) => {
    act(move);
    event.currentTarget.blur();
  });
  wire("btn-play", playWord);
  wire("btn-clear", clearPlaced);
  wire("btn-shuffle", shuffleRack);
  wire("btn-hint", takeHint);
}
