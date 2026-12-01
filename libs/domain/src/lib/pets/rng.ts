// Deterministic PRNG helpers for pets. `mulberry32` is byte-identical to the
// prototype's `rng` (docs/superpowers/specs/assets/pet-prototype/core.js), so
// the catalog generator reproduces the approved draws.

export type Rng = () => number;

/** mulberry32 — returns floats in [0, 1). */
export function mulberry32(seed: number): Rng {
  let s = seed;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 32-bit FNV-1a over UTF-16 code units, as an unsigned integer. */
export function fnv1a(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** A mulberry32 stream seeded from a string. */
export const rngFromString = (seed: string): Rng => mulberry32(fnv1a(seed));

export const pick = <T>(r: Rng, a: readonly T[]): T =>
  a[Math.floor(r() * a.length)];
