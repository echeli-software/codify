import { EGG, lw, type SpeciesDef } from './species-kit.js';

export const gato: SpeciesDef = {
  d: EGG,
  top: 24,
  hl: [44, 40],
  eyes: [[46, 58], [74, 58]],
  back: (k) =>
    `<path d="M88 100C112 100 118 74 104 66" fill="none" stroke="#2a2238" stroke-width="${7 + 2 * k.olw}" stroke-linecap="round"/><path class="tailw" d="M88 100C112 100 118 74 104 66" fill="none" stroke="${k.shadeFill}" stroke-width="7" stroke-linecap="round"/><path ${k.ol} d="M36 40L30 8L54 28Z" fill="${k.fill}"/><path d="M37 32L34 16L46 28Z" fill="#ff9ab5"/><path ${k.ol} d="M84 40L90 8L66 28Z" fill="${k.fill}"/><path d="M83 32L86 16L74 28Z" fill="#ff9ab5"/>`,
  inner: (k) =>
    `<rect x="40" y="20" width="7" height="22" rx="3.5" fill="${k.sec}"/><rect x="56" y="16" width="7" height="22" rx="3.5" fill="${k.sec}"/><rect x="72" y="20" width="7" height="22" rx="3.5" fill="${k.sec}"/><ellipse cx="57" cy="94" rx="18" ry="14" fill="${k.light}"/>`,
  face: (k) =>
    k.eye(46, 58, 8.5) +
    k.eye(74, 58, 8.5) +
    `<path d="M57 70L63 70L60 74Z" fill="#ff7a9a"/><path d="M52 76Q56 80 60 76Q64 80 68 76" fill="none" stroke="#2a2238" stroke-width="${lw(k, 1.3, 0.5)}" stroke-linecap="round"/><path d="M30 70H14M30 76L15 80M90 70H106M90 76L105 80" stroke="#2a2238" stroke-width="2" stroke-linecap="round"/>`,
};
