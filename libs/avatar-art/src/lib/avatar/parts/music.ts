/**
 * The Music collection: headphones, a cartoon electric guitar, band tee,
 * guitar case, microphone, star shades, a note necklace and the stage
 * background. Fictional instruments and band art only (no text, no logos).
 * Drawn to the part art rules in 256-unit canvas space against
 * `AVATAR_ANCHORS`.
 */
import type { AvatarPartDef, PartKit } from '../avatar-parts.registry.js';
import { NECK_BASE_Y, NECK_HALF, TORSO_D, torsoFoldsSvg } from '../bust.js';
import { ol } from './basics.js';
import { tube } from './helpers.js';

const PINK = '#ff4fa3';
const GOLD = '#f5b301';
const CREAM = '#f6f1e7';

/** A chubby star centred at (x, y): outer radius r, inner `r * inner`. */
function chubbyStar(x: number, y: number, r: number, inner = 0.55): string {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const d = i % 2 ? r * inner : r;
    const t = (Math.PI / 5) * i - Math.PI / 2;
    return `${(x + d * Math.cos(t)).toFixed(1)} ${(y + d * Math.sin(t)).toFixed(1)}`;
  });
  return `M${pts.join('L')}Z`;
}

/** Pink over-ear headphones: padded band and big round cups with cream cushions. */
function headphones(k: PartKit): string {
  const band = `M72 106C66 56 96 36 126 36C158 36 186 54 182 106`;
  const cup = (x: number, dir: 1 | -1) =>
    // cushion on the head side, then the cup
    `<ellipse cx="${x - 5 * dir}" cy="110" rx="9" ry="19" fill="${CREAM}" ${ol(k)}/>` +
    `<circle cx="${x + 3 * dir}" cy="110" r="16" fill="${PINK}" ${ol(k)}/>` +
    `<circle cx="${x + 3 * dir}" cy="110" r="9" fill="${k.shade(PINK)}"/>` +
    `<circle cx="${x + 3 * dir}" cy="110" r="4" fill="${CREAM}" ${ol(k, 1.6)}/>`;
  return (
    tube(band, k, '#3a3550', 5) +
    // padded top section
    `<path d="M100 39Q126 29 152 39L150 49Q126 41 102 49Z" fill="${PINK}" ${ol(k)}/>` +
    cup(72, -1) +
    cup(182, 1)
  );
}

/** Body centre and angle of the guitar, so its neck runs through the hand. */
function guitarPose(k: PartKit): { x: number; y: number; deg: number } {
  const [hx, hy] = k.anchors.hand;
  const x = 112;
  const y = 236;
  return { x, y, deg: (Math.atan2(hy - y, hx - x) * 180) / Math.PI };
}

/**
 * A cartoon electric guitar (fictional wave-shaped body) slung across the
 * chest; the hand holds its neck. Drawn along +x, then rotated into place.
 */
function guitar(k: PartKit): string {
  const { x, y, deg } = guitarPose(k);
  const body = '#f97316';
  const wood = '#b7793f';
  const frets = [40, 54, 66, 77, 87, 96]
    .map((fx) => `M${fx} -4.4v8.8`)
    .join('');
  return (
    `<g transform="translate(${x} ${y}) rotate(${deg.toFixed(2)})">` +
    // neck and headstock
    `<rect x="18" y="-5" width="90" height="10" rx="2" fill="${wood}" ${ol(k)}/>` +
    `<path d="${frets}" stroke="${k.shade(wood)}" stroke-width="1.6"/>` +
    `<path d="M106 -7L128 -12Q134 -6 128 0L132 8Q120 10 106 7Z" fill="#2a2238" ${ol(k)}/>` +
    `<circle cx="116" cy="-11" r="2.4" fill="${CREAM}" ${ol(k, 1.2)}/>` +
    `<circle cx="124" cy="-13" r="2.4" fill="${CREAM}" ${ol(k, 1.2)}/>` +
    `<circle cx="120" cy="10" r="2.4" fill="${CREAM}" ${ol(k, 1.2)}/>` +
    // body: a wave with a big lower bout and two horns towards the neck
    `<path d="M22 -7C30 -18 28 -32 14 -30C4 -28 2 -20 -8 -22C-26 -28 -42 -16 -40 4C-38 22 -20 30 -6 26C6 22 10 32 22 28C32 24 28 14 22 8Z" fill="${body}" ${ol(k)}/>` +
    `<path d="M-38 10C-34 22 -20 28 -6 24C6 20 12 30 22 26C14 32 6 24 -6 28C-22 32 -36 24 -38 10Z" fill="${k.shade(body)}"/>` +
    // pickguard, pickups, bridge, knobs and strings
    `<path d="M-20 -14C-8 -20 6 -12 10 -4C6 6 -6 14 -16 10Z" fill="${CREAM}" ${ol(k, 1.6)}/>` +
    `<rect x="-4" y="-8" width="6" height="16" rx="1.5" fill="#2a2238"/>` +
    `<rect x="-16" y="-8" width="6" height="16" rx="1.5" fill="#2a2238"/>` +
    `<rect x="-28" y="-7" width="4" height="14" rx="1" fill="#c7ced9" ${ol(k, 1.2)}/>` +
    `<circle cx="-24" cy="16" r="2.8" fill="${GOLD}" ${ol(k, 1.2)}/>` +
    `<circle cx="-14" cy="20" r="2.8" fill="${GOLD}" ${ol(k, 1.2)}/>` +
    `<path d="M-26 -3H108M-26 0H108M-26 3H108" stroke="#e8ecf4" stroke-width=".8"/>` +
    `</g>`
  );
}

/** Black band tee: a pink record cut by a lightning bolt, with two stars. */
function bandTee(k: PartKit): string {
  const c = '#26222e';
  const cx = k.anchors.chin[0];
  const y = NECK_BASE_Y;
  const a = NECK_HALF + 2;
  const gy = k.anchors.chest[1] + 8;
  return (
    `<path d="${TORSO_D}" fill="${c}" ${ol(k)}/>` +
    torsoFoldsSvg(c) +
    `<path d="M${cx - a} ${y}Q${cx} ${y + 22} ${cx + a} ${y}L${cx + a + 5} ${y + 0.4}Q${cx} ${y + 32} ${cx - a - 5} ${y + 0.4}Z" fill="#4b4558" ${ol(k)}/>` +
    // the graphic: a record, a bolt through it, two stars
    `<circle cx="${cx}" cy="${gy}" r="20" fill="${PINK}" ${ol(k)}/>` +
    `<circle cx="${cx}" cy="${gy}" r="13" fill="none" stroke="${k.shade(PINK)}" stroke-width="2"/>` +
    `<circle cx="${cx}" cy="${gy}" r="4" fill="${c}"/>` +
    `<path d="M${cx + 6} ${gy - 28}L${cx - 12} ${gy + 2}H${cx - 1}L${cx - 8} ${gy + 28}L${cx + 14} ${gy - 6}H${cx + 2}Z" fill="#ffd23f" ${ol(k)}/>` +
    `<path d="${chubbyStar(cx - 34, gy - 10, 6)}" fill="#22d3ee" ${ol(k, 1.6)}/>` +
    `<path d="${chubbyStar(cx + 34, gy + 4, 6)}" fill="#22d3ee" ${ol(k, 1.6)}/>`
  );
}

const CASE = '#3b2f3f';

/**
 * A guitar case on the back, its neck end poking up over the left shoulder.
 * Drawn upright (body at the origin, neck up), then tilted into place.
 */
function guitarCase(k: PartKit): string {
  const sh = k.shade(CASE);
  return (
    `<g transform="translate(150 252) rotate(-40)">` +
    `<path d="M-34 0C-38 -30 -30 -50 -22 -60C-28 -76 -26 -96 -14 -104L-12 -184Q0 -196 12 -184L14 -104C26 -96 28 -76 22 -60C30 -50 38 -30 34 0C34 24 -34 24 -34 0Z" fill="${CASE}" ${ol(k)}/>` +
    `<path d="M6 -186Q10 -186 12 -184L14 -104C26 -96 28 -76 22 -60C30 -50 38 -30 34 0L26 0C28 -30 22 -50 14 -60C20 -76 18 -96 6 -104Z" fill="${sh}"/>` +
    // tan trim and two latches
    `<path d="M-8 -180V-108M-8 -60V-6" fill="none" stroke="#d6a35c" stroke-width="2.4" stroke-linecap="round"/>` +
    `<rect x="-12" y="-152" width="8" height="10" rx="2" fill="${GOLD}" ${ol(k, 1.6)}/>` +
    `<rect x="-12" y="-170" width="8" height="10" rx="2" fill="${GOLD}" ${ol(k, 1.6)}/>` +
    `</g>`
  );
}

/** The case's strap across the chest, from the left shoulder, with a buckle. */
function guitarCaseStrap(k: PartKit): string {
  const cx = k.anchors.chin[0];
  const x1 = cx - NECK_HALF - 16;
  const x2 = cx + 52;
  return (
    `<path d="M${x1 - 7} ${NECK_BASE_Y + 1}L${x1 + 7} ${NECK_BASE_Y}L${x2 + 8} 258H${x2 - 10}Z" fill="#8a5a3c" ${ol(k)}/>` +
    `<path d="M${x1 + 2} ${NECK_BASE_Y + 4}L${x2 + 1} 256" stroke="${k.shade('#8a5a3c')}" stroke-width="1.6" stroke-dasharray="3 3"/>` +
    `<rect x="${cx + 6}" y="212" width="16" height="12" rx="2" fill="${GOLD}" transform="rotate(38 ${cx + 14} 218)" ${ol(k)}/>`
  );
}

/** Handheld microphone: a silver mesh head on a black grip, with a pink ring. */
function mic(k: PartKit): string {
  const [hx, hy] = k.anchors.hand;
  const grip = '#2f3445';
  const head = '#c7ced9';
  const tx = hx - 12;
  const ty = hy - 44;
  return (
    `<path d="M${hx - 6} ${hy - 20}L${hx + 4} ${hy + 22}H${hx + 12}L${hx + 6} ${hy - 22}Z" fill="${grip}" ${ol(k)}/>` +
    `<path d="M${hx - 8} ${hy - 26}L${hx + 8} ${hy - 28}L${hx + 7} ${hy - 20}L${hx - 6} ${hy - 18}Z" fill="${PINK}" ${ol(k)}/>` +
    `<circle cx="${tx + 10}" cy="${ty + 4}" r="14" fill="${head}" ${ol(k)}/>` +
    `<path d="M${tx + 18} ${ty - 6}A14 14 0 0 1 ${tx + 16} ${ty + 16}A12 14 0 0 0 ${tx + 18} ${ty - 6}Z" fill="${k.shade(head)}"/>` +
    `<path d="M${tx - 2} ${ty}H${tx + 23}M${tx - 2} ${ty + 8}H${tx + 23}M${tx + 4} ${ty - 9}V${ty + 16}M${tx + 12} ${ty - 10}V${ty + 18}" fill="none" stroke="${k.shade(head)}" stroke-width="1.6" stroke-linecap="round"/>` +
    `<circle cx="${tx + 10}" cy="${ty + 4}" r="14" fill="none" ${ol(k)}/>` +
    `<path d="M${tx + 2} ${ty - 3}q2-5 7-6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`
  );
}

/** Star-shaped shades with gold frames and pink lenses (replace the base glasses). */
function starShades(k: PartKit): string {
  const y = k.anchors.eyeLine - 6;
  const lx = 94;
  const rx = 134;
  const r = 18;
  const lens = (x: number) =>
    `<path d="${chubbyStar(x, y, r)}" fill="${PINK}" fill-opacity=".7" stroke="${k.outline}" stroke-width="7" stroke-linejoin="round"/>` +
    `<path d="${chubbyStar(x, y, r)}" fill="none" stroke="${GOLD}" stroke-width="2.6" stroke-linejoin="round"/>` +
    `<path d="M${x - 7} ${y - 3}l4-4" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`;
  return (
    tube(`M${rx + 17} ${y - 5}L${rx + 34} ${y - 8}`, k, GOLD, 2) +
    tube(
      `M${lx + 16} ${y - 4}Q${(lx + rx) / 2} ${y - 9} ${rx - 16} ${y - 4}`,
      k,
      GOLD,
      2,
    ) +
    lens(lx) +
    lens(rx)
  );
}

/** A gold chain around the neck with an eighth-note pendant. */
function noteNecklace(k: PartKit): string {
  const cx = k.anchors.chin[0];
  const y = NECK_BASE_Y;
  const top = k.anchors.chest[1] - 16;
  const chain = `M${cx - NECK_HALF - 6} ${y + 1}Q${cx - 14} ${top + 4} ${cx} ${top}Q${cx + 14} ${top + 4} ${cx + NECK_HALF + 6} ${y + 1}`;
  return (
    `<path d="${chain}" fill="none" stroke="${k.outline}" stroke-width="4.6" stroke-linecap="round"/>` +
    `<path d="${chain}" fill="none" stroke="${GOLD}" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 1.6"/>` +
    `<circle cx="${cx}" cy="${top + 1}" r="3" fill="none" stroke="${GOLD}" stroke-width="1.8"/>` +
    // the note: stem, flag and head
    `<path d="M${cx + 1} ${top + 4}h4v22h-4Z" fill="${GOLD}" ${ol(k, 1.8)}/>` +
    `<path d="M${cx + 5} ${top + 4}C${cx + 10} ${top + 8} ${cx + 16} ${top + 12} ${cx + 12} ${top + 22}C${cx + 12} ${top + 16} ${cx + 9} ${top + 13} ${cx + 5} ${top + 12}Z" fill="${GOLD}" ${ol(k, 1.8)}/>` +
    `<ellipse cx="${cx - 2}" cy="${top + 27}" rx="7" ry="5" transform="rotate(-20 ${cx - 2} ${top + 27})" fill="${GOLD}" ${ol(k, 1.8)}/>` +
    `<path d="M${cx - 6} ${top + 25}q2-2 5-2" fill="none" stroke="#fff3d6" stroke-width="1.8" stroke-linecap="round"/>`
  );
}

/** A stage: dark backdrop, spotlight beams, red curtains and a wooden floor. */
function stage(k: PartKit): string {
  const red = '#c0262d';
  const sh = k.shade(red);
  const curtain = (x: number, dir: 1 | -1) =>
    `<path d="M${x} 0H${x + 46 * dir}C${x + 36 * dir} 60 ${x + 24 * dir} 140 ${x + 38 * dir} 260H${x}Z" fill="${red}" ${ol(k)}/>` +
    `<path d="M${x + 14 * dir} 20C${x + 10 * dir} 100 ${x + 10 * dir} 180 ${x + 16 * dir} 256M${x + 30 * dir} 20C${x + 22 * dir} 100 ${x + 20 * dir} 180 ${x + 28 * dir} 256" fill="none" stroke="${sh}" stroke-width="3.6" stroke-linecap="round"/>`;
  // scalloped valance, drawn right to left along its bottom edge
  const valance = 'a16 10 0 0 1-32 0'.repeat(8);
  const lights = [24, 64, 192, 232]
    .map(
      (x) =>
        `<circle cx="${x}" cy="226" r="3.4" fill="#ffd23f" ${ol(k, 1.4)}/>`,
    )
    .join('');
  return (
    `<rect width="256" height="256" fill="#2d1b4e"/>` +
    `<path d="M70 0H90L150 220H10Z" fill="#fff3b0" fill-opacity=".22"/>` +
    `<path d="M166 0H186L246 220H106Z" fill="#fff3b0" fill-opacity=".22"/>` +
    `<path d="M0 220H256V256H0Z" fill="#8b5a2b" ${ol(k)}/>` +
    `<path d="M0 236H256M60 220L52 256M128 220V256M196 220L204 256" fill="none" stroke="${k.shade('#8b5a2b')}" stroke-width="2"/>` +
    lights +
    curtain(0, 1) +
    curtain(256, -1) +
    `<path d="M0 0H256V14${valance}Z" fill="${red}" ${ol(k)}/>`
  );
}

export const MUSIC_PARTS: Record<string, AvatarPartDef> = {
  'hat.headphones': { layer: 'head-front', hidesHair: false, svg: headphones },
  'held.guitar': { layer: 'front', svg: guitar },
  'top.band-tee': { layer: 'body', svg: bandTee },
  'back.guitar-case': {
    layer: 'back',
    svg: guitarCase,
    svgFront: guitarCaseStrap,
  },
  'held.mic': { layer: 'front', svg: mic },
  'glasses.star-shades': {
    layer: 'head-front',
    hidesGlasses: true,
    svg: starShades,
  },
  'accessory.note-necklace': { layer: 'front', svg: noteNecklace },
  'background.stage': { layer: 'background', svg: stage },
};
