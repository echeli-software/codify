import { EGG, lw, type SpeciesDef } from './species-kit.js';

export const dragao: SpeciesDef = {
  d: EGG,
  top: 24,
  hl: [44, 40],
  eyes: [[47, 54], [73, 54]],
  back: (k) =>
    `<g class="wingL"><path class="ol" d="M32 64C18 44 4 46 4 58C10 58 12 64 8 70C16 70 20 76 30 80Z" fill="${k.sec}"/></g><g class="wingR"><path class="ol" d="M88 64C102 44 116 46 116 58C110 58 108 64 112 70C104 70 100 76 90 80Z" fill="${k.sec}"/></g><path class="ol" d="M44 30Q38 12 46 6Q48 18 54 26Z" fill="#fff1d6"/><path class="ol" d="M76 30Q82 12 74 6Q72 18 66 26Z" fill="#fff1d6"/><path d="M88 104C108 108 116 92 110 84" fill="none" stroke="#2a2238" stroke-width="${7 + 2 * k.olw}" stroke-linecap="round"/><path class="tailw" d="M88 104C108 108 116 92 110 84" fill="none" stroke="${k.shadeFill}" stroke-width="7" stroke-linecap="round"/>`,
  inner: (k) =>
    `<ellipse cx="57" cy="94" rx="18" ry="16" fill="${k.mixed(0.45)}"/><path d="M44 88H70M44 96H70M46 104H68" stroke="${k.mixed(0.15)}" stroke-width="2"/>`,
  face: (k) =>
    k.eye(47, 54, 8.5) +
    k.eye(73, 54, 8.5) +
    `<circle cx="55" cy="67" r="1.8" fill="#2a2238"/><circle cx="65" cy="67" r="1.8" fill="#2a2238"/><path d="M50 73Q60 79 70 73" fill="none" stroke="#2a2238" stroke-width="${lw(k)}" stroke-linecap="round"/><path d="M53 75L55 80L57 76Z" fill="#fff" stroke="#2a2238" stroke-width="1.2"/>`,
};
