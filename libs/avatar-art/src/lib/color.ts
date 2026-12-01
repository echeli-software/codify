// Colour + randomness helpers, ported verbatim from the pet prototype
// (docs/superpowers/specs/assets/pet-prototype/core.js).

/** mulberry32 PRNG: same seed → same sequence in [0, 1). */
export const rng = (seed: number) => {
  let s = seed | 0;
  return (): number => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const pick = <T>(r: () => number, a: readonly T[]): T => a[Math.floor(r() * a.length)];

const hex2 = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/** Linear mix of two `#rrggbb` colours; `p` = 0 → `h`, 1 → `to`. */
export const mix = (h: string, to: string, p: number): string => {
  const a = hex2(h);
  const b = hex2(to);
  return (
    '#' +
    a
      .map((v, i) =>
        Math.round(v + (b[i] - v) * p)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
};

/** The dark tone every pet's shading mixes towards. */
export const SHADE_TO = '#1b1030';

/** Shrinks markup around the feet (60, 112); adult (1) returns it untouched. */
export function scaleAroundFeet(markup: string, scale: number): string {
  if (scale === 1) return markup;
  const tx = +(60 * (1 - scale)).toFixed(2);
  const ty = +(112 * (1 - scale)).toFixed(2);
  return `<g class="pet-stage" transform="translate(${tx} ${ty}) scale(${scale})">${markup}</g>`;
}
