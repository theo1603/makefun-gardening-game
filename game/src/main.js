// Sunpetal Acres — boot and main loop. Wires the canvas, the state, the input
// and the renderer together, and honours ?shot=<name>&seed=<n> for the entry's
// screenshots (a fixed scene, then window.__shotReady = true).

import { createGame } from './state.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';
import { Sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sfx = new Sfx();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? '1') || 1;

let game;
const ui = {
  screen: 'title',
  mouse: null,
  hover: null,
  hoverTool: null,
  watering: false,
  toast: null,
  toastAt: 0,
};

function restart() {
  // Mutate the same object the input handlers close over, so a new year
  // starts without rewiring anything.
  const fresh = createGame(seed);
  for (const k of Object.keys(fresh)) game[k] = fresh[k];
  ui.screen = 'title';
}

if (shotName) {
  // A screenshot scene: skip the title screen, build the fixed garden.
  const staged = applyShot(shotName, seed);
  if (staged) {
    game = staged;
    ui.screen = 'play';
  } else {
    game = createGame(seed);
  }
} else {
  game = createGame(seed);
}

attachInput(canvas, game, ui, sfx, restart);

let last = performance.now();
function frame(now) {
  const t = now;
  game.messageAge += now - last;
  last = now;
  render(ctx, game, ui, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Debug handle for play-testing (read-only state inspection).
window.__sunpetal = { get game() { return game; }, ui };
if (shotName) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    window.__shotReady = true;
  }));
}

window.addEventListener('error', (e) => {
  const el = document.getElementById('load-error');
  if (el) el.textContent = `error: ${e.message}`;
});
