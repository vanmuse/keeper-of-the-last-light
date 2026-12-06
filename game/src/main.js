// main.js — the bootstrap: canvas, clock, loop, and the two test hooks.
//
// The game runs on one canvas at 1280x800. The loop is a plain
// requestAnimationFrame; animation time comes from a seeded clock so
// screenshots are reproducible: ?shot=<name>&seed=<n> freezes the game
// in a chosen state, and ?selftest=1 plays the whole game through the
// real click handlers and reports PASS or FAIL into the document.

import { createAudio } from './audio.js';
import { startDialogue, LINES } from './dialogue.js';
import { bindInput } from './input.js';
import { H, W, paint } from './paint.js';
import { applyShot } from './shots.js';
import { runSelfTest } from './selftest.js';
import { freshState, hotspotsForScene } from './world.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed') || '1');
const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : 1;

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');

const audio = createAudio();
const state = freshState(audio);
state.seed = seed;

let lastNow = 0;
let frozenT = null;

// A frozen clock for screenshots: ?t=<ms> holds animation still.
if (params.has('t')) {
  const t = Number(params.get('t'));
  if (Number.isFinite(t)) frozenT = t;
}

function restart() {
  const next = freshState(audio);
  next.seed = seed;
  Object.keys(state).forEach((k) => delete state[k]);
  Object.assign(state, next);
}

bindInput(canvas, state, {
  onUseHotspot(h) {
    h.use(state);
  },
  onRestart: restart,
  onAdvance() {},
});

// Opening lines, spoken once the player begins.
let introShown = false;
function maybeIntro() {
  if (introShown || state.screen !== 'play') return;
  introShown = true;
  startDialogue(state, 'mara', LINES.intro);
}

function frame(now) {
  if (frozenT !== null) {
    state.timeMs = frozenT;
  } else {
    if (!lastNow) lastNow = now;
    state.timeMs += now - lastNow;
    lastNow = now;
  }
  maybeIntro();
  const hotspots = state.screen === 'play' ? hotspotsForScene(state) : [];
  paint(ctx, state, hotspots, state.timeMs);
  requestAnimationFrame(frame);
}

// Screenshot states set the game up before the first frame.
const shot = params.get('shot');
if (shot) {
  applyShot(state, shot);
  state.screen = 'play';
  if (shot === 'end') state.screen = 'win';
  introShown = true;
  frozenT = frozenT === null ? 1200 : frozenT;
  state.timeMs = frozenT;
  const hotspots = hotspotsForScene(state);
  paint(ctx, state, hotspots, state.timeMs);
} else if (params.get('selftest') === '1') {
  runSelfTest(state, canvas, restart);
} else {
  requestAnimationFrame(frame);
}

// Exposed for debugging and for the play-test harness: the live state.
window.__keeper = { state, restart };
