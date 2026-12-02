/** Frames: rings/borders over a 120×120 viewBox, inset 0–8 units, transparent centre. */
import { FRAME_KEYS, type FrameKey } from '@codify/domain';
import { OL, olw, type DrawOpts } from '../habitats/kit.js';

const rrect = (x: number, y: number, w: number, h: number, r: number): string =>
  `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;

/** A rounded-square ring of width `w` hugging the viewBox edge (transparent centre). */
const ring = (w: number, fill: string, extra = OL): string =>
  `<path fill-rule="evenodd" d="${rrect(0, 0, 120, 120, 8)}${rrect(w, w, 120 - 2 * w, 120 - 2 * w, Math.max(8 - w, 1))}" fill="${fill}" ${extra}/>`;

/** Points spread on the four sides, 4 units in from the edge. */
function perimeter(perSide: number, inset = 4): [number, number][] {
  const pts: [number, number][] = [];
  const span = 120 - inset * 2;
  for (let i = 0; i < perSide; i++) {
    const t = inset + (span * (i + 0.5)) / perSide;
    pts.push([t, inset], [120 - inset, t], [120 - t, 120 - inset], [inset, 120 - t]);
  }
  return pts;
}

function leaves(): string {
  const leaf = ([x, y]: [number, number], i: number) =>
    `<ellipse cx="${x}" cy="${y}" rx="5" ry="2.8" fill="${i % 2 ? '#3f9e4d' : '#56b85f'}" ${olw(0.9)} transform="rotate(${(i * 47) % 180} ${x} ${y})"/>`;
  return ring(4, '#8a5a2b') + perimeter(6).map(leaf).join('');
}

function waves(): string {
  const wave = (y: number, c: string) =>
    `<path d="M0 ${y}${'q6 -5 12 0'.repeat(10)}" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;
  const top = wave(4, '#2ab5c4') + wave(8, '#7fe3ee');
  return (
    top +
    `<g transform="rotate(180 60 60)">${top}</g>` +
    `<g transform="rotate(90 60 60)">${top}</g>` +
    `<g transform="rotate(-90 60 60)">${top}</g>`
  );
}

function clouds(): string {
  const cloud = (x: number, y: number, s: number) =>
    `<path d="M${x} ${y}h${10 * s}a${3 * s} ${3 * s} 0 0 0-${2 * s}-${5 * s}a${4 * s} ${4 * s} 0 0 0-${7 * s}-${1 * s}a${3 * s} ${3 * s} 0 0 0-${1 * s} ${6 * s}Z" fill="#fff" ${olw(1)}/>`;
  return (
    ring(3, '#cfe9fb', olw(0.9)) +
    cloud(8, 8, 1) +
    cloud(60, 6, 0.9) +
    cloud(100, 14, 1) +
    cloud(2, 60, 0.9) +
    cloud(100, 64, 1) +
    cloud(10, 116, 1) +
    cloud(56, 118, 0.9) +
    cloud(98, 114, 1)
  );
}

function stars(): string {
  const star = ([x, y]: [number, number], i: number) => {
    const r = i % 3 ? 3.6 : 4.8;
    const d = Array.from({ length: 10 }, (_, j) => {
      const rr = j % 2 ? r * 0.45 : r;
      const a = (Math.PI / 5) * j - Math.PI / 2;
      return `${(x + rr * Math.cos(a)).toFixed(1)} ${(y + rr * Math.sin(a)).toFixed(1)}`;
    }).join('L');
    return `<path d="M${d}Z" fill="${i % 2 ? '#ffd23f' : '#fff3b0'}" ${olw(0.9)}/>`;
  };
  return ring(2.4, '#3a2d78', olw(0.9)) + perimeter(5, 4.5).map(star).join('');
}

function pixels(): string {
  const cell = (x: number, y: number, i: number) =>
    `<rect x="${x}" y="${y}" width="6" height="6" fill="${['#a3e635', '#22d3ee', '#ff4fa3', '#ffd23f'][i % 4]}" ${olw(0.8)}/>`;
  let out = '';
  for (let i = 0; i < 10; i++) {
    out += cell(i * 12, 0, i) + cell(114 - i * 12, 114, i + 1);
    if (i > 0 && i < 9) out += cell(0, i * 12, i + 2) + cell(114, i * 12, i + 3);
  }
  return out;
}

function circuit(): string {
  const node = (x: number, y: number) =>
    `<circle cx="${x}" cy="${y}" r="2.2" fill="#22d3ee" ${olw(0.8)}/>`;
  return (
    ring(5, '#1b2b3a', olw(1)) +
    `<path d="M10 2.5H40V5.5H56M80 2.5H100M2.5 20V50H5.5V70M117.5 30V60H114.5V90M20 117.5H50V114.5H70M90 117.5H112" fill="none" stroke="#22d3ee" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>` +
    node(40, 4) +
    node(100, 2.5) +
    node(4, 50) +
    node(116, 60) +
    node(50, 116) +
    node(112, 117.5) +
    `<path d="M0 0h10v3H3v7H0Z M120 0h-10v3h7v7h3Z M0 120h10v-3H3v-7H0Z M120 120h-10v-3h7v-7h3Z" fill="#ffd23f"/>`
  );
}

function laurel(): string {
  const leaf = (x: number, y: number, rot: number) =>
    `<ellipse cx="${x}" cy="${y}" rx="5" ry="2.2" fill="#8fbf4a" ${olw(0.9)} transform="rotate(${rot} ${x} ${y})"/>`;
  // two sprigs curving up the sides, leaves pointing towards the top
  const side = (sx: 1 | -1) =>
    Array.from({ length: 8 }, (_, i) => {
      const t = i / 7;
      const x = 60 + sx * (56.5 - 2 * Math.sin(t * Math.PI));
      const y = 104 - t * 88;
      return leaf(Number(x.toFixed(1)), Number(y.toFixed(1)), sx * (-70 + t * 30));
    }).join('');
  return (
    ring(2.2, '#e0b030', olw(0.9)) +
    side(1) +
    side(-1) +
    `<circle cx="60" cy="4.5" r="3.4" fill="#ffd23f" ${olw(0.9)}/>`
  );
}

const DRAW: Record<FrameKey, (o: DrawOpts) => string> = {
  leaves,
  waves,
  clouds,
  stars,
  pixels,
  circuit,
  laurel,
};

export function renderFrameSvg(
  key: FrameKey,
  opts: { idPrefix?: string } = {},
): string {
  const draw = Object.hasOwn(DRAW, key) ? DRAW[key] : undefined;
  if (!draw) throw new Error(`renderFrameSvg: unknown frame "${key}"`);
  return draw({ idPrefix: opts.idPrefix ?? 'frame' });
}

export { FRAME_KEYS };
