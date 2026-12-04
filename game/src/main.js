// TileShift entry point: read the seed, hold the round state, wire the
// screen buttons, and draw the first frame.

import { newRound, playAgain, startRound } from "./game-state.js";
import { bindInput } from "./input.js";
import { render } from "./render.js";

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get("seed"));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : (Date.now() % 100000) + 1;

let state = newRound(seed);
let helpOpen = false;

function draw() {
  render(state, helpOpen);
}

bindInput(
  () => state,
  (next) => { state = next; },
  draw,
);

document.getElementById("btn-start").addEventListener("click", (event) => {
  helpOpen = false;
  if (state.screen === "howto") state = startRound(state);
  draw();
  event.currentTarget.blur();
});

document.getElementById("btn-help").addEventListener("click", (event) => {
  helpOpen = !helpOpen;
  draw();
  event.currentTarget.blur();
});

document.getElementById("btn-again").addEventListener("click", (event) => {
  helpOpen = false;
  state = playAgain(state);
  draw();
  event.currentTarget.blur();
});

// Exposed for scripted play-tests: read the live state without touching it.
window.__tileshift = {
  seed,
  get state() { return state; },
};

draw();
