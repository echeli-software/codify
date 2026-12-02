import type { SpeciesDef } from './species-kit.js';

export const robo: SpeciesDef = {
  d: 'M30 36H90A16 16 0 0 1 106 52V92A16 16 0 0 1 90 108H30A16 16 0 0 1 14 92V52A16 16 0 0 1 30 36Z',
  top: 36,
  hl: [30, 50],
  eyes: [[44, 61], [76, 61]],
  back: (k) =>
    `<path d="M60 38V18" stroke="#2a2238" stroke-width="${5 + 2 * k.olw}" stroke-linecap="round"/><path d="M60 38V18" stroke="${k.shadeFill}" stroke-width="5" stroke-linecap="round"/><circle class="ol antball" cx="60" cy="15" r="6" fill="${k.sec}"/><rect class="ol" x="6" y="62" width="10" height="20" rx="4" fill="${k.shadeFill}"/><rect class="ol" x="104" y="62" width="10" height="20" rx="4" fill="${k.shadeFill}"/>`,
  inner: (k) =>
    `<rect x="40" y="88" width="40" height="12" rx="4" fill="${k.mixed(0.35)}"/><circle cx="50" cy="94" r="3" fill="#ff6f6f"/><circle cx="60" cy="94" r="3" fill="#ffc83d"/><circle cx="70" cy="94" r="3" fill="${k.sec}"/>`,
  face: (k) =>
    `<rect class="ol" x="26" y="48" width="68" height="32" rx="11" fill="#1e1b2e"/>` +
    (k.sleepy
      ? `<path d="M38 62H50M70 62H82" stroke="${k.sec}" stroke-width="3" stroke-linecap="round"/>`
      : `<g class="blink"><rect x="38" y="55" width="12" height="12" rx="3" fill="${k.sec}"/><rect x="70" y="55" width="12" height="12" rx="3" fill="${k.sec}"/></g>`) +
    `<path d="M52 72Q60 76 68 72" fill="none" stroke="${k.sec}" stroke-width="2.5" stroke-linecap="round"/>`,
};
