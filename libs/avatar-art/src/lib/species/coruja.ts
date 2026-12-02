import { EGG, type SpeciesDef } from './species-kit.js';

export const coruja: SpeciesDef = {
  d: EGG,
  top: 24,
  hl: [44, 40],
  eyes: [[45, 56], [75, 56]],
  back: (k) =>
    `<path class="ol" d="M34 36L28 10L50 28Z" fill="${k.fill}"/><path class="ol" d="M86 36L92 10L70 28Z" fill="${k.fill}"/><ellipse class="ol" cx="26" cy="82" rx="10" ry="20" fill="${k.shadeFill}" transform="rotate(12 26 82)"/><ellipse class="ol" cx="94" cy="82" rx="10" ry="20" fill="${k.shadeFill}" transform="rotate(-12 94 82)"/>`,
  inner: (k) =>
    `<ellipse cx="57" cy="94" rx="22" ry="18" fill="${k.light}"/><path d="M46 88l4 4 4-4M58 94l4 4 4-4M46 102l4 4 4-4" fill="none" stroke="${k.shadeFill}" stroke-width="2"/>`,
  face: (k) =>
    `<circle class="ol" cx="45" cy="56" r="14" fill="${k.mixed(0.6)}"/><circle class="ol" cx="75" cy="56" r="14" fill="${k.mixed(0.6)}"/>` +
    k.eye(45, 56, 8) +
    k.eye(75, 56, 8) +
    `<path class="ol" d="M55 67L65 67L60 77Z" fill="${k.sec}"/>`,
};
