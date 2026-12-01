/**
 * The Basics collection (free starter look): tee, hoodie, cap, beanie,
 * round glasses, mug, backpack and the sky background. Drawn to the part
 * art rules in 256-unit canvas space against `AVATAR_ANCHORS`.
 */
import { PART_OUTLINE_WIDTH } from '../avatar-anchors.js';
import type { AvatarPartDef, PartKit } from '../avatar-parts.registry.js';
import { NECK_BASE_Y, NECK_HALF, TORSO_D, torsoFoldsSvg } from '../bust.js';

/** Outline attributes: `k.outline` at 2.4, round joins and caps. */
export const ol = (k: PartKit, width = PART_OUTLINE_WIDTH): string =>
  `stroke="${k.outline}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"`;

/**
 * Centre of the Adventurer face (x). The head is drawn turned slightly to
 * the viewer's right, so it sits left of the canvas centre.
 */
export const FACE_X = 122;

/**
 * A front-view cap: crown dome over the skull and a brim reaching to the
 * viewer's right (the way the Adventurer head turns). `panel` draws on the
 * front of the crown, before the brim.
 */
export function capSvg(
  k: PartKit,
  crown: string,
  brim: string,
  panel = '',
): string {
  const x = FACE_X;
  return (
    // crown
    `<path d="M${x - 52} 80C${x - 54} 46 ${x - 30} 28 ${x + 2} 28C${x + 34} 28 ${x + 56} 46 ${x + 54} 78C${x + 24} 70 ${x - 22} 70 ${x - 52} 80Z" fill="${crown}" ${ol(k)}/>` +
    // side panel shade + seams
    `<path d="M${x + 28} 34C${x + 46} 44 ${x + 54} 58 ${x + 54} 76C${x + 46} 74 ${x + 40} 73 ${x + 34} 72C${x + 36} 58 ${x + 34} 44 ${x + 28} 34Z" fill="${k.shade(crown)}"/>` +
    `<path d="M${x + 2} 29C${x + 6} 42 ${x + 6} 58 ${x + 4} 71M${x - 26} 37C${x - 34} 50 ${x - 36} 62 ${x - 36} 74" fill="none" ${ol(k, 1.6)}/>` +
    panel +
    // button
    `<circle cx="${x + 2}" cy="28" r="4" fill="${crown}" ${ol(k)}/>` +
    // brim: underside shade, then the top
    `<path d="M${x - 50} 80C${x - 20} 70 ${x + 40} 68 ${x + 76} 82C${x + 70} 92 ${x + 40} 96 ${x + 4} 94C${x - 24} 92 ${x - 42} 88 ${x - 50} 80Z" fill="${k.shade(brim)}" ${ol(k)}/>` +
    `<path d="M${x - 50} 80C${x - 20} 70 ${x + 40} 68 ${x + 76} 82C${x + 60} 86 ${x + 30} 87 ${x + 2} 86C${x - 22} 85 ${x - 40} 84 ${x - 50} 80Z" fill="${brim}" ${ol(k)}/>`
  );
}

/** Tee: cream body over the bust with collar, cuffs and a star in the shirt colour. */
function tee(k: PartKit): string {
  const body = '#f6f1e7';
  const cx = k.anchors.chin[0];
  const y = NECK_BASE_Y;
  const a = NECK_HALF + 2;
  const [sx, sy] = k.anchors.chest;
  const star = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? 4.2 : 10;
    const t = (Math.PI / 5) * i - Math.PI / 2;
    return `${(sx + r * Math.cos(t)).toFixed(1)} ${(sy + 4 + r * Math.sin(t)).toFixed(1)}`;
  }).join('L');
  return (
    `<path d="${TORSO_D}" fill="${body}" ${ol(k)}/>` +
    torsoFoldsSvg(body) +
    // sleeve cuffs, across each arm down to its fold
    `<path d="M39.6 232L70.4 236V244L39 240Z" fill="${k.shirt}" ${ol(k)}/>` +
    `<path d="M216.4 232L185.6 236V244L217 240Z" fill="${k.shirt}" ${ol(k)}/>` +
    // ringer collar around the neckline
    `<path d="M${cx - a} ${y}Q${cx} ${y + 22} ${cx + a} ${y}L${cx + a + 5} ${y + 0.4}Q${cx} ${y + 32} ${cx - a - 5} ${y + 0.4}Z" fill="${k.shirt}" ${ol(k)}/>` +
    `<path d="M${star}Z" fill="${k.shirt}" ${ol(k)}/>`
  );
}

/** Hoodie (slate) with the hood lying around the neck, drawstrings and a pocket. */
function hoodie(k: PartKit): string {
  const c = '#5b6b8c';
  const cx = k.anchors.chin[0];
  const nl = cx - NECK_HALF;
  const nr = cx + NECK_HALF;
  const y = NECK_BASE_Y;
  return (
    `<path d="${TORSO_D}" fill="${c}" ${ol(k)}/>` +
    torsoFoldsSvg(c) +
    // hood lying on the shoulders, rising beside the neck
    `<path d="M${nl - 26} ${y + 12}C${nl - 26} ${y - 4} ${nl - 10} ${y - 16} ${nl} ${y - 18}V${y + 6}Z" fill="${c}" ${ol(k)}/>` +
    `<path d="M${nr + 26} ${y + 12}C${nr + 26} ${y - 4} ${nr + 10} ${y - 16} ${nr} ${y - 18}V${y + 6}Z" fill="${c}" ${ol(k)}/>` +
    // hood rim (inside shade) around the front of the neck
    `<path d="M${nl - 26} ${y + 12}C${nl - 22} ${y + 4} ${nl - 8} ${y + 2} ${nl} ${y + 6}Q${cx} ${y + 30} ${nr} ${y + 6}C${nr + 8} ${y + 2} ${nr + 22} ${y + 4} ${nr + 26} ${y + 12}C${nr + 12} ${y + 14} ${nr + 4} ${y + 30} ${cx} ${y + 36}C${nl - 4} ${y + 30} ${nl - 12} ${y + 14} ${nl - 26} ${y + 12}Z" fill="${k.shade(c)}" ${ol(k)}/>` +
    // drawstrings
    `<path d="M${cx - 8} ${y + 28}C${cx - 10} ${y + 38} ${cx - 8} ${y + 46} ${cx - 10} ${y + 54}M${cx + 8} ${y + 28}C${cx + 10} ${y + 38} ${cx + 8} ${y + 46} ${cx + 10} ${y + 52}" fill="none" stroke="#e8ecf4" stroke-width="3" stroke-linecap="round"/>` +
    `<rect x="${cx - 12.5}" y="${y + 53}" width="5" height="7" rx="1.5" fill="#e8ecf4" ${ol(k, 1.6)}/>` +
    `<rect x="${cx + 7.5}" y="${y + 51}" width="5" height="7" rx="1.5" fill="#e8ecf4" ${ol(k, 1.6)}/>` +
    // kangaroo pocket
    `<path d="M${cx - 34} 258L${cx - 30} 236Q${cx - 26} 230 ${cx - 18} 230H${cx + 18}Q${cx + 26} 230 ${cx + 30} 236L${cx + 34} 258" fill="${k.shade(c)}" ${ol(k)}/>`
  );
}

/** Knit beanie (mustard) with a ribbed cuff and a pompom. */
function beanie(k: PartKit): string {
  const c = '#f2b134';
  const x = FACE_X;
  const ribs = Array.from(
    { length: 11 },
    (_, i) => `M${x - 45 + i * 9} ${69 + Math.abs(i - 5) * 0.4}v13`,
  ).join('');
  return (
    `<circle cx="${x + 2}" cy="22" r="11" fill="#fff3d6" ${ol(k)}/>` +
    `<path d="M${x - 50} 70C${x - 54} 40 ${x - 28} 26 ${x + 2} 26C${x + 32} 26 ${x + 56} 40 ${x + 52} 70Z" fill="${c}" ${ol(k)}/>` +
    `<path d="M${x + 26} 31C${x + 44} 40 ${x + 52} 52 ${x + 52} 68H${x + 36}C${x + 36} 54 ${x + 34} 42 ${x + 26} 31Z" fill="${k.shade(c)}"/>` +
    // cuff
    `<path d="M${x - 54} 70Q${x} 62 ${x + 56} 70L${x + 56} 84Q${x} 78 ${x - 54} 86Z" fill="${c}" ${ol(k)}/>` +
    `<path d="${ribs}" fill="none" stroke="${k.shade(c)}" stroke-width="2.4" stroke-linecap="round"/>`
  );
}

/** Round tortoiseshell glasses on the eye line. */
function roundGlasses(k: PartKit): string {
  const y = k.anchors.eyeLine - 6;
  const lx = 98;
  const rx = 141;
  const r = 15;
  const frame = '#a0522d';
  const ring = (cx: number) =>
    `<circle cx="${cx}" cy="${y}" r="${r}" fill="#cfeaff" fill-opacity=".35" stroke="${k.outline}" stroke-width="7"/>` +
    `<circle cx="${cx}" cy="${y}" r="${r}" fill="none" stroke="${frame}" stroke-width="2.6"/>` +
    // glint
    `<path d="M${cx - 8} ${y - 4}Q${cx - 7} ${y - 8} ${cx - 3} ${y - 9}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`;
  const bridge = `M${lx + r} ${y - 2}Q${(lx + rx) / 2} ${y - 7} ${rx - r} ${y - 2}`;
  return (
    `<path d="M${lx - r} ${y - 2}L${lx - r - 6} ${y - 4}M${rx + r} ${y - 2}L${rx + r + 13} ${y - 6}" fill="none" stroke="${k.outline}" stroke-width="5.4" stroke-linecap="round"/>` +
    `<path d="M${lx - r} ${y - 2}L${lx - r - 6} ${y - 4}M${rx + r} ${y - 2}L${rx + r + 13} ${y - 6}" fill="none" stroke="${frame}" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="${bridge}" fill="none" stroke="${k.outline}" stroke-width="6" stroke-linecap="round"/>` +
    `<path d="${bridge}" fill="none" stroke="${frame}" stroke-width="2" stroke-linecap="round"/>` +
    ring(lx) +
    ring(rx)
  );
}

/** Steaming mug held at the hand anchor (the hand is drawn over it). */
function mug(k: PartKit): string {
  const [hx, hy] = k.anchors.hand;
  const c = '#f7f1e3';
  const top = hy - 26;
  const bot = hy + 22;
  return (
    // steam
    `<path d="M${hx - 6} ${top - 6}c-5-5 5-8 0-14M${hx + 6} ${top - 6}c-5-5 5-8 0-14" fill="none" stroke="#b9b2c9" stroke-width="2.4" stroke-linecap="round"/>` +
    // handle
    `<path d="M${hx + 17} ${top + 10}c12-2 15 6 14 12s-4 12-14 12" fill="none" stroke="${k.outline}" stroke-width="9" stroke-linecap="round"/>` +
    `<path d="M${hx + 17} ${top + 10}c12-2 15 6 14 12s-4 12-14 12" fill="none" stroke="${c}" stroke-width="4.2" stroke-linecap="round"/>` +
    // body with its shaded side and a red band
    `<path d="M${hx - 18} ${top}V${bot - 4}q0 4 4 4h28q4 0 4-4V${top}Z" fill="${c}" ${ol(k)}/>` +
    `<path d="M${hx + 9} ${top + 2}V${bot - 1.4}h4q3.6 0 3.6-4V${top + 2}Z" fill="${k.shade(c)}"/>` +
    `<path d="M${hx - 18} ${top + 12}h36v7h-36Z" fill="#e5484d" ${ol(k, 1.6)}/>` +
    // rim with coffee
    `<ellipse cx="${hx}" cy="${top}" rx="18" ry="4.5" fill="#6b3e26" ${ol(k)}/>`
  );
}

/**
 * Backpack (green) behind the bust, a little narrower than the shoulders:
 * its rounded top, grab loop and zip pulls peek out between head and
 * shoulders.
 */
function backpack(k: PartKit): string {
  const c = '#2e9e6b';
  const sh = k.shade(c);
  return (
    // grab loop
    `<path d="M108 112q20-20 40 0" fill="none" stroke="${k.outline}" stroke-width="8.4" stroke-linecap="round"/>` +
    `<path d="M108 112q20-20 40 0" fill="none" stroke="${sh}" stroke-width="3.6" stroke-linecap="round"/>` +
    // body, shaded on the right
    `<path d="M58 220V150q0-38 38-38h64q38 0 38 38v70Z" fill="${c}" ${ol(k)}/>` +
    `<path d="M168 114q28 8 28 36v70h-12v-70q0-22-16-36Z" fill="${sh}"/>` +
    // zip seam with two pulls
    `<path d="M68 170q4-40 40-44h40q36 4 40 44" fill="none" ${ol(k, 1.8)}/>` +
    `<path d="M70 150l-6 12M186 150l6 12" fill="none" stroke="#f2b134" stroke-width="4.6" stroke-linecap="round"/>` +
    `<path d="M70 150l-6 12M186 150l6 12" fill="none" ${ol(k, 1.4)}/>`
  );
}

/** Backpack straps over the shoulders (drawn in front of the bust). */
function backpackStraps(k: PartKit): string {
  const c = '#2e9e6b';
  const cx = k.anchors.chin[0];
  const strap = (x1: number, x2: number) =>
    `<path d="M${x1 - 6} ${NECK_BASE_Y + 1}H${x1 + 6}L${x2 + 6} 258H${x2 - 6}Z" fill="${k.shade(c)}" ${ol(k)}/>` +
    `<rect x="${x2 - 7}" y="226" width="14" height="8" rx="2" fill="#f2b134" ${ol(k, 1.6)}/>`;
  return (
    strap(cx - NECK_HALF - 16, cx - 42) + strap(cx + NECK_HALF + 16, cx + 42)
  );
}

/** Sky: flat blue, a sun, two clouds and a hill line. */
function sky(k: PartKit): string {
  const cloud = (x: number, y: number, s: number) =>
    `<path d="M${x} ${y}h${30 * s}a${8 * s} ${8 * s} 0 0 0-${6 * s}-${13 * s}a${11 * s} ${11 * s} 0 0 0-${20 * s}-${3 * s}a${8 * s} ${8 * s} 0 0 0-${4 * s} ${16 * s}Z" fill="#fff" ${ol(k)}/>`;
  return (
    `<rect width="256" height="256" fill="#9bd4f5"/>` +
    `<path d="M0 0H256V96Q128 64 0 96Z" fill="#b7e1f8"/>` +
    `<circle cx="222" cy="36" r="18" fill="#ffd75e" ${ol(k)}/>` +
    cloud(12, 60, 1.1) +
    cloud(206, 120, 1) +
    `<path d="M-4 260V206Q40 188 80 204T170 200T260 196V260Z" fill="#8fd18a" ${ol(k)}/>`
  );
}

export const BASICS_PARTS: Record<string, AvatarPartDef> = {
  'top.tee': { layer: 'body', svg: tee },
  'top.hoodie': { layer: 'body', svg: hoodie },
  'hat.cap': {
    layer: 'head-front',
    hidesHair: false,
    svg: (k) => capSvg(k, '#e5484d', '#e5484d'),
  },
  'hat.beanie': { layer: 'head-front', hidesHair: false, svg: beanie },
  'glasses.round': {
    layer: 'head-front',
    hidesGlasses: true,
    svg: roundGlasses,
  },
  'held.mug': { layer: 'front', svg: mug },
  'back.backpack': { layer: 'back', svg: backpack, svgFront: backpackStraps },
  'background.sky': { layer: 'background', svg: sky },
};
