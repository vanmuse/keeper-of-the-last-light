// shots.js — deterministic screenshot states.
//
// ?shot=<name>&seed=<n> puts the game in a fixed, fully-played state
// before the first frame, so a screenshot is a real render of the
// game's own code, reproducible byte-for-byte at the same seed and t.
// Each shot shows the whole point-and-click contract at a glance:
// a painted scene with a character, three or more usable hotspots,
// a dialogue line, and an inventory strip holding at least two objects.

import { addItem, startDialogue, LINES } from './dialogue.js';

export const SHOTS = {
  // The cover: the Lamp Room, lamp dark, Mara by the lamp.
  start(state) {
    state.scene = 'lamp';
    startDialogue(state, 'mara', LINES.intro);
    state.selectedHotspot = 'lamp';
    state.hoverHotspot = 'lamp';
  },
  // Mid-game: the Shore, lamp lit, the ghost waiting, satchel full.
  play(state) {
    state.scene = 'shore';
    state.flags.lampLit = true;
    state.flags.lampOiled = true;
    state.flags.flintTaken = true;
    state.flags.oilTaken = true;
    state.flags.ghostMet = true;
    addItem(state, 'oil');
    addItem(state, 'flint');
    addItem(state, 'compass');
    startDialogue(state, 'elias', [
      'My compass. It is in your study drawer — I can feel it ticking through the walls.',
      'Bring it to me, and I will tell you true where my ship lies.',
    ]);
    state.selectedHotspot = 'ghost';
    state.hoverHotspot = 'ghost';
  },
  // The puzzle: the Study, drawer open, the compass found.
  puzzle(state) {
    state.scene = 'study';
    state.flags.oilTaken = true;
    state.flags.keyTaken = true;
    state.flags.drawerOpen = true;
    state.flags.compassTaken = true;
    state.flags.logRead = true;
    addItem(state, 'oil');
    addItem(state, 'flint');
    addItem(state, 'compass');
    startDialogue(state, 'mara', LINES.drawerOpen);
    state.selectedHotspot = 'drawer';
    state.hoverHotspot = 'drawer';
  },
  // The ending: dawn, the beam on the wreck, Elias sailing home.
  end(state) {
    state.scene = 'shore';
    state.flags.lampLit = true;
    state.flags.lampOiled = true;
    state.flags.ghostMet = true;
    state.flags.askedAboutWreck = true;
    state.flags.bearingKnown = true;
    state.flags.compassReturned = true;
    state.flags.won = true;
    state.startedAt = 0;
    state.wonAt = 1000 * 60 * 6;
    state.steps = 24;
    addItem(state, 'oil');
    addItem(state, 'flint');
    startDialogue(state, 'narrator', [
      'The beam finds the wreck. Elias stands in his boat, no longer drowning.',
      'Dawn breaks over the drowned coast. For the first time in years, Mara lights the lamp for the living — not the dead.',
    ]);
  },
};

export function applyShot(state, name) {
  const fn = SHOTS[name];
  if (!fn) return false;
  fn(state);
  return true;
}
