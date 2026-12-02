import type { SpeciesDef } from './species-kit.js';

export const pato: SpeciesDef = {
  d: 'M24 74a36 36 0 1 0 72 0a36 36 0 1 0 -72 0Z',
  top: 38,
  hl: [42, 50],
  eyes: [[46, 64], [74, 64]],
  back: (k) => `<path ${k.ol} d="M56 40Q52 28 60 26Q58 34 64 30Q64 38 60 40Z" fill="${k.fill}"/>`,
  inner: (k) =>
    `<ellipse cx="90" cy="86" rx="12" ry="8" fill="${k.mixed(-0.12)}" transform="rotate(-20 90 86)"/>`,
  face: (k) =>
    k.eye(46, 64, 7.5) +
    k.eye(74, 64, 7.5) +
    `<path ${k.ol} d="M44 80Q60 70 76 80Q60 94 44 80Z" fill="${k.sec}"/><path d="M48 80Q60 84 72 80" fill="none" stroke="#2a2238" stroke-width="2" stroke-linecap="round"/>`,
};
