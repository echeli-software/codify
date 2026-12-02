import { lw, type SpeciesDef } from './species-kit.js';

const TENTACLES = [
  [30, 84, 20, 112],
  [46, 86, 40, 116],
  [74, 86, 80, 116],
  [90, 84, 100, 112],
] as const;

export const polvo: SpeciesDef = {
  d: 'M18 76C18 42 36 22 60 22C84 22 102 42 102 76C102 84 92 88 60 88C28 88 18 84 18 76Z',
  top: 22,
  hl: [40, 40],
  eyes: [[47, 56], [73, 56]],
  noFeet: true,
  back: (k) => {
    let o = '';
    TENTACLES.forEach(([x1, y1, x2, y2]) => {
      const d = `M${x1} ${y1}Q${(x1 + x2) / 2 + (x2 > 60 ? -10 : 10)} ${(y1 + y2) / 2} ${x2} ${y2}`;
      o += `<path d="${d}" fill="none" stroke="#2a2238" stroke-width="${10 + 2 * k.olw}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${k.shadeFill}" stroke-width="10" stroke-linecap="round"/>`;
    });
    return o;
  },
  inner: (k) =>
    `<circle cx="80" cy="42" r="4" fill="${k.sec}" opacity=".6"/><circle cx="88" cy="54" r="3" fill="${k.sec}" opacity=".6"/><circle cx="34" cy="58" r="3.5" fill="${k.sec}" opacity=".6"/>`,
  face: (k) =>
    k.eye(47, 56, 8) +
    k.eye(73, 56, 8) +
    `<path d="M53 70Q60 76 67 70" fill="none" stroke="#2a2238" stroke-width="${lw(k)}" stroke-linecap="round"/>`,
};
