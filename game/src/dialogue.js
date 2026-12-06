// dialogue.js — the conversation engine and every line of the story.
//
// The ghost, Elias Vane, REMEMBERS what Mara does. His memory is not
// flavour text: it changes the puzzle. If Mara hurries him instead of
// asking about the wreck, he lies about the bearing out of spite, and
// the lens puzzle can only be solved after he corrects himself.
// Flags live on state.flags; this file only reads and sets them.

export const SPEAKERS = {
  mara: { name: 'MARA — KEEPER', color: '#ffd9a0' },
  elias: { name: 'ELIAS VANE — THE DROWNED SAILOR', color: '#bfe8ff' },
  narrator: { name: '', color: '#e8e2d4' },
};

// One dialogue box: a speaker and a queue of lines. Choices end a queue
// and branch. `onEnd` runs when the last line is dismissed.
export function startDialogue(state, speaker, lines, choices, onEnd) {
  state.dialogue = {
    speaker,
    lines: lines.slice(),
    index: 0,
    choices: choices || null,
    onEnd: onEnd || null,
  };
  state.selectedHotspot = null;
}

export function currentLine(state) {
  if (!state.dialogue) return null;
  return state.dialogue.lines[state.dialogue.index];
}

// Advance one line. Returns 'more' | 'choices' | 'done'.
export function advanceDialogue(state) {
  const d = state.dialogue;
  if (!d) return 'done';
  if (d.index < d.lines.length - 1) {
    d.index += 1;
    return 'more';
  }
  if (d.choices) return 'choices';
  const onEnd = d.onEnd;
  state.dialogue = null;
  if (onEnd) onEnd(state);
  return 'done';
}

export function chooseDialogue(state, choiceIndex) {
  const d = state.dialogue;
  if (!d || !d.choices) return;
  const choice = d.choices[choiceIndex];
  state.dialogue = null;
  if (choice && choice.run) choice.run(state);
}

// ---------------------------------------------------------------------------
// The story, scene by scene. Every line is original to this game.
// ---------------------------------------------------------------------------

export const LINES = {
  intro: [
    'The lamp is dark. No ship will find this coast tonight.',
    'Three nights now, the great lamp has slept — and something has been rowing toward my shore.',
  ],
  lampDark: [
    'Cold brass. The lamp has no oil, and no spark. A lighthouse without light is just a tall house.',
  ],
  lampNeedsOil: [
    'The lamp drinks oil first. The can is somewhere in my study — I can still smell the kerosene.',
  ],
  lampOiled: [
    'Oil glugs into the lamp. Now it needs a spark. Flint — my coat pocket, where I always keep it.',
  ],
  lampLit: [
    'The flint catches. The lamp wakes, and a beam of amber cuts the storm open like a knife.',
    'Somewhere out on the black water, a bell answers. He heard it. He is coming.',
  ],
  lensCold: [
    'The great lens is cold and still. It only turns once the lamp burns.',
  ],
  lensReady: [
    'The lens is warm now, and it wants a direction. Where does his wreck lie?',
  ],
  coatFlint: [
    'My old oilskin coat. In its pocket, the flint — worn smooth by twenty years of my thumb.',
  ],
  flintTaken: ['Flint. Small, grey, and utterly reliable. Like me, on a good day.'],
  oilTaken: [
    'The oil can, still half full. Kerosene — the lighthouse keeps its own kind of blood.',
  ],
  rugKey: [
    'I lift the rug. The brass key — I hid it here the winter his widow stopped writing.',
  ],
  drawerLocked: [
    'Locked. The drawer holds his compass. I locked it away the day I decided to forget him.',
  ],
  drawerOpen: [
    'The key turns. Inside, wrapped in oilcloth: his brass compass. The needle still spins for home.',
  ],
  logbook: [
    'My own handwriting, ten years old: "Elias Vane. The Albatross. North-east, past the black rocks."',
    'I wrote the bearing down and then forgot I knew it. The sea takes more than ships.',
  ],
  boat: [
    'His rowboat, beached and patient. No oars. He rows with nothing at all — the dead travel light.',
  ],
  wreckFar: [
    'Out past the breakers, something dark breaks the water. A mast. His ship, waiting.',
  ],
  shoreDark: [
    'The shore is black as ink. Without the lamp, I cannot even see who rows toward me.',
  ],
};

// The ghost's first meeting. The two choices are the heart of the game:
// ask, and he tells the truth; hurry him, and he lies — and remembers.
export function ghostFirstMeeting(state) {
  state.flags.ghostMet = true;
  startDialogue(
    state,
    'elias',
    [
      'Keeper... I rowed three nights to reach your light. But there is no light.',
      'My ship waits for me, out past the black rocks. Guide me home, keeper — or I row forever.',
    ],
    [
      {
        label: '"Tell me about the wreck."',
        run: (s) => {
          s.flags.askedAboutWreck = true;
          s.flags.bearingKnown = true;
          startDialogue(s, 'elias', [
            'The Albatross. North-east, past the black rocks — that is where she waits.',
            'You asked. No one has asked me anything in ten years. Thank you, keeper.',
          ]);
        },
      },
      {
        label: '"I have no time for ghosts."',
        run: (s) => {
          s.flags.hurriedGhost = true;
          startDialogue(s, 'elias', [
            'No time. Of course. Then south-west, keeper — south-west is where I drowned.',
            'His voice goes flat, like a tide going out. He is lying. You can feel it.',
          ]);
        },
      },
    ],
  );
}

export function ghostAskCompass(state) {
  if (state.flags.compassReturned) {
    startDialogue(state, 'elias', [
      'The compass is warm again. I can feel the needle pulling. Aim the lens, keeper — I am ready.',
    ]);
    return;
  }
  if (!state.flags.drawerOpen) {
    startDialogue(state, 'elias', [
      'My compass. It is in your study drawer — I can feel it ticking through the walls.',
      'Bring it to me, and I will tell you true where my ship lies.',
    ]);
    return;
  }
  startDialogue(state, 'elias', [
    'You found it. Give me the compass, keeper, and I will give you the truth in return.',
  ]);
}

export function ghostGiveCompass(state) {
  state.flags.compassReturned = true;
  removeItem(state, 'compass');
  if (state.flags.hurriedGhost && !state.flags.askedAboutWreck) {
    startDialogue(state, 'elias', [
      'You brought it back. After I lied to you, you still brought it back.',
      'Then here is the truth, keeper: north-east, past the black rocks. I lied before. Forgive me.',
    ]);
  } else {
    startDialogue(state, 'elias', [
      'The compass. Oh — the needle knows the way. North-east, past the black rocks.',
      'Aim the lens there, keeper, and I will finally go home.',
    ]);
  }
  state.flags.bearingKnown = true;
}

export function ghostWrongAim(state) {
  state.flags.wrongAim = true;
  state.flags.bearingKnown = true;
  startDialogue(state, 'elias', [
    'No — not there! North-east, keeper. NORTH-EAST.',
    'I lied to you before, when you hurried me. I was angry at the dark. Forgive me — aim true now.',
  ]);
}

export function winLines(state) {
  state.flags.won = true;
  state.screen = 'win';
  state.wonAt = state.timeMs;
  startDialogue(
    state,
    'narrator',
    [
      'The beam finds the wreck. Elias stands in his boat, no longer drowning.',
      'Dawn breaks over the drowned coast. For the first time in years, Mara lights the lamp for the living — not the dead.',
    ],
    null,
    null,
  );
}

// ---------------------------------------------------------------------------
// Inventory helpers (shared with world.js and input.js).
// ---------------------------------------------------------------------------

export const ITEMS = {
  lantern: { name: 'Lantern', blurb: 'A storm lantern. It burns low but never goes out.' },
  logbook: { name: "Keeper's Log", blurb: 'Ten years of weather, wrecks, and one name underlined.' },
  oil: { name: 'Oil Can', blurb: 'Kerosene, half full. The lighthouse keeps its own kind of blood.' },
  flint: { name: 'Flint', blurb: 'Worn smooth by twenty years of a keeper’s thumb.' },
  key: { name: 'Brass Key', blurb: 'Hidden under the rug since the winter his widow stopped writing.' },
  compass: { name: 'Brass Compass', blurb: 'Elias Vane’s compass. The needle still spins for home.' },
};

export function addItem(state, id) {
  if (!state.inventory.some((it) => it.id === id)) {
    state.inventory.push({ id, name: ITEMS[id].name, blurb: ITEMS[id].blurb });
  }
}

export function removeItem(state, id) {
  state.inventory = state.inventory.filter((it) => it.id !== id);
  if (state.selectedItem === id) state.selectedItem = null;
}

export function hasItem(state, id) {
  return state.inventory.some((it) => it.id === id);
}
