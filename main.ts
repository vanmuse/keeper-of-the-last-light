// main.ts — KEEPER OF THE LAST LIGHT, the hand-in program (Node 22,
// standard library only).
//
// It copies game/ and screenshots/ from beside this file to /output
// (or $MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts,
// the kit's own library, unchanged. The grader runs this program
// twice; both runs must write the same bytes, so nothing here reads
// the clock, the network, or anything outside this repository.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Pre-flight: fail fast with a plain message when the entry is
// incomplete, instead of handing the grader a half-written /output.
function failFast(): void {
  const gameDir = join(here, 'game');
  const index = join(gameDir, 'index.html');
  if (!existsSync(index) || !statSync(index).isFile()) {
    console.error('main.ts: game/index.html is missing — the entry is not playable.');
    process.exit(1);
  }
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(shotsDir)) {
    console.error('main.ts: screenshots/ is missing — the entry needs 3 or 4 screenshots.');
    process.exit(1);
  }
  const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.'));
  if (shots.length < 3 || shots.length > 4) {
    console.error(`main.ts: screenshots/ holds ${shots.length} images — the entry needs 3 or 4.`);
    process.exit(1);
  }
}

failFast();

// The scorer's own caps for this bounty: the text budget shapes the
// dossier; the rest refuse an entry the scorer would refuse. The
// screenshot caps come from the library itself, not from magic numbers.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: Math.min(4, DOSSIER_MAX_IMAGES), max_bytes: DOSSIER_MAX_BYTES / 16 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  const shotCount = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.')).length;
  console.log(`main.ts: wrote ${out}/dossier.json with ${shotCount} screenshots.`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
