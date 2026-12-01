/**
 * The Futuristic collection: visor, neon suit, neon hair, jetpack, holo
 * tablet, antenna band, chest core light and the night-city background.
 * Drawn to the part art rules in 256-unit canvas space against
 * `AVATAR_ANCHORS`.
 */
import type { AvatarPartDef, PartKit } from '../avatar-parts.registry.js';
import { NECK_BASE_Y, NECK_HALF, TORSO_D, torsoFoldsSvg } from '../bust.js';
import { FACE_X, ol } from './basics.js';

const CYAN = '#22d3ee';
const PINK = '#ff4fa3';

/** A flat neon line: a colour stroke with no outline. */
const neon = (d: string, color = CYAN, w = 3): string =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

/** Wraparound cyan visor across both eyes. */
function visor(k: PartKit): string {
  const y = k.anchors.eyeLine - 6;
  const band = `M74 ${y - 10}C100 ${y - 18} 150 ${y - 18} 178 ${y - 12}C182 ${y - 4} 182 ${y + 6} 178 ${y + 12}C150 ${y + 8} 100 ${y + 10} 76 ${y + 14}C70 ${y + 6} 70 ${y - 4} 74 ${y - 10}Z`;
  return (
    `<path d="${band}" fill="${CYAN}" fill-opacity=".55" ${ol(k)}/>` +
    // frame rim on the top edge, glint and a pink edge light
    `<path d="M74 ${y - 10}C100 ${y - 18} 150 ${y - 18} 178 ${y - 12}" fill="none" stroke="#5b6b8c" stroke-width="4" stroke-linecap="round"/>` +
    neon(
      `M86 ${y - 4}C104 ${y - 9} 120 ${y - 10} 132 ${y - 10}`,
      '#e0fbff',
      2.4,
    ) +
    neon(`M84 ${y + 9}C110 ${y + 5} 150 ${y + 4} 172 ${y + 7}`, PINK, 2) +
    `<circle cx="178" cy="${y}" r="4.6" fill="#5b6b8c" ${ol(k)}/>`
  );
}

/** Dark bodysuit with cyan neon seams and a collar ring. */
function neonSuit(k: PartKit): string {
  const c = '#1e2240';
  const cx = k.anchors.chin[0];
  const [lx, ly] = k.anchors.shoulderL;
  const [rx, ry] = k.anchors.shoulderR;
  const y = NECK_BASE_Y;
  const a = NECK_HALF + 2;
  return (
    `<path d="${TORSO_D}" fill="${c}" ${ol(k)}/>` +
    torsoFoldsSvg(c) +
    // collar ring
    `<path d="M${cx - a} ${y}Q${cx} ${y + 22} ${cx + a} ${y}L${cx + a + 5} ${y + 0.4}Q${cx} ${y + 32} ${cx - a - 5} ${y + 0.4}Z" fill="#3a4170" ${ol(k)}/>` +
    neon(`M${cx - a - 2} ${y + 3}Q${cx} ${y + 28} ${cx + a + 2} ${y + 3}`) +
    // shoulder seams and a chest chevron
    neon(
      `M${lx - 8} ${ly + 8}C${lx + 6} ${ly - 2} ${lx + 20} ${y + 6} ${cx - a - 8} ${y + 4}`,
    ) +
    neon(
      `M${rx + 8} ${ry + 8}C${rx - 6} ${ry - 2} ${rx - 20} ${y + 6} ${cx + a + 8} ${y + 4}`,
    ) +
    neon(`M${lx + 14} 226L${cx} 244L${rx - 14} 226`, PINK) +
    neon(`M${lx - 14} 230V258M${rx + 14} 230V258`)
  );
}

/**
 * Neon hair (replaces the Adventurer hair): a tall swept quiff in pink with
 * cyan streaks, short at the sides above the ears.
 */
function neonHair(k: PartKit): string {
  const sh = k.shade(PINK);
  return (
    // back volume and the quiff sweeping up to the viewer's right
    `<path d="M80 102C70 76 74 52 90 40C98 22 120 12 142 14C160 6 184 12 192 24C182 22 176 26 174 30C186 40 186 58 178 70C182 80 178 92 172 98C168 86 162 80 154 78C138 86 116 84 100 76C92 82 88 92 86 104Z" fill="${PINK}" ${ol(k)}/>` +
    // shade on the far side and under the quiff
    `<path d="M164 34C178 44 182 60 174 72C176 82 174 90 172 96C168 86 164 80 158 78C166 66 168 48 164 34Z" fill="${sh}"/>` +
    // fringe spikes over the forehead
    `<path d="M100 76C104 66 110 62 118 62C114 70 116 78 120 82M120 82C124 70 132 64 142 64C138 72 140 78 146 82" fill="${PINK}" ${ol(k)}/>` +
    // cyan streaks along the flow
    neon(`M96 46C110 30 132 24 152 24`, CYAN, 3.6) +
    neon(`M104 60C120 46 144 40 168 42`, CYAN, 3.6) +
    neon(`M88 74C88 64 90 58 94 54`, '#ffd1e8', 2.4)
  );
}

const TANK = '#c7ced9';

/** Twin-tank jetpack behind the shoulders, with fins and cyan lights. */
function jetpack(k: PartKit): string {
  const sh = k.shade(TANK);
  const tank = (x: number, fin: 1 | -1) =>
    // fin
    `<path d="M${x + 14 * fin} 160L${x + 26 * fin} 176V200L${x + 14 * fin} 192Z" fill="${PINK}" ${ol(k)}/>` +
    // body with its dome top and shade side
    `<path d="M${x - 14} 220V146Q${x - 14} 124 ${x} 124Q${x + 14} 124 ${x + 14} 146V220Z" fill="${TANK}" ${ol(k)}/>` +
    `<path d="M${x + 5} 128Q${x + 12} 134 ${x + 12} 146V218H${x + 5}Z" fill="${sh}"/>` +
    `<path d="M${x - 14} 156H${x + 14}" fill="none" ${ol(k, 1.8)}/>` +
    `<circle cx="${x - 2}" cy="${142}" r="3.4" fill="${CYAN}" ${ol(k, 1.4)}/>`;
  return (
    `<path d="M70 168H186V206H70Z" fill="#5b6b8c" ${ol(k)}/>` +
    tank(62, -1) +
    tank(194, 1)
  );
}

/** Jetpack harness over the shoulders with a cyan buckle. */
function jetpackFront(k: PartKit): string {
  const cx = k.anchors.chin[0];
  const strap = (x1: number, x2: number) =>
    `<path d="M${x1 - 5} ${NECK_BASE_Y + 2}H${x1 + 5}L${x2 + 5} 258H${x2 - 5}Z" fill="#3a4170" ${ol(k)}/>`;
  return (
    strap(cx - NECK_HALF - 14, cx - 38) +
    strap(cx + NECK_HALF + 14, cx + 38) +
    neon(`M${cx - 38} 238H${cx + 38}`, k.outline, 7) +
    neon(`M${cx - 38} 238H${cx + 38}`, '#3a4170', 3) +
    `<rect x="${cx - 7}" y="232" width="14" height="12" rx="3" fill="${CYAN}" ${ol(k)}/>`
  );
}

/** Holo tablet in the hand, projecting a cyan hologram above it. */
function holoTablet(k: PartKit): string {
  const [hx, hy] = k.anchors.hand;
  const top = hy - 20;
  return (
    // hologram beam and a floating cube
    `<path d="M${hx - 18} ${top}L${hx - 30} ${top - 56}H${hx + 26}L${hx + 16} ${top}Z" fill="${CYAN}" fill-opacity=".28"/>` +
    `<path d="M${hx - 2} ${top - 46}l12 6v14l-12 6-12-6v-14Z" fill="${CYAN}" fill-opacity=".55" stroke="#0e7490" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<path d="M${hx - 14} ${top - 40}l12 6 12-6M${hx - 2} ${top - 34}v14" fill="none" stroke="#0e7490" stroke-width="1.8" stroke-linejoin="round"/>` +
    // tablet slab, screen and bezel light
    `<rect x="${hx - 22}" y="${top}" width="42" height="54" rx="6" fill="#2a3050" ${ol(k)}/>` +
    `<rect x="${hx - 17}" y="${top + 5}" width="32" height="40" rx="3" fill="#0e7490"/>` +
    neon(
      `M${hx - 12} ${top + 12}H${hx + 6}M${hx - 12} ${top + 19}H${hx + 10}`,
      CYAN,
      2.4,
    ) +
    `<circle cx="${hx - 1}" cy="${top + 50}" r="1.8" fill="${PINK}"/>`
  );
}

/** Silver band over the crown with two antennae tipped by glowing balls. */
function antennaBand(k: PartKit): string {
  const x = FACE_X + 3;
  const band = `M${x - 50} 92C${x - 58} 40 ${x + 52} 30 ${x + 50} 86`;
  const antenna = (bx: number, by: number, tx: number, ty: number, c: string) =>
    neon(
      `M${bx} ${by}Q${(bx + tx) / 2} ${ty + 14} ${tx} ${ty}`,
      k.outline,
      5.4,
    ) +
    neon(
      `M${bx} ${by}Q${(bx + tx) / 2} ${ty + 14} ${tx} ${ty}`,
      '#c7ced9',
      2.2,
    ) +
    `<circle cx="${tx}" cy="${ty}" r="9" fill="${c}" fill-opacity=".35"/>` +
    `<circle cx="${tx}" cy="${ty}" r="5.4" fill="${c}" ${ol(k)}/>`;
  return (
    antenna(x - 24, 44, x - 40, 10, CYAN) +
    antenna(x + 22, 42, x + 40, 8, PINK) +
    neon(band, k.outline, 10.4) +
    neon(band, '#c7ced9', 6) +
    `<circle cx="${x - 24}" cy="45" r="5" fill="#5b6b8c" ${ol(k)}/>` +
    `<circle cx="${x + 22}" cy="43" r="5" fill="#5b6b8c" ${ol(k)}/>`
  );
}

/** Glowing core light on the chest: a metal ring with a cyan glow. */
function coreLight(k: PartKit): string {
  const [cx, cy] = k.anchors.chest;
  return (
    `<circle cx="${cx}" cy="${cy}" r="20" fill="${CYAN}" fill-opacity=".25"/>` +
    `<circle cx="${cx}" cy="${cy}" r="13" fill="#5b6b8c" ${ol(k)}/>` +
    `<circle cx="${cx}" cy="${cy}" r="8.4" fill="#a5f3fc" ${ol(k, 1.6)}/>` +
    `<circle cx="${cx}" cy="${cy}" r="4" fill="#fff"/>` +
    [0, 90, 180, 270]
      .map((d) => {
        const t = (d * Math.PI) / 180;
        return `<circle cx="${(cx + 10.6 * Math.cos(t)).toFixed(1)}" cy="${(cy + 10.6 * Math.sin(t)).toFixed(1)}" r="1.4" fill="${k.outline}"/>`;
      })
      .join('')
  );
}

/** Night sky with stars and a moon over a skyline of lit towers. */
function nightCity(k: PartKit): string {
  const stars = [
    [24, 20],
    [70, 40],
    [200, 22],
    [236, 60],
    [150, 12],
    [40, 76],
  ]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#fff3d6"/>`)
    .join('');
  const towers: [number, number, number, string][] = [
    [-4, 40, 150, '#2a3050'],
    [30, 30, 118, '#323a63'],
    [58, 26, 170, '#2a3050'],
    [176, 30, 132, '#2a3050'],
    [204, 26, 100, '#323a63'],
    [228, 32, 160, '#2a3050'],
  ];
  const windows = (x: number, w: number, top: number) =>
    Array.from({ length: 6 }, (_, i) => {
      const wx = x + 6 + (i % 2) * (w - 18);
      const wy = top + 12 + Math.floor(i / 2) * 18;
      return `<rect x="${wx}" y="${wy}" width="6" height="8" fill="${i % 3 ? '#ffd23f' : CYAN}"/>`;
    }).join('');
  return (
    `<rect width="256" height="256" fill="#1b1f3b"/>` +
    `<path d="M0 140Q128 120 256 140V256H0Z" fill="#3b2a6b"/>` +
    stars +
    `<path d="M214 34a16 16 0 1 0 18 20a13 13 0 1 1-18-20Z" fill="#fff3d6" ${ol(k)}/>` +
    towers
      .map(
        ([x, w, top, c]) =>
          `<rect x="${x}" y="${top}" width="${w}" height="${260 - top}" fill="${c}" ${ol(k)}/>` +
          windows(x, w, top),
      )
      .join('') +
    `<rect x="58" y="${170 - 16}" width="2.4" height="16" fill="#c7ced9"/>` +
    `<circle cx="59.2" cy="${170 - 18}" r="3" fill="${PINK}"/>` +
    `<path d="M0 238H256" stroke="${PINK}" stroke-width="3"/>`
  );
}

export const FUTURISTIC_PARTS: Record<string, AvatarPartDef> = {
  'glasses.visor': { layer: 'head-front', hidesGlasses: true, svg: visor },
  'top.neon-suit': { layer: 'body', svg: neonSuit },
  'hair.neon': { layer: 'head-front', svg: neonHair },
  'back.jetpack': { layer: 'back', svg: jetpack, svgFront: jetpackFront },
  'held.holo-tablet': { layer: 'front', svg: holoTablet },
  'hat.antenna-band': {
    layer: 'head-front',
    hidesHair: false,
    svg: antennaBand,
  },
  'accessory.core-light': { layer: 'front', svg: coreLight },
  'background.night-city': { layer: 'background', svg: nightCity },
};
