// random.js — a tiny seeded RNG (mulberry32) so the game's ambient motion
// (rain, waves, embers) is identical on every run with the same seed.
// The game never reads Math.random for anything the player can see;
// screenshots taken with ?seed=N are pixel-deterministic for the same t.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A deterministic 1-D noise: smooth wobble for waves and the beam sway.
export function wobble(seed, x) {
  const r = mulberry32(seed);
  const a = r() * 6.283;
  const b = r() * 6.283;
  const c = r() * 6.283;
  return (
    Math.sin(x * 0.9 + a) * 0.55 +
    Math.sin(x * 2.1 + b) * 0.3 +
    Math.sin(x * 4.7 + c) * 0.15
  );
}

// Pick a stable pseudo-random value in [0, 1) from an integer index alone.
export function hash01(index) {
  let h = (index * 2654435761) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
