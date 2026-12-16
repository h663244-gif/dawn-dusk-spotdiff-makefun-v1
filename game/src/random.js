// random.js — tiny deterministic PRNG (mulberry32) so every seeded layout,
// mutation pick and screenshot pose reproduces exactly, run after run.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function rng() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const randInt = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
export const pick = (rng, list) => list[Math.floor(rng() * list.length)];
export const jitter = (rng, amount) => (rng() * 2 - 1) * amount;

export function shuffled(rng, list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Mix several small integers into one well-spread seed. */
export function seedFor(...parts) {
  let h = 2166136261;
  for (const part of parts) {
    h ^= (part + 0x9e3779b9) & 0xffffffff;
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
