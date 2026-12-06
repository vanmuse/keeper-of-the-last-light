// input.js — mouse and keyboard, the two ways to play.
//
// Mouse: hover a hotspot to read its label, click to use it; click an
// inventory slot to select an object, then click a hotspot to use the
// object on it; click the dialogue bar to advance a line; click a
// choice button to answer. Keyboard: 1-9 select a visible hotspot,
// Tab cycles them, Enter/Space uses the selected one, 1-6 in the strip
// select inventory items (with Shift), Esc clears a selection, R
// restarts after winning. The canvas always shows what the keys do:
// the selected hotspot gets the amber ring.

import { advanceDialogue, chooseDialogue } from './dialogue.js';
import { choiceButtons, inventorySlots } from './paint.js';
import { hotspotAt, hotspotsForScene } from './world.js';

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

export function bindInput(canvas, state, hooks) {
  const { onUseHotspot, onAdvance } = hooks;

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(canvas, event);
    state.hoverHotspot = null;
    state.hoverChoice = null;
    if (state.screen !== 'play') return;
    if (p.y >= 640 && p.y < 720) return;
    if (p.y >= 720) return;
    const choice = choiceButtons(state).find(
      (b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h,
    );
    if (choice) {
      state.hoverChoice = choice.index;
      canvas.style.cursor = 'pointer';
      return;
    }
    const h = hotspotAt(state, p.x, p.y);
    if (h) {
      state.hoverHotspot = h.id;
      canvas.style.cursor = 'pointer';
    } else {
      canvas.style.cursor = 'default';
    }
  });

  canvas.addEventListener('click', (event) => {
    state.audio.ensure();
    state.audio.startAmbience();
    const p = canvasPoint(canvas, event);
    if (state.screen === 'title') {
      state.screen = 'play';
      state.startedAt = state.timeMs;
      state.audio.click();
      return;
    }
    if (state.screen === 'win') {
      advanceDialogue(state);
      return;
    }
    // Dialogue choices first.
    if (state.dialogue && state.dialogue.choices) {
      const choice = choiceButtons(state).find(
        (b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h,
      );
      if (choice) {
        state.audio.click();
        chooseDialogue(state, choice.index);
        return;
      }
    }
    // Dialogue bar: advance the line.
    if (p.y >= 640 && p.y < 720) {
      if (state.dialogue) {
        state.audio.click();
        advanceDialogue(state);
      }
      return;
    }
    // Inventory strip: select an object.
    if (p.y >= 720) {
      for (const slot of inventorySlots(state)) {
        if (p.x >= slot.x && p.x <= slot.x + slot.w && p.y >= slot.y && p.y <= slot.y + slot.h) {
          state.selectedItem = state.selectedItem === slot.item.id ? null : slot.item.id;
          state.audio.click();
          return;
        }
      }
      return;
    }
    // A hotspot in the scene.
    const h = hotspotAt(state, p.x, p.y);
    if (h) {
      state.steps += 1;
      state.selectedHotspot = h.id;
      state.audio.click();
      onUseHotspot(h);
      return;
    }
    // Clicking empty scene space dismisses a selection.
    state.selectedItem = null;
    state.selectedHotspot = null;
  });

  window.addEventListener('keydown', (event) => {
    if (state.screen === 'title') {
      if (event.key === 'Enter' || event.key === ' ') {
        state.screen = 'play';
        state.startedAt = state.timeMs;
      }
      return;
    }
    if (state.screen === 'win') {
      if (event.key === 'r' || event.key === 'R') hooks.onRestart();
      if (event.key === 'Enter' || event.key === ' ') advanceDialogue(state);
      return;
    }
    if (event.key === 'Escape') {
      state.selectedItem = null;
      state.selectedHotspot = null;
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (state.dialogue) {
        advanceDialogue(state);
        return;
      }
      const h = hotspotsForScene(state).find((x) => x.id === state.selectedHotspot);
      if (h) {
        state.steps += 1;
        onUseHotspot(h);
      }
      return;
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      const list = hotspotsForScene(state);
      if (list.length === 0) return;
      const i = list.findIndex((x) => x.id === state.selectedHotspot);
      const next = list[(i + 1) % list.length];
      state.selectedHotspot = next.id;
      state.hoverHotspot = next.id;
      return;
    }
    // Number keys 1-9: pick a visible hotspot by order.
    if (/^[1-9]$/.test(event.key)) {
      const list = hotspotsForScene(state);
      const h = list[Number(event.key) - 1];
      if (h) {
        state.selectedHotspot = h.id;
        state.hoverHotspot = h.id;
      }
      return;
    }
    // Shift+1..6: select an inventory item.
    if (event.shiftKey && /^[1-6]$/.test(event.key)) {
      const item = state.inventory[Number(event.key) - 1];
      if (item) state.selectedItem = item.id;
    }
    if (typeof onAdvance === 'function') onAdvance(event);
  });
}
