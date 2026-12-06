// paint.js — every pixel of the game is painted here, in code.
//
// The look: a storybook oil painting. Storm teal against lamp amber,
// soft brush dabs instead of flat fills, a vignette, and seeded grain.
// No image files: the painter draws the scene, the characters, the
// hotspots, the dialogue bar and the inventory strip on one canvas.
//
// Canvas space is 1280x800: scene 0..640, dialogue bar 640..720,
// inventory strip 720..800. Hotspot coordinates in world.js are in
// this same scene space.

import { hash01, wobble } from './random.js';
import { SPEAKERS } from './dialogue.js';

export const W = 1280;
export const H = 800;
export const SCENE_H = 640;

const TEAL_DARK = '#0b2027';
const TEAL = '#12333f';
const TEAL_LIGHT = '#1e4a5a';
const AMBER = '#ffb347';
const AMBER_SOFT = '#ffd9a0';
const CREAM = '#e8e2d4';
const GHOST = '#bfe8ff';
const INK = '#0a1418';

// Soft elliptical brush dab: the basic unit of the painted look.
function dab(ctx, x, y, rx, ry, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function grain(ctx, seed, t) {
  ctx.save();
  for (let i = 0; i < 260; i++) {
    const x = hash01(seed * 1000 + i * 7) * W;
    const y = hash01(seed * 1000 + i * 13 + 5) * SCENE_H;
    const a = 0.02 + hash01(i * 31) * 0.05;
    ctx.globalAlpha = a;
    ctx.fillStyle = hash01(i * 17) > 0.5 ? '#ffffff' : '#000000';
    ctx.fillRect(x, y, 1.6, 1.6);
  }
  ctx.restore();
  void t;
}

function vignette(ctx) {
  const g = ctx.createRadialGradient(640, 320, 260, 640, 320, 780);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, SCENE_H);
}

function rain(ctx, seed, t) {
  ctx.save();
  ctx.strokeStyle = 'rgba(191,232,255,0.28)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 70; i++) {
    const x = (hash01(seed * 91 + i * 3) * (W + 120) + t * 0.12 * (0.5 + hash01(i))) % (W + 120) - 60;
    const y = (hash01(seed * 57 + i * 11) * SCENE_H + t * 0.55 * (0.6 + hash01(i * 5))) % SCENE_H;
    const len = 10 + hash01(i * 7) * 14;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 5, y + len);
    ctx.stroke();
  }
  ctx.restore();
}

function sky(ctx, seed, lit) {
  const g = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  if (lit) {
    g.addColorStop(0, '#2c4a63');
    g.addColorStop(0.55, '#16324f');
    g.addColorStop(1, '#0b2027');
  } else {
    g.addColorStop(0, '#16283a');
    g.addColorStop(0.6, '#0d1f2a');
    g.addColorStop(1, '#08161d');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, SCENE_H);
  // Painted clouds: slow translucent dabs.
  for (let i = 0; i < 14; i++) {
    const x = hash01(seed * 31 + i * 3) * W;
    const y = 40 + hash01(seed * 17 + i * 7) * 180;
    dab(ctx, x, y, 90 + hash01(i) * 120, 18 + hash01(i * 3) * 22, '#274b5e', 0.25);
  }
  // A pale moon, half hidden.
  dab(ctx, 1080, 90, 46, 46, '#e8e2d4', 0.85);
  dab(ctx, 1092, 82, 40, 40, '#16283a', 0.55);
}

function sea(ctx, seed, t, lit) {
  const baseY = 470;
  const g = ctx.createLinearGradient(0, baseY, 0, SCENE_H);
  g.addColorStop(0, lit ? '#1d4b5e' : '#102e3a');
  g.addColorStop(1, '#08161d');
  ctx.fillStyle = g;
  ctx.fillRect(0, baseY, W, SCENE_H - baseY);
  // Wave ridges, wobbling with the seeded clock.
  ctx.save();
  for (let row = 0; row < 5; row++) {
    const y = baseY + 14 + row * 32;
    ctx.strokeStyle = `rgba(191,232,255,${0.16 - row * 0.02})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const yy = y + wobble(seed + row, x * 0.01 + t * 0.0004) * 7;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.restore();
  // Whitecaps: short bright strokes.
  ctx.save();
  ctx.strokeStyle = 'rgba(232,226,212,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const x = hash01(seed * 7 + i * 13) * W;
    const y = baseY + 10 + hash01(seed * 3 + i * 29) * 150;
    const w = 14 + hash01(i * 11) * 30;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y + wobble(seed, i) * 3);
    ctx.stroke();
  }
  ctx.restore();
}

// The lighthouse tower, seen from the shore: the game's silhouette.
function lighthouseTower(ctx, x, baseY, h, lit, t) {
  ctx.save();
  // Tower body, slightly tapered, stone bands.
  ctx.fillStyle = '#1a2f3a';
  ctx.beginPath();
  ctx.moveTo(x - 34, baseY);
  ctx.lineTo(x - 22, baseY - h);
  ctx.lineTo(x + 22, baseY - h);
  ctx.lineTo(x + 34, baseY);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    dab(ctx, x, baseY - 20 - i * (h / 6.4), 30 - i * 2, 8, '#243d4a', 0.5);
  }
  // Gallery + lamp room.
  ctx.fillStyle = '#0d1f2a';
  ctx.fillRect(x - 30, baseY - h - 26, 60, 26);
  const glow = lit ? 1 : 0.25;
  ctx.fillStyle = lit ? AMBER : '#3a4a55';
  ctx.beginPath();
  ctx.arc(x, baseY - h - 44, 16, 0, Math.PI * 2);
  ctx.fill();
  // Beam, sweeping slowly when lit.
  if (lit) {
    const sway = Math.sin(t * 0.0004) * 0.35;
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.translate(x, baseY - h - 44);
    ctx.rotate(-0.5 + sway);
    const bg = ctx.createLinearGradient(0, 0, 700, 0);
    bg.addColorStop(0, 'rgba(255,179,71,0.85)');
    bg.addColorStop(1, 'rgba(255,179,71,0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(700, -70);
    ctx.lineTo(700, 70);
    ctx.lineTo(0, 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    dab(ctx, x, baseY - h - 44, 60, 60, AMBER, 0.35 * glow);
  }
  ctx.restore();
}

// Mara, the keeper: oilskin coat, hood, lantern. Reads by silhouette.
function paintMara(ctx, x, y, scale, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const sway = Math.sin(t * 0.0012) * 2;
  // Coat: a long bell shape, mustard-oilskin.
  ctx.fillStyle = '#8a6d2f';
  ctx.beginPath();
  ctx.moveTo(-26, 0);
  ctx.quadraticCurveTo(-30 + sway, -70, -12, -96);
  ctx.lineTo(12, -96);
  ctx.quadraticCurveTo(30 + sway, -70, 26, 0);
  ctx.closePath();
  ctx.fill();
  dab(ctx, 0, -60, 20, 26, '#a5853d', 0.6);
  // Hood + face shadow, a sliver of lamplight on the cheek.
  ctx.fillStyle = '#6b5322';
  ctx.beginPath();
  ctx.arc(0, -106, 17, 0, Math.PI * 2);
  ctx.fill();
  dab(ctx, 5, -104, 7, 9, AMBER_SOFT, 0.8);
  // Arm holding the lantern out.
  ctx.strokeStyle = '#6b5322';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, -78);
  ctx.quadraticCurveTo(30, -66, 38, -48);
  ctx.stroke();
  // The storm lantern, glowing.
  ctx.fillStyle = '#2c2416';
  ctx.fillRect(30, -52, 16, 22);
  dab(ctx, 38, -41, 12, 12, AMBER, 0.95);
  dab(ctx, 38, -41, 30, 30, AMBER, 0.25);
  ctx.restore();
}

// Elias, the drowned sailor: pale, translucent, coat torn by the sea.
function paintElias(ctx, x, y, scale, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.globalAlpha = 0.88;
  const drift = Math.sin(t * 0.0008) * 4;
  // Tattered coat, sea-pale.
  ctx.fillStyle = '#7fa8bd';
  ctx.beginPath();
  ctx.moveTo(-24 + drift, 0);
  ctx.quadraticCurveTo(-28, -64, -10, -92);
  ctx.lineTo(12, -92);
  ctx.quadraticCurveTo(28, -64, 24 + drift, 0);
  ctx.closePath();
  ctx.fill();
  dab(ctx, 0, -56, 18, 24, '#a8c8d8', 0.55);
  // Torn hem.
  ctx.fillStyle = '#5d8296';
  for (let i = 0; i < 5; i++) {
    const tx = -20 + i * 10;
    ctx.beginPath();
    ctx.moveTo(tx, -4);
    ctx.lineTo(tx + 5, 12 + hash01(i * 7) * 10);
    ctx.lineTo(tx + 10, -4);
    ctx.closePath();
    ctx.fill();
  }
  // Head, pale, eyes like wet stones.
  ctx.fillStyle = '#cfe8f2';
  ctx.beginPath();
  ctx.arc(0, -102, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0d1f2a';
  ctx.beginPath();
  ctx.arc(-6, -104, 2.4, 0, Math.PI * 2);
  ctx.arc(6, -104, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Faint halo of drowned light.
  dab(ctx, 0, -60, 46, 60, GHOST, 0.16);
  ctx.restore();
}

// ---- Scene painters ----

function paintLampRoom(ctx, state, t) {
  const { flags } = state;
  // Stone walls, warm dark.
  const g = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  g.addColorStop(0, '#2a2118');
  g.addColorStop(0.6, '#1d1712');
  g.addColorStop(1, '#120e0a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, SCENE_H);
  for (let i = 0; i < 10; i++) {
    dab(ctx, hash01(i * 13) * W, 60 + hash01(i * 29) * 500, 120, 40, '#33291d', 0.4);
  }
  // Round window: the storm outside.
  ctx.save();
  ctx.beginPath();
  ctx.arc(1050, 150, 84, 0, Math.PI * 2);
  ctx.clip();
  sky(ctx, state.seed + 5, flags.lampLit);
  sea(ctx, state.seed + 6, t, flags.lampLit);
  ctx.restore();
  ctx.strokeStyle = '#4a3a26';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(1050, 150, 84, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(1050 - 84, 150);
  ctx.lineTo(1050 + 84, 150);
  ctx.moveTo(1050, 150 - 84);
  ctx.lineTo(1050, 150 + 84);
  ctx.stroke();
  // Stone floor, with a warm reflection under the lamp.
  ctx.fillStyle = '#241c14';
  ctx.fillRect(0, 560, W, 80);
  dab(ctx, 640, 600, 500, 26, '#2e2418', 0.6);
  if (flags.lampLit) dab(ctx, 640, 600, 260, 30, AMBER, 0.18);
  // A wall candle, left — the room's small second light.
  ctx.fillStyle = '#4a3a26';
  ctx.fillRect(120, 300, 10, 40);
  dab(ctx, 125, 292, 10, 14, AMBER, 0.9);
  dab(ctx, 125, 292, 34, 34, AMBER, 0.2);
  // The great lamp: brass rings and glass, centre stage.
  ctx.save();
  ctx.translate(640, 300);
  ctx.fillStyle = '#3a2f1c';
  ctx.fillRect(-14, 120, 28, 60);
  ctx.fillStyle = '#6b5322';
  ctx.beginPath();
  ctx.ellipse(0, 130, 90, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  // Brass frame.
  ctx.strokeStyle = '#a5853d';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(0, 0, 118, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 92, 0, Math.PI * 2);
  ctx.stroke();
  // Glass + flame.
  if (flags.lampLit) {
    dab(ctx, 0, 0, 86, 86, AMBER, 0.9);
    dab(ctx, 0, 0, 60, 60, '#ffe9b8', 0.95);
    dab(ctx, 0, -6, 26, 34, '#fff6d8', 1);
    dab(ctx, 0, 0, 200, 200, AMBER, 0.22);
    // Beam out of the window.
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.rotate(0.35);
    const bg = ctx.createLinearGradient(0, 0, 500, 0);
    bg.addColorStop(0, 'rgba(255,179,71,0.8)');
    bg.addColorStop(1, 'rgba(255,179,71,0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(40, -26);
    ctx.lineTo(500, -90);
    ctx.lineTo(500, 90);
    ctx.lineTo(40, 26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else {
    dab(ctx, 0, 0, 80, 80, '#5d6b74', 0.55);
    dab(ctx, 0, 0, 40, 40, '#2c3438', 0.8);
  }
  // Lens above the lamp.
  ctx.strokeStyle = flags.lampLit ? AMBER : '#7a6a45';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, -150, 52, 0, Math.PI * 2);
  ctx.stroke();
  dab(ctx, 0, -150, 30, 30, flags.lampLit ? AMBER : '#4a4436', flags.lampLit ? 0.8 : 0.4);
  ctx.restore();
  // The keeper's coat on its hook.
  if (!flags.flintTaken) {
    ctx.save();
    ctx.translate(215, 470);
    ctx.fillStyle = '#6b5322';
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.quadraticCurveTo(-30, -70, -10, -92);
    ctx.lineTo(12, -92);
    ctx.quadraticCurveTo(30, -70, 26, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8a6d2f';
    ctx.beginPath();
    ctx.arc(0, -100, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Stairs down, bottom right.
  ctx.fillStyle = '#33291d';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(1050 + i * 8, 620 - i * 26, 180 - i * 8, 22);
  }
  // Mara stands by the lamp.
  paintMara(ctx, 420, 560, 1.15, t);
}

function paintStudy(ctx, state, t) {
  const { flags } = state;
  const g = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  g.addColorStop(0, '#33261a');
  g.addColorStop(0.6, '#241b12');
  g.addColorStop(1, '#160f09');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, SCENE_H);
  // Rainy window, left.
  ctx.save();
  ctx.beginPath();
  ctx.rect(90, 90, 200, 240);
  ctx.clip();
  sky(ctx, state.seed + 9, flags.lampLit);
  ctx.restore();
  ctx.strokeStyle = '#4a3a26';
  ctx.lineWidth = 8;
  ctx.strokeRect(90, 90, 200, 240);
  ctx.beginPath();
  ctx.moveTo(190, 90);
  ctx.lineTo(190, 330);
  ctx.moveTo(90, 210);
  ctx.lineTo(290, 210);
  ctx.stroke();
  rain(ctx, state.seed + 11, t);
  // Wood floor + rug.
  ctx.fillStyle = '#2a1f14';
  ctx.fillRect(0, 560, W, 80);
  ctx.fillStyle = '#5d2f28';
  ctx.fillRect(480, 530, 320, 100);
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 3;
  ctx.strokeRect(496, 544, 288, 72);
  ctx.strokeStyle = 'rgba(201,168,106,0.6)';
  ctx.beginPath();
  ctx.moveTo(496, 580);
  ctx.lineTo(784, 580);
  ctx.stroke();
  if (!flags.keyTaken) {
    dab(ctx, 640, 580, 10, 6, '#ffd9a0', 0.9);
  }
  // The oil shelf, top left.
  ctx.fillStyle = '#4a3a26';
  ctx.fillRect(120, 300, 220, 16);
  ctx.fillStyle = '#3a2f1c';
  ctx.fillRect(120, 180, 220, 130);
  if (!flags.oilTaken) {
    ctx.fillStyle = '#7a6a45';
    ctx.fillRect(150, 230, 46, 70);
    ctx.fillStyle = '#a5853d';
    ctx.fillRect(168, 214, 10, 18);
    dab(ctx, 173, 265, 16, 20, AMBER, 0.35);
  }
  // Jars that stay on the shelf whatever Mara takes.
  ctx.fillStyle = '#5d4a2f';
  ctx.fillRect(250, 250, 60, 50);
  ctx.fillStyle = '#6b7a5a';
  ctx.beginPath();
  ctx.arc(270, 240, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a5a6b';
  ctx.beginPath();
  ctx.arc(296, 244, 9, 0, Math.PI * 2);
  ctx.fill();
  // The desk with the logbook.
  ctx.fillStyle = '#4a3520';
  ctx.fillRect(380, 380, 240, 20);
  ctx.fillRect(396, 400, 16, 160);
  ctx.fillRect(588, 400, 16, 160);
  ctx.fillStyle = '#e8e2d4';
  ctx.save();
  ctx.translate(470, 360);
  ctx.rotate(-0.06);
  ctx.fillRect(-42, -26, 84, 52);
  ctx.strokeStyle = '#8a7a5a';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-34, -16 + i * 10);
    ctx.lineTo(34, -16 + i * 10);
    ctx.stroke();
  }
  ctx.restore();
  // Candle on the desk.
  dab(ctx, 590, 350, 12, 16, AMBER, 0.9);
  dab(ctx, 590, 350, 30, 30, AMBER, 0.2);
  // The drawer chest, right.
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(880, 360, 200, 140);
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 3;
  ctx.strokeRect(896, 376, 168, 44);
  ctx.strokeRect(896, 436, 168, 44);
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath();
  ctx.arc(980, 398, 6, 0, Math.PI * 2);
  ctx.arc(980, 458, 6, 0, Math.PI * 2);
  ctx.fill();
  if (flags.drawerOpen) {
    ctx.fillStyle = '#241b12';
    ctx.fillRect(896, 376, 168, 44);
    if (!flags.compassTaken) {
      dab(ctx, 980, 398, 18, 18, AMBER, 0.8);
    }
  }
  // Door out, far right.
  ctx.fillStyle = '#2a1f14';
  ctx.fillRect(1090, 300, 130, 260);
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 4;
  ctx.strokeRect(1090, 300, 130, 260);
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath();
  ctx.arc(1202, 440, 6, 0, Math.PI * 2);
  ctx.fill();
  // Stairs up, bottom left.
  ctx.fillStyle = '#33291d';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(90 + i * 6, 620 - i * 24, 150 - i * 6, 20);
  }
  // Mara reads at the desk.
  paintMara(ctx, 330, 560, 1.0, t);
}

function paintShore(ctx, state, t) {
  const { flags } = state;
  const dawn = flags.won;
  sky(ctx, state.seed + 13, flags.lampLit);
  if (dawn) {
    const g = ctx.createLinearGradient(0, 0, 0, 470);
    g.addColorStop(0, '#e8a56a');
    g.addColorStop(0.5, '#c97e5a');
    g.addColorStop(1, '#5d3a4a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, 470);
    dab(ctx, 640, 200, 90, 60, '#ffe9b8', 0.9);
  }
  sea(ctx, state.seed + 15, t, flags.lampLit || dawn);
  // The lighthouse on the cliff, left.
  lighthouseTower(ctx, 150, 480, 300, flags.lampLit, t);
  // The wreck, far right — only once the lamp burns: a tilted hull,
  // a broken mast, and one torn sail still catching the light.
  if (flags.lampLit) {
    ctx.save();
    ctx.translate(1060, 250);
    ctx.rotate(0.1);
    // Hull, half-sunk and listing.
    ctx.fillStyle = '#0d1f2a';
    ctx.beginPath();
    ctx.moveTo(-70, 30);
    ctx.quadraticCurveTo(0, 52, 70, 28);
    ctx.lineTo(58, 44);
    ctx.quadraticCurveTo(0, 62, -58, 42);
    ctx.closePath();
    ctx.fill();
    // Broken mast, leaning.
    ctx.strokeStyle = '#0d1f2a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-8, 34);
    ctx.lineTo(-26, -84);
    ctx.stroke();
    // Torn sail, pale against the storm.
    ctx.fillStyle = 'rgba(232,226,212,0.75)';
    ctx.beginPath();
    ctx.moveTo(-26, -84);
    ctx.lineTo(28, -30);
    ctx.lineTo(-20, -28);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0d1f2a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-26, -84);
    ctx.lineTo(28, -30);
    ctx.stroke();
    if (dawn) dab(ctx, 0, 0, 70, 40, AMBER, 0.5);
    ctx.restore();
  }
  // Rocky shore.
  ctx.fillStyle = '#1a2620';
  ctx.beginPath();
  ctx.moveTo(0, 640);
  ctx.lineTo(0, 520);
  for (let x = 0; x <= W; x += 80) {
    ctx.lineTo(x, 520 + hash01(x) * 40 - 20);
  }
  ctx.lineTo(W, 640);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 12; i++) {
    dab(ctx, hash01(i * 41) * W, 540 + hash01(i * 7) * 70, 40, 16, '#24352c', 0.6);
  }
  // The rowboat.
  ctx.save();
  ctx.translate(820, 580);
  ctx.fillStyle = '#4a2f1c';
  ctx.beginPath();
  ctx.moveTo(-120, 0);
  ctx.quadraticCurveTo(0, 34, 120, 0);
  ctx.lineTo(100, -14);
  ctx.quadraticCurveTo(0, 10, -100, -14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Elias, the ghost — or his empty shore if not yet met.
  if (flags.ghostMet || flags.lampLit) {
    paintElias(ctx, 430, 540, 1.25, t);
    if (flags.won) {
      // He sails home: small boat + figure on the water.
      ctx.save();
      ctx.translate(760, 480);
      ctx.fillStyle = '#2c2416';
      ctx.beginPath();
      ctx.moveTo(-46, 0);
      ctx.quadraticCurveTo(0, 14, 46, 0);
      ctx.lineTo(34, -8);
      ctx.lineTo(-34, -8);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = '#cfe8f2';
      ctx.beginPath();
      ctx.arc(0, -26, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  // Mara on the shore.
  paintMara(ctx, 620, 600, 1.1, t);
  // Door back, far left edge.
  ctx.fillStyle = '#2a1f14';
  ctx.fillRect(60, 300, 110, 260);
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 4;
  ctx.strokeRect(60, 300, 110, 260);
  rain(ctx, state.seed + 17, t);
}

// ---- Hotspots, dialogue bar, inventory strip ----

function hotspotCenter(h) {
  const sh = h.shape;
  if (sh.kind === 'circle') return { x: sh.x, y: sh.y };
  return { x: sh.x + sh.w / 2, y: sh.y + sh.h / 2 };
}

function paintHotspots(ctx, state, hotspots, t) {
  for (const h of hotspots) {
    const c = hotspotCenter(h);
    const pulse = 0.55 + Math.sin(t * 0.003 + c.x) * 0.2;
    const active = state.hoverHotspot === h.id || state.selectedHotspot === h.id;
    ctx.save();
    ctx.strokeStyle = active ? AMBER : `rgba(255,217,160,${pulse})`;
    ctx.lineWidth = active ? 3.5 : 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    if (h.shape.kind === 'circle') ctx.arc(c.x, c.y, h.shape.r, 0, Math.PI * 2);
    else ctx.rect(h.shape.x, h.shape.y, h.shape.w, h.shape.h);
    ctx.stroke();
    ctx.setLineDash([]);
    // A small marker so a hotspot reads as usable even at a glance.
    ctx.fillStyle = active ? AMBER : 'rgba(255,217,160,0.9)';
    ctx.beginPath();
    ctx.arc(c.x, c.y - (h.shape.kind === 'circle' ? h.shape.r : h.shape.h / 2) - 14, 5, 0, Math.PI * 2);
    ctx.fill();
    if (active) {
      ctx.font = '600 15px Georgia, serif';
      const label = h.label;
      const w = ctx.measureText(label).width + 20;
      const lx = Math.max(8, Math.min(W - w - 8, c.x - w / 2));
      const ly = c.y - (h.shape.kind === 'circle' ? h.shape.r : h.shape.h / 2) - 44;
      ctx.fillStyle = 'rgba(10,20,24,0.88)';
      ctx.beginPath();
      ctx.roundRect(lx, ly, w, 26, 6);
      ctx.fill();
      ctx.strokeStyle = AMBER;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = AMBER_SOFT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, lx + w / 2, ly + 14);
    }
    ctx.restore();
  }
}

function paintDialogueBar(ctx, state) {
  const y = 640;
  ctx.fillStyle = '#120e0a';
  ctx.fillRect(0, y, W, 80);
  ctx.strokeStyle = '#4a3a26';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(W, y);
  ctx.stroke();
  const d = state.dialogue;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  if (d) {
    const sp = SPEAKERS[d.speaker] || SPEAKERS.narrator;
    if (sp.name) {
      ctx.font = '700 13px Georgia, serif';
      ctx.fillStyle = sp.color;
      ctx.fillText(sp.name, 28, y + 10);
    }
    ctx.font = '17px Georgia, serif';
    ctx.fillStyle = CREAM;
    wrapText(ctx, d.lines[d.index], 28, y + 30, W - 56, 22);
    if (d.choices) {
      ctx.font = 'italic 13px Georgia, serif';
      ctx.fillStyle = AMBER_SOFT;
      ctx.fillText('Choose — click an answer below.', 28, y + 62);
    } else if (d.index < d.lines.length - 1) {
      ctx.font = 'italic 13px Georgia, serif';
      ctx.fillStyle = 'rgba(232,226,212,0.6)';
      ctx.fillText('▼ click to continue', W - 170, y + 62);
    }
  } else {
    ctx.font = 'italic 16px Georgia, serif';
    ctx.fillStyle = 'rgba(232,226,212,0.75)';
    const hint = state.screen === 'title'
      ? 'Click the world. Talk to the dead. Light the lamp.'
      : 'Click a glowing hotspot — or press 1–9, Tab to wander, Enter to use.';
    ctx.fillText(hint, 28, y + 30);
  }
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, yy);
}

// Small item glyphs, drawn in code — no image assets.
function paintItemIcon(ctx, id, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = AMBER_SOFT;
  ctx.fillStyle = AMBER_SOFT;
  ctx.lineWidth = 2;
  if (id === 'lantern') {
    ctx.strokeRect(-8, -12, 16, 24);
    dab(ctx, 0, 0, 7, 8, AMBER, 0.95);
    ctx.beginPath();
    ctx.moveTo(-8, -12);
    ctx.quadraticCurveTo(0, -20, 8, -12);
    ctx.stroke();
  } else if (id === 'logbook') {
    ctx.fillStyle = '#e8e2d4';
    ctx.fillRect(-11, -14, 22, 28);
    ctx.strokeStyle = '#8a7a5a';
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.moveTo(-7, -8 + i * 6);
      ctx.lineTo(7, -8 + i * 6);
    }
    ctx.stroke();
  } else if (id === 'oil') {
    ctx.fillRect(-9, -8, 18, 20);
    ctx.fillRect(-2, -16, 5, 8);
    ctx.beginPath();
    ctx.moveTo(7, -12);
    ctx.lineTo(13, -4);
    ctx.lineTo(7, -4);
    ctx.closePath();
    ctx.fill();
  } else if (id === 'flint') {
    ctx.beginPath();
    ctx.moveTo(-11, 8);
    ctx.lineTo(-4, -12);
    ctx.lineTo(8, -8);
    ctx.lineTo(11, 8);
    ctx.closePath();
    ctx.fillStyle = '#9aa5a8';
    ctx.fill();
  } else if (id === 'key') {
    ctx.beginPath();
    ctx.arc(-4, -6, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(12, 12);
    ctx.moveTo(8, 6);
    ctx.lineTo(13, 3);
    ctx.moveTo(10, 9);
    ctx.lineTo(15, 6);
    ctx.stroke();
  } else if (id === 'compass') {
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(3, 2);
    ctx.lineTo(0, 5);
    ctx.lineTo(-3, 2);
    ctx.closePath();
    ctx.fillStyle = '#c0392b';
    ctx.fill();
  }
  ctx.restore();
}

export function inventorySlots(state) {
  // Slot rectangles, shared with input.js hit-testing.
  const slots = [];
  const slotW = 86;
  const gap = 10;
  const total = state.inventory.length * (slotW + gap) - gap;
  let x = (W - total) / 2;
  for (const item of state.inventory) {
    slots.push({ item, x, y: 730, w: slotW, h: 56 });
    x += slotW + gap;
  }
  return slots;
}

function paintInventory(ctx, state) {
  ctx.fillStyle = '#0d0a08';
  ctx.fillRect(0, 720, W, 80);
  ctx.strokeStyle = '#4a3a26';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 720);
  ctx.lineTo(W, 720);
  ctx.stroke();
  ctx.font = '700 11px Georgia, serif';
  ctx.fillStyle = 'rgba(232,226,212,0.55)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('SATCHEL', 24, 736);
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillStyle = 'rgba(232,226,212,0.45)';
  ctx.fillText('click an object, then click the world', 24, 758);
  for (const slot of inventorySlots(state)) {
    const selected = state.selectedItem === slot.item.id;
    ctx.fillStyle = selected ? 'rgba(255,179,71,0.22)' : 'rgba(255,217,160,0.07)';
    ctx.beginPath();
    ctx.roundRect(slot.x, slot.y, slot.w, slot.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? AMBER : 'rgba(255,217,160,0.35)';
    ctx.lineWidth = selected ? 2.5 : 1;
    ctx.stroke();
    paintItemIcon(ctx, slot.item.id, slot.x + slot.w / 2, slot.y + 24, 1);
    ctx.font = '11px Georgia, serif';
    ctx.fillStyle = selected ? AMBER_SOFT : CREAM;
    ctx.textAlign = 'center';
    ctx.fillText(slot.item.name, slot.x + slot.w / 2, slot.y + 40);
  }
}

// Dialogue choices are drawn as buttons under the dialogue bar's hint
// area — actually inside the scene's lower edge, above the bar.
export function choiceButtons(state) {
  const d = state.dialogue;
  if (!d || !d.choices) return [];
  const buttons = [];
  let y = 596;
  d.choices.forEach((c, i) => {
    buttons.push({ index: i, label: c.label, x: 28, y, w: 620, h: 34 });
    y += 40;
  });
  return buttons;
}

function paintChoices(ctx, state) {
  for (const b of choiceButtons(state)) {
    ctx.fillStyle = 'rgba(10,20,24,0.9)';
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    ctx.strokeStyle = state.hoverChoice === b.index ? AMBER : 'rgba(255,217,160,0.5)';
    ctx.lineWidth = state.hoverChoice === b.index ? 2.5 : 1;
    ctx.stroke();
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = state.hoverChoice === b.index ? AMBER_SOFT : CREAM;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.label, b.x + 14, b.y + b.h / 2 + 1);
  }
}

function paintTitle(ctx, state, t) {
  sky(ctx, state.seed + 21, false);
  sea(ctx, state.seed + 23, t, false);
  lighthouseTower(ctx, 960, 470, 330, false, t);
  paintMara(ctx, 320, 560, 1.4, t);
  // Title block.
  ctx.save();
  ctx.fillStyle = 'rgba(8,16,20,0.72)';
  ctx.beginPath();
  ctx.roundRect(90, 120, 700, 250, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,71,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = '700 54px Georgia, serif';
  ctx.fillStyle = AMBER_SOFT;
  ctx.fillText('KEEPER OF THE', 120, 150);
  ctx.fillText('LAST LIGHT', 120, 210);
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillStyle = CREAM;
  ctx.fillText('A point-and-click tale of a lighthouse, a ghost,', 120, 288);
  ctx.fillText('and the last lamp on a drowned coast.', 120, 314);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = AMBER;
  ctx.fillText('▶  CLICK TO BEGIN', 120, 344);
  ctx.restore();
  paintDialogueBar(ctx, state);
  paintInventory(ctx, state);
}

function paintWin(ctx, state, t) {
  paintShore(ctx, state, t);
  ctx.save();
  ctx.fillStyle = 'rgba(8,16,20,0.62)';
  ctx.fillRect(0, 0, W, SCENE_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = '700 46px Georgia, serif';
  ctx.fillStyle = AMBER_SOFT;
  ctx.fillText('HE IS HOME', 640, 150);
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillStyle = CREAM;
  ctx.fillText('Dawn breaks over the drowned coast.', 640, 220);
  ctx.fillText('Mara lights the lamp for the living now — not the dead.', 640, 248);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = AMBER;
  const mins = Math.max(1, Math.round((state.wonAt - state.startedAt) / 60000));
  ctx.fillText(`Finished in ${state.steps} steps · about ${mins} minute${mins === 1 ? '' : 's'}`, 640, 300);
  ctx.fillText('Press R to play again', 640, 330);
  ctx.restore();
  paintDialogueBar(ctx, state);
  paintInventory(ctx, state);
}

// The single render entry point.
export function paint(ctx, state, hotspots, t) {
  ctx.clearRect(0, 0, W, H);
  if (state.screen === 'title') {
    paintTitle(ctx, state, t);
    return;
  }
  if (state.screen === 'win') {
    paintWin(ctx, state, t);
    return;
  }
  if (state.scene === 'lamp') paintLampRoom(ctx, state, t);
  else if (state.scene === 'study') paintStudy(ctx, state, t);
  else paintShore(ctx, state, t);
  rain(ctx, state.seed + 31, t);
  paintHotspots(ctx, state, hotspots, t);
  paintChoices(ctx, state);
  grain(ctx, state.seed, t);
  vignette(ctx);
  // Scene title, top-left.
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = '700 15px Georgia, serif';
  ctx.fillStyle = 'rgba(232,226,212,0.85)';
  const sceneName = state.scene === 'lamp' ? 'THE LAMP ROOM' : state.scene === 'study' ? "THE KEEPER'S STUDY" : 'THE SHORE';
  ctx.fillText(sceneName, 24, 18);
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillStyle = 'rgba(232,226,212,0.55)';
  ctx.fillText(state.scene === 'lamp' ? 'The great lamp sleeps above a drowned coast.' : state.scene === 'study' ? 'Kerosene, paper, and ten years of weather.' : 'Black water. Something rows toward the light.', 24, 38);
  ctx.restore();
  paintDialogueBar(ctx, state);
  paintInventory(ctx, state);
}
