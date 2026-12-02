import { lw, type SpeciesDef } from './species-kit.js';

export const capivara: SpeciesDef = {
  d: 'M30 40H90A22 22 0 0 1 112 62V88A22 22 0 0 1 90 110H30A22 22 0 0 1 8 88V62A22 22 0 0 1 30 40Z',
  top: 40,
  hl: [34, 54],
  eyes: [[40, 60], [80, 60]],
  back: (k) =>
    `<circle ${k.ol} cx="24" cy="44" r="9" fill="${k.shadeFill}"/><circle ${k.ol} cx="96" cy="44" r="9" fill="${k.shadeFill}"/>`,
  inner: () => '',
  face: (k) =>
    `<rect ${k.ol} x="34" y="70" width="52" height="32" rx="15" fill="${k.mixed(0.22)}"/><ellipse cx="51" cy="80" rx="3.2" ry="2.2" fill="#2a2238"/><ellipse cx="69" cy="80" rx="3.2" ry="2.2" fill="#2a2238"/><path d="M53 92Q60 97 67 92" fill="none" stroke="#2a2238" stroke-width="${lw(k, 1.3, 0.5)}" stroke-linecap="round"/>` +
    k.eye(40, 60, 5.5) +
    k.eye(80, 60, 5.5),
};
