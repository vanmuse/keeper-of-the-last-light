// world.js — the three scenes, their hotspots, and the puzzle logic.
//
// Every hotspot is a circle or a rectangle on the painted scene, with a
// label the player can read, a visibility rule, and an action. The game
// is won by story logic, not by combining everything with everything:
// each puzzle step follows from something a character said or wrote.
//
// Scenes: 'lamp' (Lamp Room), 'study' (Keeper's Study), 'shore' (The Shore).
// The player starts in the Lamp Room; stairs lead down to the Study;
// the Study door leads out to the Shore.

import {
  LINES,
  addItem,
  ghostAskCompass,
  ghostFirstMeeting,
  ghostGiveCompass,
  ghostWrongAim,
  hasItem,
  removeItem,
  startDialogue,
  winLines,
} from './dialogue.js';

// A hotspot: { id, label, shape, at, show, use }.
// shape: { kind: 'circle', x, y, r } or { kind: 'rect', x, y, w, h }.
// Coordinates are in the 1280x800 scene space. `at` is the scene id.
// `show(state)` decides visibility; `use(state)` performs the click.
function hotspot(id, label, shape, at, show, use) {
  return { id, label, shape, at, show, use };
}

function circle(x, y, r) {
  return { kind: 'circle', x, y, r };
}
function rect(x, y, w, h) {
  return { kind: 'rect', x, y, w, h };
}

export const SCENES = {
  lamp: {
    name: 'THE LAMP ROOM',
    sub: 'The great lamp sleeps above a drowned coast.',
  },
  study: {
    name: "THE KEEPER'S STUDY",
    sub: 'Kerosene, paper, and ten years of weather.',
  },
  shore: {
    name: 'THE SHORE',
    sub: 'Black water. Something rows toward the light.',
  },
};

export const HOTSPOTS = [
  // ---- Lamp Room ----
  hotspot(
    'lamp',
    'The Great Lamp',
    circle(640, 300, 150),
    'lamp',
    () => true,
    (s) => {
      if (s.flags.lampLit) {
        startDialogue(s, 'mara', [
          'The lamp burns steady. Amber on the black water — the coast can see again.',
        ]);
        return;
      }
      if (!s.flags.lampOiled) {
        if (!hasItem(s, 'oil')) {
          startDialogue(s, 'mara', LINES.lampNeedsOil);
          return;
        }
        if (s.selectedItem === 'oil') {
          s.flags.lampOiled = true;
          removeItem(s, 'oil');
          startDialogue(s, 'mara', LINES.lampOiled);
        } else {
          startDialogue(s, 'mara', [
            'The lamp is thirsty. Select the oil can in your satchel, then click the lamp.',
          ]);
        }
        return;
      }
      if (!hasItem(s, 'flint')) {
        startDialogue(s, 'mara', [
          'Oil, yes — but no spark. My flint is in my coat pocket, by the door.',
        ]);
        return;
      }
      if (s.selectedItem === 'flint') {
        s.flags.lampLit = true;
        removeItem(s, 'flint');
        s.audio.lampOn();
        startDialogue(s, 'mara', LINES.lampLit);
      } else {
        startDialogue(s, 'mara', [
          'The lamp is oiled and waiting. Select the flint in your satchel, then strike the lamp.',
        ]);
      }
    },
  ),
  hotspot(
    'lens',
    'The Great Lens',
    circle(640, 150, 90),
    'lamp',
    () => true,
    (s) => {
      if (!s.flags.lampLit) {
        startDialogue(s, 'mara', LINES.lensCold);
        return;
      }
      if (s.flags.won) return;
      if (!s.flags.bearingKnown) {
        startDialogue(s, 'elias', [
          'The lens turns — but where, keeper? My ship lies somewhere out there, and I have not told you true.',
          'Ask me. On the shore. Ask me where I drowned.',
        ]);
        return;
      }
      // Aiming is a dialogue choice: the bearing the player picked decides.
      startDialogue(
        s,
        'mara',
        LINES.lensReady,
        [
          {
            label: 'Aim north-east, past the black rocks.',
            run: (st) => winLines(st),
          },
          {
            label: 'Aim south-west, into the dark.',
            run: (st) => {
              st.audio.wrongAim();
              ghostWrongAim(st);
            },
          },
          {
            label: 'Aim out to open sea.',
            run: (st) => {
              st.audio.wrongAim();
              startDialogue(st, 'mara', [
                'The beam sweeps empty water. Nothing answers. The wreck is not out there.',
              ]);
            },
          },
        ],
      );
    },
  ),
  hotspot(
    'coat',
    "The Keeper's Coat",
    rect(150, 380, 130, 220),
    'lamp',
    (s) => !s.flags.flintTaken,
    (s) => {
      s.flags.flintTaken = true;
      addItem(s, 'flint');
      s.audio.pickup();
      startDialogue(s, 'mara', LINES.coatFlint.concat(LINES.flintTaken));
    },
  ),
  hotspot(
    'stairs-down',
    'Stairs Down — to the Study',
    rect(1050, 480, 180, 150),
    'lamp',
    () => true,
    (s) => {
      s.scene = 'study';
      s.audio.footstep();
    },
  ),

  // ---- Study ----
  hotspot(
    'shelf',
    'The Oil Shelf',
    rect(120, 180, 220, 130),
    'study',
    (s) => !s.flags.oilTaken,
    (s) => {
      s.flags.oilTaken = true;
      addItem(s, 'oil');
      s.audio.pickup();
      startDialogue(s, 'mara', LINES.oilTaken);
    },
  ),
  hotspot(
    'rug',
    'The Worn Rug',
    rect(480, 530, 320, 100),
    'study',
    (s) => !s.flags.keyTaken,
    (s) => {
      s.flags.keyTaken = true;
      addItem(s, 'key');
      s.audio.pickup();
      startDialogue(s, 'mara', LINES.rugKey);
    },
  ),
  hotspot(
    'drawer',
    'The Locked Drawer',
    rect(880, 380, 200, 120),
    'study',
    () => true,
    (s) => {
      if (s.flags.compassTaken) {
        startDialogue(s, 'mara', [
          'The drawer stands open and empty. The compass is where it belongs now — with him.',
        ]);
        return;
      }
      if (!s.flags.drawerOpen) {
        if (s.selectedItem === 'key') {
          s.flags.drawerOpen = true;
          removeItem(s, 'key');
          s.flags.compassTaken = true;
          addItem(s, 'compass');
          s.audio.unlock();
          startDialogue(s, 'mara', LINES.drawerOpen);
        } else if (hasItem(s, 'key')) {
          startDialogue(s, 'mara', [
            'Locked. Select the brass key in your satchel, then click the drawer.',
          ]);
        } else {
          startDialogue(s, 'mara', LINES.drawerLocked);
        }
        return;
      }
      startDialogue(s, 'mara', [
        'Inside, wrapped in oilcloth: his brass compass. The needle still spins for home.',
      ]);
    },
  ),
  hotspot(
    'logdesk',
    "The Keeper's Log",
    rect(380, 300, 240, 120),
    'study',
    () => true,
    (s) => {
      s.flags.logRead = true;
      startDialogue(s, 'mara', LINES.logbook);
    },
  ),
  hotspot(
    'stairs-up',
    'Stairs Up — to the Lamp Room',
    rect(90, 480, 150, 180),
    'study',
    () => true,
    (s) => {
      s.scene = 'lamp';
      s.audio.footstep();
    },
  ),
  hotspot(
    'door-out',
    'Door — to the Shore',
    rect(1090, 300, 130, 260),
    'study',
    () => true,
    (s) => {
      s.scene = 'shore';
      s.audio.footstep();
    },
  ),

  // ---- Shore ----
  hotspot(
    'ghost',
    'Elias Vane — the Drowned Sailor',
    circle(430, 420, 110),
    'shore',
    (s) => s.flags.lampLit || s.flags.ghostMet,
    (s) => {
      if (!s.flags.ghostMet) {
        ghostFirstMeeting(s);
        return;
      }
      if (hasItem(s, 'compass')) {
        if (s.selectedItem === 'compass') {
          s.audio.chime();
          ghostGiveCompass(s);
        } else {
          startDialogue(s, 'elias', [
            'You carry it — I can feel it ticking. Select the compass in your satchel, then click me.',
          ]);
        }
        return;
      }
      ghostAskCompass(s);
    },
  ),
  hotspot(
    'rowboat',
    'The Rowboat',
    rect(700, 520, 240, 110),
    'shore',
    () => true,
    (s) => {
      startDialogue(s, 'mara', LINES.boat);
    },
  ),
  hotspot(
    'wreck',
    'The Wreck of the Albatross',
    circle(1060, 250, 90),
    'shore',
    (s) => s.flags.lampLit,
    (s) => {
      startDialogue(s, 'mara', LINES.wreckFar);
    },
  ),
  hotspot(
    'door-in',
    'Door — back to the Study',
    rect(60, 300, 110, 260),
    'shore',
    () => true,
    (s) => {
      s.scene = 'study';
      s.audio.footstep();
    },
  ),
];

export function hotspotsForScene(state) {
  return HOTSPOTS.filter((h) => h.at === state.scene && h.show(state));
}

export function hotspotAt(state, x, y) {
  for (const h of hotspotsForScene(state)) {
    const sh = h.shape;
    if (sh.kind === 'circle') {
      const dx = x - sh.x;
      const dy = y - sh.y;
      if (dx * dx + dy * dy <= sh.r * sh.r) return h;
    } else if (x >= sh.x && x <= sh.x + sh.w && y >= sh.y && y <= sh.y + sh.h) {
      return h;
    }
  }
  return null;
}

// The opening state of a fresh game.
export function freshState(audio) {
  return {
    screen: 'title',
    scene: 'lamp',
    timeMs: 0,
    startedAt: 0,
    steps: 0,
    inventory: [
      { id: 'lantern', name: 'Lantern', blurb: 'A storm lantern. It burns low but never goes out.' },
      { id: 'logbook', name: "Keeper's Log", blurb: 'Ten years of weather, wrecks, and one name underlined.' },
    ],
    selectedItem: null,
    flags: {
      flintTaken: false,
      oilTaken: false,
      keyTaken: false,
      drawerOpen: false,
      compassTaken: false,
      lampOiled: false,
      lampLit: false,
      ghostMet: false,
      askedAboutWreck: false,
      hurriedGhost: false,
      compassReturned: false,
      bearingKnown: false,
      wrongAim: false,
      won: false,
      logRead: false,
    },
    dialogue: null,
    hoverHotspot: null,
    selectedHotspot: null,
    audio,
    seed: 1,
  };
}
