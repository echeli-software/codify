// Spot illustration scenes (app vivo spec §5.5 / §5.7): the outlined pet
// plus one prop group, composed as a single 160×160 SVG. Props sit beside or
// in front of the pet — pets never grip anything. Props follow the pet art
// rules: flat fills, #2a2238 outline at width 1.6.

import { renderPetSvg, type PetArt } from '@codify/avatar-art';

export const SPOT_SCENES = [
  'empty',
  'search',
  'notFound',
  'error',
  'offline',
  'allDone',
  'locked',
  'welcome1',
  'welcome2',
  'welcome3',
  'birthday',
] as const;

export type SpotScene = (typeof SPOT_SCENES)[number];

const INK = '#2a2238';
/** Outline attributes shared by every prop shape. */
const OL = `stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"`;

interface SceneDef {
  /** Pet box inside the 160×160 scene (the pet svg keeps its own viewBox). */
  pet: { x: number; y: number; size: number };
  mood?: 'sleepy';
  /** Drawn before the pet (behind it). */
  back?: string;
  /** Drawn after the pet (in front of it). */
  front: string;
}

/** A chunky outlined "Z" of edge `s` at (x, y). */
const zee = (x: number, y: number, s: number, delay: number) =>
  `<path class="cdf-spot__float" style="animation-delay:${delay}s" ${OL} fill="#c9b8ff" d="M${x} ${y}h${s}v${s * 0.24}l${-s * 0.6} ${s * 0.52}h${s * 0.6}v${s * 0.24}h${-s}v${-s * 0.24}l${s * 0.6} ${-s * 0.52}h${-s * 0.6}z"/>`;

const CONFETTI: [number, number, number, string][] = [
  // x, y, rotation, fill
  [22, 30, 20, '#ff6b8b'],
  [44, 14, -30, '#ffd23f'],
  [70, 22, 45, '#4cc38a'],
  [98, 10, -15, '#5aa9ff'],
  [122, 26, 30, '#b388ff'],
  [142, 44, -40, '#ff8a3d'],
  [14, 58, 60, '#5aa9ff'],
  [134, 70, 15, '#ffd23f'],
];

const confetti = CONFETTI.map(
  ([x, y, rot, fill], i) =>
    `<rect class="cdf-spot__confetti" style="animation-delay:${(i * 0.18).toFixed(2)}s" ${OL} stroke-width="1" x="${x}" y="${y}" width="7" height="4" rx="1" fill="${fill}" transform="rotate(${rot} ${x + 3.5} ${y + 2})"/>`,
).join('');

/** Shadow on the floor under the pet; follows the theme's text colour. */
const shadow = (cx: number, rx: number) =>
  `<ellipse cx="${cx}" cy="131" rx="${rx}" ry="4.5" fill="currentColor" opacity="0.12"/>`;

const SCENES: Record<SpotScene, SceneDef> = {
  // Asleep with a trail of Zzz.
  empty: {
    pet: { x: 22, y: 36, size: 104 },
    mood: 'sleepy',
    back: shadow(74, 42),
    front: zee(112, 64, 9, 0) + zee(124, 44, 12, 0.6) + zee(138, 20, 15, 1.2),
  },
  // Magnifier held up beside the stubby arm (not gripped).
  search: {
    pet: { x: 8, y: 36, size: 104 },
    back: shadow(60, 42),
    front:
      `<g class="cdf-spot__bob">` +
      `<path ${OL} fill="#9aa8bd" d="M113 110l9-12 5 3.6-9 12z"/>` +
      `<circle ${OL} cx="134" cy="84" r="17" fill="#8a7a5a"/>` +
      `<circle ${OL} cx="134" cy="84" r="12.5" fill="#d6f0ff"/>` +
      `<path d="M127 78a8 8 0 0 1 7-4" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>` +
      `</g>`,
  },
  // A map lying in front, with a question mark floating above.
  notFound: {
    pet: { x: 28, y: 22, size: 104 },
    back: shadow(80, 46),
    front:
      `<path ${OL} fill="#fff3c4" d="M38 126l26-6 24 6 26-6 12 24-26 6-24-6-26 6z"/>` +
      `<path ${OL} fill="none" d="M64 120l10 24M88 126l10 24"/>` +
      `<path d="M50 140q14-10 26-3t24-4" fill="none" stroke="#ff6b8b" stroke-width="1.6" stroke-dasharray="3 3" stroke-linecap="round"/>` +
      `<path d="M104 128l6 6m0-6l-6 6" stroke="#ff6b8b" stroke-width="2" stroke-linecap="round"/>` +
      `<g class="cdf-spot__float-slow">` +
      `<path ${OL} fill="#5aa9ff" d="M124 16c0-8 7-12 13-12s12 4 12 10c0 7-8 8-8 14h-8c0-9 8-10 8-14 0-2-2-4-4-4-3 0-5 2-5 6z"/>` +
      `<circle ${OL} cx="137" cy="36" r="4" fill="#5aa9ff"/>` +
      `</g>`,
  },
  // A cable looped around the body, its plug sparking on the floor.
  error: {
    pet: { x: 28, y: 30, size: 104 },
    back:
      shadow(80, 46) +
      `<path d="M8 136C24 132 30 118 44 108" fill="none" stroke="${INK}" stroke-width="5.6" stroke-linecap="round"/><path d="M8 136C24 132 30 118 44 108" fill="none" stroke="#ff8a3d" stroke-width="2.6" stroke-linecap="round"/>`,
    front:
      `<path d="M38 104C60 92 108 92 124 102S112 124 86 120 42 108 40 118s30 18 66 14" fill="none" stroke="${INK}" stroke-width="5.6" stroke-linecap="round"/>` +
      `<path d="M38 104C60 92 108 92 124 102S112 124 86 120 42 108 40 118s30 18 66 14" fill="none" stroke="#ff8a3d" stroke-width="2.6" stroke-linecap="round"/>` +
      `<rect ${OL} x="104" y="126" width="16" height="12" rx="3" fill="#9aa8bd"/>` +
      `<path ${OL} d="M120 129h6M120 135h6" fill="none"/>` +
      `<path class="cdf-spot__flash" ${OL} fill="#ffd23f" d="M134 116l-6 8h5l-3 8 8-10h-5l3-6z"/>`,
  },
  // Unplugged: the plug lies short of its wall socket; a small cloud drifts.
  offline: {
    pet: { x: 6, y: 36, size: 104 },
    back: shadow(58, 42),
    front:
      `<g class="cdf-spot__drift"><path ${OL} fill="#e8f1ff" d="M108 44a10 10 0 0 1 4-19 13 13 0 0 1 24-2 9 9 0 0 1 12 9 8 8 0 0 1-2 12z"/></g>` +
      `<rect ${OL} x="140" y="88" width="16" height="26" rx="4" fill="#f4efe6"/>` +
      `<path ${OL} d="M146 96v4M150 96v4" fill="none"/>` +
      `<path d="M150 136C140 136 118 138 112 128" fill="none" stroke="${INK}" stroke-width="5.6" stroke-linecap="round"/>` +
      `<path d="M150 136C140 136 118 138 112 128" fill="none" stroke="#9aa8bd" stroke-width="2.6" stroke-linecap="round"/>` +
      `<g class="cdf-spot__wobble"><rect ${OL} x="114" y="104" width="14" height="18" rx="3" fill="#9aa8bd" transform="rotate(-24 121 113)"/>` +
      `<path ${OL} fill="none" d="M125 102l4-6M129 105l4-6"/></g>`,
  },
  // Hop and confetti.
  allDone: {
    pet: { x: 28, y: 32, size: 104 },
    back: `<ellipse class="cdf-spot__shadow-hop" cx="80" cy="131" rx="42" ry="4.5" fill="currentColor" opacity="0.12"/>`,
    front: confetti,
  },
  // A key hanging on a string beside the pet.
  locked: {
    pet: { x: 10, y: 36, size: 104 },
    back: shadow(62, 42),
    front:
      `<g class="cdf-spot__swing">` +
      `<path d="M134 0V58" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>` +
      `<circle ${OL} cx="134" cy="66" r="9" fill="#ffd23f"/>` +
      `<circle ${OL} cx="134" cy="66" r="3.4" fill="#fff8d6"/>` +
      `<path ${OL} fill="#ffd23f" d="M131 75h6v30h-6z"/>` +
      `<path ${OL} fill="#ffd23f" d="M137 92h6v4h-6zM137 99h4v4h-4z"/>` +
      `</g>`,
  },
  // An open book lying in front.
  welcome1: {
    pet: { x: 28, y: 22, size: 104 },
    back: shadow(80, 46),
    front:
      `<path ${OL} fill="#5aa9ff" d="M40 128l40 6 40-6v12l-40 6-40-6z"/>` +
      `<path ${OL} fill="#ffffff" d="M42 124q20-6 38 4v10q-18-8-38-4z"/>` +
      `<path ${OL} fill="#ffffff" d="M118 124q-20-6-38 4v10q18-8 38-4z"/>` +
      `<path d="M50 127q10-2 22 2M50 131q10-2 22 2M88 129q12-4 22-2M88 133q12-4 22-2" fill="none" stroke="#b8b0c8" stroke-width="1.2" stroke-linecap="round"/>`,
  },
  // A streak flame burning beside the pet.
  welcome2: {
    pet: { x: 8, y: 36, size: 104 },
    back: shadow(60, 42),
    front:
      `<ellipse ${OL} cx="134" cy="132" rx="18" ry="5" fill="#8a5a3c"/>` +
      `<g class="cdf-spot__flicker">` +
      `<path ${OL} fill="#ff8a3d" d="M134 130c-14 0-20-10-16-22 3-8 10-12 9-24 9 6 16 16 14 26 3-2 4-6 4-9 6 6 7 14 5 19-2 6-8 10-16 10z"/>` +
      `<path ${OL} fill="#ffd23f" d="M134 130c-7 0-10-5-8-11 2-5 6-7 6-13 5 4 9 9 8 14-1 6-1 10-6 10z"/>` +
      `</g>`,
  },
  // A nest with an egg beside the pet.
  welcome3: {
    pet: { x: 6, y: 36, size: 104 },
    back: shadow(58, 42),
    front:
      `<g class="cdf-spot__wobble"><ellipse ${OL} cx="134" cy="110" rx="10" ry="13" fill="#fff3e0"/>` +
      `<circle cx="130" cy="106" r="1.8" fill="#ffb7c8"/><circle cx="138" cy="112" r="1.4" fill="#ffb7c8"/></g>` +
      `<path ${OL} fill="#b07a4c" d="M112 114q22 8 44 0q2 18-22 20q-24-2-22-20z"/>` +
      `<path d="M116 118q18 6 36 0M118 124q16 5 32 0" fill="none" stroke="#7a5233" stroke-width="1.4" stroke-linecap="round"/>` +
      `<path ${OL} fill="none" d="M110 114l-4-4M158 114l4-5M124 132l-4 3"/>`,
  },
  // A birthday cake with one lit candle beside the pet.
  birthday: {
    pet: { x: 6, y: 36, size: 104 },
    back: shadow(58, 42),
    front:
      `<ellipse ${OL} cx="132" cy="133" rx="24" ry="5" fill="#e6e0f0"/>` +
      `<path ${OL} fill="#ffb7c8" d="M112 108h40v24q-20 5-40 0z"/>` +
      `<path ${OL} fill="#fff3e0" d="M112 108h40v7q-5 6-10 0-5 6-10 0-5 6-10 0-5 6-10 0z"/>` +
      `<path ${OL} fill="#5aa9ff" d="M129.5 92h5v16h-5z"/>` +
      `<path class="cdf-spot__flicker" ${OL} fill="#ffd23f" d="M132 90c-4 0-5-4-3-7 1-2 3-3 3-6 3 3 5 6 4 9-1 3-2 4-4 4z"/>`,
  },
};

/** Composes the scene as a single SVG string (decorative, aria-hidden). */
export function renderSpotSvg(scene: SpotScene, pet: PetArt): string {
  const def = SCENES[scene];
  const { x, y, size } = def.pet;
  const petSvg = renderPetSvg(pet, { mood: def.mood }).replace(
    '<svg ',
    `<svg x="${x}" y="${y}" width="${size}" height="${size}" `,
  );
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" class="cdf-spot__svg" aria-hidden="true" focusable="false">` +
    (def.back ?? '') +
    `<g class="cdf-spot__pet">${petSvg}</g>` +
    `<g data-prop="${scene}">${def.front}</g>` +
    `</svg>`
  );
}
