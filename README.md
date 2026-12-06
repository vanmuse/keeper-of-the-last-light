# KEEPER OF THE LAST LIGHT

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/vanmuse/keeper-of-the-last-light/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/vanmuse/keeper-of-the-last-light/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

A point-and-click adventure for make.fun's "Make the best point and click
game" bounty ($100 in USDC). You are Mara, last keeper of a lighthouse on
a drowned coast. The great lamp is dark, and a drowned sailor's ghost rows
ashore each night begging to be guided home. Light the lamp, return his
compass, and aim the lens true — and remember: the ghost remembers what
you do. Hurry him, and he lies about where his wreck lies.

## Play it

```sh
node serve.ts            # serves game/ on http://localhost:8080
# open http://localhost:8080 in desktop Chrome
```

Or `node main.ts` with `MAKEFUN_OUTPUT_DIR=out` to hand the game in.
The game is static files only: no build step, no network, no accounts.
Every sound is synthesized with WebAudio; every pixel is painted in code.

## Controls

- **Mouse** — click a glowing hotspot to use it; click an object in the
  satchel, then click the world, to use the object there; click the
  dialogue bar to continue; click an answer to choose it.
- **1–9** pick a visible hotspot, **Tab** wanders between them,
  **Enter** uses the selected one, **Shift+1–6** pick a satchel object,
  **Esc** clears a selection, **R** restarts after winning.

## The story in three scenes

1. **The Lamp Room** — the great lamp sleeps. Find flint in the coat,
   oil in the study, and wake it.
2. **The Keeper's Study** — a locked drawer, a brass key under the rug,
   and a logbook that remembers the bearing you forgot.
3. **The Shore** — Elias Vane, the drowned sailor. Ask about his wreck
   and he tells the truth; hurry him and he lies — and his lie changes
   the final puzzle, until he corrects himself.

Aim the lens north-east, past the black rocks, and he sails home at dawn.

## Structure (all in `game/src/`, all named in the dossier's source)

- `main.js` — bootstrap, clock, loop, screenshot and self-test hooks
- `world.js` — the three scenes, hotspots, and puzzle logic
- `dialogue.js` — conversation engine, the ghost's memory, the story
- `paint.js` — every pixel: painted scenes, characters, UI
- `input.js` — mouse and keyboard
- `audio.js` — synthesized sea, wind, and one-shot sounds
- `shots.js` — deterministic screenshot states (`?shot=start|play|puzzle|end`)
- `selftest.js` — a scripted full playthrough (`?selftest=1`)
- `random.js` — the seeded RNG behind rain, waves, and grain

## Screenshots

Real renders of the game's own code, taken in desktop Chrome at
1280×800: `screenshots/1-cover.jpg` (the shore, lamp lit, the ghost
waiting), `2-lamp.jpg` (the dark lamp room), `3-puzzle.jpg` (the study,
the drawer open), `4-dawn.jpg` (he is home).

## License

MIT — see `LICENSE`.
