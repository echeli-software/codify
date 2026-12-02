import { lw, type SpeciesDef } from './species-kit.js';

export const sapo: SpeciesDef = {
  d: 'M14 82a46 30 0 1 0 92 0a46 30 0 1 0 -92 0Z',
  top: 42,
  hl: [30, 70],
  eyes: [[38, 55], [82, 55]],
  back: (k) =>
    `<circle class="ol" cx="38" cy="56" r="15" fill="${k.fill}"/><circle class="ol" cx="82" cy="56" r="15" fill="${k.fill}"/>`,
  inner: (k) =>
    `<ellipse cx="58" cy="102" rx="28" ry="9" fill="${k.mixed(0.45)}"/><circle cx="28" cy="86" r="3.5" fill="${k.sec}" opacity=".75"/><circle cx="90" cy="82" r="4" fill="${k.sec}" opacity=".75"/>`,
  face: (k) =>
    k.eye(38, 55, 8.5) +
    k.eye(82, 55, 8.5) +
    `<path d="M38 82Q60 96 82 82" fill="none" stroke="#2a2238" stroke-width="${lw(k)}" stroke-linecap="round"/>`,
};
