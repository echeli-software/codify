/**
 * Habitats ported from the former avatar background parts (`sky`, `castle`,
 * `night-city`, `arcade`, `stage`) and the flame motif of the former
 * `hat.blaze` reward (`ember-valley`). The art was copied verbatim from the
 * 256×256 part files (since deleted) and is drawn through one scale transform
 * to the 120×120 habitat viewBox, so shapes and outlines keep the original
 * proportions (outline 2.4 → 1.125 on screen). The snapshot in
 * habitats.spec.ts pins it.
 */
import { mixHex, OUTLINE, pixelArt, shadeOf } from './kit.js';

/** 120 / 256: the documented port scale (spec'd in ported.spec.ts). */
export const PORT_SCALE = 0.46875;

const ol = (width = 2.4): string =>
  `stroke="${OUTLINE}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"`;
const k = { outline: OUTLINE, shade: shadeOf };

const CYAN = '#22d3ee';
const PINK = '#ff4fa3';
const LIME = '#a3e635';

function sky(): string {
  const cloud = (x: number, y: number, s: number) =>
    `<path d="M${x} ${y}h${30 * s}a${8 * s} ${8 * s} 0 0 0-${6 * s}-${13 * s}a${11 * s} ${11 * s} 0 0 0-${20 * s}-${3 * s}a${8 * s} ${8 * s} 0 0 0-${4 * s} ${16 * s}Z" fill="#fff" ${ol()}/>`;
  return (
    `<rect width="256" height="256" fill="#9bd4f5"/>` +
    `<path d="M0 0H256V96Q128 64 0 96Z" fill="#b7e1f8"/>` +
    `<circle cx="222" cy="36" r="18" fill="#ffd75e" ${ol()}/>` +
    cloud(12, 60, 1.1) +
    cloud(206, 120, 1) +
    `<path d="M-4 260V206Q40 188 80 204T170 200T260 196V260Z" fill="#8fd18a" ${ol()}/>`
  );
}

function castle(): string {
  const stone = '#a3a8c3';
  const sh = k.shade(stone);
  const merlons = (x: number, y: number, w: number, n: number) =>
    `M${x} ${y}` +
    Array.from({ length: n }, (_, i) => {
      const s = w / n;
      return i % 2 ? `h${s}` : `v-8h${s}v8`;
    }).join('');
  const tower = (x: number, w: number, top: number, roof: string) =>
    `<path d="M${x} 260V${top}${merlons(0, 0, w, 5).replace(/^M0 0/, '')}V260Z" fill="${stone}" ${ol()}/>` +
    `<path d="M${x + w / 2 - 4} ${top + 26}v-6a4 4 0 0 1 8 0v6Z" fill="#2a2238"/>` +
    `<path d="M${x - 4} ${top - 8}L${x + w / 2} ${top - 40}L${x + w + 4} ${top - 8}Z" fill="${roof}" ${ol()}/>` +
    `<path d="M${x + w / 2} ${top - 40}V${top - 54}l12 4-12 4" fill="#f5b301" ${ol(1.6)}/>`;
  return (
    `<rect width="256" height="256" fill="#f6c6a8"/>` +
    `<path d="M0 0H256V120Q128 96 0 120Z" fill="#b9a3e3"/>` +
    `<circle cx="34" cy="40" r="12" fill="#fff3d6" ${ol()}/>` +
    // curtain wall behind
    `<path d="M0 260V164${merlons(0, 0, 256, 21).replace(/^M0 0/, '')}V260Z" fill="${sh}" ${ol()}/>` +
    tower(6, 40, 120, '#5b4bb7') +
    tower(210, 40, 108, '#c0262d') +
    `<path d="M-4 260V214Q60 196 128 210T260 206V260Z" fill="#8fd18a" ${ol()}/>`
  );
}

function nightCity(): string {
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
    `<path d="M214 34a16 16 0 1 0 18 20a13 13 0 1 1-18-20Z" fill="#fff3d6" ${ol()}/>` +
    towers
      .map(
        ([x, w, top, c]) =>
          `<rect x="${x}" y="${top}" width="${w}" height="${260 - top}" fill="${c}" ${ol()}/>` +
          windows(x, w, top),
      )
      .join('') +
    `<rect x="58" y="${170 - 16}" width="2.4" height="16" fill="#c7ced9"/>` +
    `<circle cx="59.2" cy="${170 - 18}" r="3" fill="${PINK}"/>` +
    `<path d="M0 238H256" stroke="${PINK}" stroke-width="3"/>`
  );
}

function arcade(): string {
  const stars = [
    [60, 30],
    [100, 14],
    [150, 22],
    [196, 34],
    [126, 44],
  ]
    .map(
      ([x, y]) =>
        `<rect x="${x}" y="${y}" width="3" height="3" fill="#fde68a"/>`,
    )
    .join('');
  const cabinet = (x: number, body: string, screen: string) =>
    `<path d="M${x} 260V96L${x + 6} 84H${x + 46}L${x + 52} 96V260Z" fill="${body}" ${ol()}/>` +
    `<rect x="${x + 6}" y="90" width="40" height="12" rx="2" fill="${LIME}" ${ol(1.6)}/>` +
    `<rect x="${x + 6}" y="110" width="40" height="34" rx="3" fill="#0f172a" ${ol(1.6)}/>` +
    screen +
    `<path d="M${x - 2} 160L${x + 4} 148H${x + 48}L${x + 54} 160Z" fill="${k.shade(body)}" ${ol()}/>` +
    `<path d="M${x + 16} 154v-8" stroke="${k.outline}" stroke-width="2.4" stroke-linecap="round"/>` +
    `<circle cx="${x + 16}" cy="145" r="3.4" fill="#e5484d" ${ol(1.4)}/>` +
    `<circle cx="${x + 32}" cy="154" r="2.6" fill="#22d3ee" ${ol(1.2)}/>` +
    `<circle cx="${x + 40}" cy="152" r="2.6" fill="#ffd23f" ${ol(1.2)}/>`;
  const floor = Array.from({ length: 9 }, (_, i) => {
    const bx = -96 + i * 56;
    return `M128 196L${bx} 260`;
  }).join('');
  return (
    `<rect width="256" height="256" fill="#1a1033"/>` +
    stars +
    `<path d="M0 6H256" stroke="#ff4fa3" stroke-width="4"/>` +
    `<path d="M0 196H256V256H0Z" fill="#2a1650"/>` +
    `<path d="${floor}M0 212H256M0 232H256" fill="none" stroke="#ff4fa3" stroke-width="1.6" stroke-opacity=".7"/>` +
    `<path d="M0 196H256" stroke="#22d3ee" stroke-width="2.4"/>` +
    cabinet(
      4,
      '#3b2a6b',
      pixelArt(['.#.#.', '#####', '.###.'], { '#': '#ff4fa3' }, 18, 118, 4, OUTLINE, 2.4),
    ) +
    cabinet(
      200,
      '#1e3a8a',
      `<path d="M210 136h6v-8h6v-6h6v14h6v-10h6v10" fill="none" stroke="${LIME}" stroke-width="3" stroke-linejoin="round"/>`,
    )
  );
}

function stage(): string {
  const red = '#c0262d';
  const sh = k.shade(red);
  const curtain = (x: number, dir: 1 | -1) =>
    `<path d="M${x} 0H${x + 46 * dir}C${x + 36 * dir} 60 ${x + 24 * dir} 140 ${x + 38 * dir} 260H${x}Z" fill="${red}" ${ol()}/>` +
    `<path d="M${x + 14 * dir} 20C${x + 10 * dir} 100 ${x + 10 * dir} 180 ${x + 16 * dir} 256M${x + 30 * dir} 20C${x + 22 * dir} 100 ${x + 20 * dir} 180 ${x + 28 * dir} 256" fill="none" stroke="${sh}" stroke-width="3.6" stroke-linecap="round"/>`;
  // scalloped valance, drawn right to left along its bottom edge
  const valance = 'a16 10 0 0 1-32 0'.repeat(8);
  const lights = [24, 64, 192, 232]
    .map(
      (x) =>
        `<circle cx="${x}" cy="226" r="3.4" fill="#ffd23f" ${ol(1.4)}/>`,
    )
    .join('');
  return (
    `<rect width="256" height="256" fill="#2d1b4e"/>` +
    `<path d="M70 0H90L150 220H10Z" fill="#fff3b0" fill-opacity=".22"/>` +
    `<path d="M166 0H186L246 220H106Z" fill="#fff3b0" fill-opacity=".22"/>` +
    `<path d="M0 220H256V256H0Z" fill="#8b5a2b" ${ol()}/>` +
    `<path d="M0 236H256M60 220L52 256M128 220V256M196 220L204 256" fill="none" stroke="${k.shade('#8b5a2b')}" stroke-width="2"/>` +
    lights +
    curtain(0, 1) +
    curtain(256, -1) +
    `<path d="M0 0H256V14${valance}Z" fill="${red}" ${ol()}/>`
  );
}

/** Ember valley: dusk volcanic ground under the hat.blaze flame motif (256-space, x centred at 128). */
function emberValley(): string {
  const x = 128;
  const flame =
    `<path d="M${x} 72C${x - 18} 72 ${x - 24} 58 ${x - 18} 46C${x - 16} 52 ${x - 12} 54 ${x - 10} 52C${x - 14} 40 ${x - 8} 24 ${x + 2} 12C${x + 2} 24 ${x + 8} 30 ${x + 12} 34C${x + 14} 30 ${x + 14} 26 ${x + 12} 22C${x + 24} 32 ${x + 26} 50 ${x + 20} 60C${x + 16} 68 ${x + 10} 72 ${x} 72Z" fill="#ff7a1a" ${ol()}/>` +
    `<path d="M${x} 70C${x - 9} 70 ${x - 12} 62 ${x - 8} 54C${x - 6} 58 ${x - 3} 58 ${x - 2} 56C${x - 4} 48 ${x} 40 ${x + 4} 36C${x + 4} 44 ${x + 10} 48 ${x + 10} 56C${x + 11} 64 ${x + 7} 70 ${x} 70Z" fill="#ffd23f"/>`;
  const sparkle = (sx: number, sy: number, r: number) =>
    `<path d="M${sx} ${sy - r}Q${sx + r * 0.2} ${sy - r * 0.2} ${sx + r} ${sy}Q${sx + r * 0.2} ${sy + r * 0.2} ${sx} ${sy + r}Q${sx - r * 0.2} ${sy + r * 0.2} ${sx - r} ${sy}Q${sx - r * 0.2} ${sy - r * 0.2} ${sx} ${sy - r}Z" fill="#ffd23f" ${ol(1.6)}/>`;
  const dark = '#4a2366';
  return (
    `<rect width="256" height="256" fill="${dark}"/>` +
    `<path d="M0 0H256V120Q128 96 0 120Z" fill="${mixHex(dark, '#c2410c', 0.45)}"/>` +
    `<g transform="translate(0 70) scale(1.5) translate(-42 0)">${flame}</g>` +
    sparkle(40, 50, 9) +
    sparkle(214, 40, 7) +
    sparkle(196, 110, 5) +
    `<path d="M-4 260V196Q50 170 100 200T190 190T260 186V260Z" fill="#3a2230" ${ol()}/>` +
    `<path d="M20 232Q60 220 100 232M130 240Q170 226 220 238" fill="none" stroke="#ff7a1a" stroke-width="3" stroke-linecap="round"/>`
  );
}

const scaled = (inner: string): string =>
  `<g transform="scale(${PORT_SCALE})">${inner}</g>`;

export const PORTED_HABITATS = {
  sky: () => scaled(sky()),
  castle: () => scaled(castle()),
  'night-city': () => scaled(nightCity()),
  arcade: () => scaled(arcade()),
  stage: () => scaled(stage()),
  'ember-valley': () => scaled(emberValley()),
} as const;

/** The unscaled 256-space art, for the parity spec. */
export const PORTED_SOURCE_ART = { sky, castle, 'night-city': nightCity, arcade, stage } as const;
