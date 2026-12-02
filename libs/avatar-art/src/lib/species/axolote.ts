import { lw, type SpeciesDef } from './species-kit.js';

const GILLS = [
  [22, 52, -2, 36],
  [18, 64, -6, 60],
  [22, 78, 0, 86],
] as const;

export const axolote: SpeciesDef = {
  d: 'M12 70a48 36 0 1 0 96 0a48 36 0 1 0 -96 0Z',
  top: 34,
  hl: [34, 48],
  eyes: [[36, 66], [84, 66]],
  back: (k) => {
    let o = '';
    GILLS.forEach(([x1, y1, x2, y2]) => {
      for (const m of [1, -1]) {
        const a = m > 0 ? x1 : 120 - x1,
          b = m > 0 ? x2 : 120 - x2;
        o += `<path d="M${a} ${y1}L${b} ${y2}" stroke="#2a2238" stroke-width="${7 + 2 * k.olw}" stroke-linecap="round"/><path d="M${a} ${y1}L${b} ${y2}" stroke="${k.sec}" stroke-width="7" stroke-linecap="round"/><circle cx="${(a + b) / 2 + (m > 0 ? -2 : 2)}" cy="${(y1 + y2) / 2 - 3}" r="3" fill="${k.sec}"/>`;
      }
    });
    return o;
  },
  inner: (k) => `<ellipse cx="58" cy="94" rx="26" ry="10" fill="${k.light}"/>`,
  face: (k) =>
    k.eye(36, 66, 5.5) +
    k.eye(84, 66, 5.5) +
    `<path d="M44 80Q60 92 76 80" fill="none" stroke="#2a2238" stroke-width="${lw(k)}" stroke-linecap="round"/>`,
};
