import { EGG, lw, type SpeciesDef } from './species-kit.js';

export const morcego: SpeciesDef = {
  d: EGG,
  top: 24,
  hl: [44, 40],
  eyes: [[47, 56], [73, 56]],
  back: (k) =>
    `<g class="wingL"><path ${k.ol} d="M32 62C16 46 0 48 -4 56C4 58 6 64 2 70C10 70 12 76 10 82C18 80 24 84 28 90Z" fill="${k.shadeFill}"/></g><g class="wingR"><path ${k.ol} d="M88 62C104 46 120 48 124 56C116 58 114 64 118 70C110 70 108 76 110 82C102 80 96 84 92 90Z" fill="${k.shadeFill}"/></g><path ${k.ol} d="M38 34L30 2L56 26Z" fill="${k.fill}"/><path d="M39 26L35 10L48 24Z" fill="${k.light}"/><path ${k.ol} d="M82 34L90 2L64 26Z" fill="${k.fill}"/><path d="M81 26L85 10L72 24Z" fill="${k.light}"/>`,
  inner: (k) => `<ellipse cx="57" cy="92" rx="20" ry="16" fill="${k.light}"/>`,
  face: (k) =>
    k.eye(47, 56, 8.5) +
    k.eye(73, 56, 8.5) +
    `<path d="M50 74Q60 80 70 74" fill="none" stroke="#2a2238" stroke-width="${lw(k)}" stroke-linecap="round"/><path d="M53 76L55 82L58 77Z M62 77L65 82L67 76Z" fill="#fff" stroke="#2a2238" stroke-width="1.5"/>`,
};
