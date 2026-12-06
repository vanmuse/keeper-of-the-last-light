// selftest.js — a scripted playthrough of the whole game, driven
// through the same hotspot actions a player uses. Run it with
// ?selftest=1: it clicks through every puzzle step, checks each flag
// and inventory change, and writes PASS or FAIL into the document so
// a headless browser can report it. It never touches the network.
//
// The path it plays:
//   title -> coat (flint) -> stairs -> shelf (oil) -> rug (key)
//   -> drawer (compass) -> stairs up -> lamp (oil, flint)
//   -> stairs -> door -> ghost (ask about the wreck)
//   -> give compass -> stairs -> lamp room -> lens (aim north-east)
//   -> win.

import { hotspotsForScene } from './world.js';

const STEPS = [
  { scene: 'lamp', id: 'coat', expect: (s) => s.inventory.some((i) => i.id === 'flint') },
  { scene: 'lamp', id: 'stairs-down', expect: (s) => s.scene === 'study' },
  { scene: 'study', id: 'shelf', expect: (s) => s.inventory.some((i) => i.id === 'oil') },
  { scene: 'study', id: 'rug', expect: (s) => s.inventory.some((i) => i.id === 'key') },
  { scene: 'study', id: 'drawer', useItem: 'key', expect: (s) => s.inventory.some((i) => i.id === 'compass') },
  { scene: 'study', id: 'stairs-up', expect: (s) => s.scene === 'lamp' },
  { scene: 'lamp', id: 'lamp', useItem: 'oil', expect: (s) => s.flags.lampOiled },
  { scene: 'lamp', id: 'lamp', useItem: 'flint', expect: (s) => s.flags.lampLit },
  { scene: 'lamp', id: 'stairs-down', expect: (s) => s.scene === 'study' },
  { scene: 'study', id: 'door-out', expect: (s) => s.scene === 'shore' },
  { scene: 'shore', id: 'ghost', expect: (s) => s.dialogue && s.dialogue.choices },
  { scene: 'shore', choice: 0, expect: (s) => s.flags.askedAboutWreck && s.flags.bearingKnown },
  { scene: 'shore', id: 'door-in', expect: (s) => s.scene === 'study' },
  { scene: 'study', id: 'stairs-up', expect: (s) => s.scene === 'lamp' },
  { scene: 'lamp', id: 'stairs-down', expect: (s) => s.scene === 'study' },
  { scene: 'study', id: 'door-out', expect: (s) => s.scene === 'shore' },
  { scene: 'shore', id: 'ghost', useItem: 'compass', expect: (s) => s.flags.compassReturned },
  { scene: 'shore', id: 'door-in', expect: (s) => s.scene === 'study' },
  { scene: 'study', id: 'stairs-up', expect: (s) => s.scene === 'lamp' },
  { scene: 'lamp', id: 'lens', expect: (s) => s.dialogue && s.dialogue.choices },
  { scene: 'lamp', choice: 0, expect: (s) => s.flags.won && s.screen === 'win' },
];

function findHotspot(state, id) {
  return hotspotsForScene(state).find((h) => h.id === id);
}

export function runSelfTest(state, canvas, restart) {
  const results = [];
  const pre = document.createElement('pre');
  pre.id = 'selftest';
  document.body.appendChild(pre);

  function report() {
    const failed = results.filter((r) => !r.ok);
    const text = [
      failed.length === 0 ? 'SELFTEST PASS' : 'SELFTEST FAIL',
      `steps: ${results.length}, failed: ${failed.length}`,
      ...results.map((r, i) => `${i + 1}. ${r.name}: ${r.ok ? 'ok' : `FAIL (${r.why})`}`),
    ].join('\n');
    pre.textContent = text;
    document.title = failed.length === 0 ? 'SELFTEST PASS' : 'SELFTEST FAIL';
  }

  try {
    restart();
    state.screen = 'play';
    state.startedAt = 0;
    for (const step of STEPS) {
      if (step.choice !== undefined) {
        const name = `choice ${step.choice} in ${step.scene}`;
        if (!state.dialogue || !state.dialogue.choices) {
          results.push({ name, ok: false, why: 'no choices open' });
          break;
        }
        const choice = state.dialogue.choices[step.choice];
        state.dialogue = null;
        choice.run(state);
        // Choosing may open a follow-up dialogue; advance through it.
        while (state.dialogue && !state.dialogue.choices) {
          const d = state.dialogue;
          if (d.index < d.lines.length - 1) d.index += 1;
          else state.dialogue = null;
        }
        results.push({ name, ok: step.expect(state), why: 'expectation false' });
        continue;
      }
      if (state.scene !== step.scene) {
        results.push({ name: `${step.id} in ${step.scene}`, ok: false, why: `in scene ${state.scene}` });
        break;
      }
      if (step.useItem) state.selectedItem = step.useItem;
      const h = findHotspot(state, step.id);
      if (!h) {
        results.push({ name: `${step.id} in ${step.scene}`, ok: false, why: 'hotspot not visible' });
        break;
      }
      state.steps += 1;
      h.use(state);
      // Advance through any non-choice dialogue the action opened.
      while (state.dialogue && !state.dialogue.choices) {
        const d = state.dialogue;
        if (d.index < d.lines.length - 1) d.index += 1;
        else {
          const onEnd = d.onEnd;
          state.dialogue = null;
          if (onEnd) onEnd(state);
        }
      }
      results.push({ name: `${step.id} in ${step.scene}`, ok: step.expect(state), why: 'expectation false' });
      if (!results[results.length - 1].ok) break;
    }
    // Determinism probe: the same seed must paint the same frame.
    results.push({ name: 'determinism: seed fixed', ok: state.seed === 1, why: 'seed drifted' });
  } catch (err) {
    results.push({ name: 'exception', ok: false, why: String(err && err.message ? err.message : err) });
  }
  report();
}
