/**
 * The Around the World collection (spec §7.1): one item each country is
 * proud of, never a flag, costume or stereotype. Brazil's football,
 * Mexico's cempasúchil crown, Japan's maneki-neko charm, Greece's olive
 * wreath, China's red paper lantern, Costa Rica's coffee, Portugal's
 * azulejo tile and the USA's baseball cap. Drawn to the part art rules in
 * 256-unit canvas space against `AVATAR_ANCHORS`.
 */
import type { AvatarPartDef, PartKit } from '../avatar-parts.registry.js';
import { FACE_X, ol } from './basics.js';

const GOLD = '#f5b301';

/** Point at radius r and angle deg (0° = up, clockwise) around (x, y). */
const polar = (x: number, y: number, r: number, deg: number): string => {
  const t = ((deg - 90) * Math.PI) / 180;
  return `${(x + r * Math.cos(t)).toFixed(1)} ${(y + r * Math.sin(t)).toFixed(1)}`;
};

/** Brazil: a classic black-and-white football held at the hand. */
function football(k: PartKit): string {
  const [hx, hy] = k.anchors.hand;
  const x = hx - 6;
  const y = hy - 20;
  const R = 22;
  const dark = '#2b2b3a';
  const angles = [0, 72, 144, 216, 288];
  const centre = `M${angles.map((a) => polar(x, y, 7.5, a)).join('L')}Z`;
  // A pentagon patch of the next ring, cut off by the ball's edge.
  const patch = (a: number) =>
    `M${polar(x, y, 15, a)}L${polar(x, y, 18.6, a - 20)}L${polar(x, y, R, a - 15)}A${R} ${R} 0 0 1 ${polar(x, y, R, a + 15)}L${polar(x, y, 18.6, a + 20)}Z`;
  const seams = angles
    .map(
      (a) =>
        `M${polar(x, y, 7.5, a)}L${polar(x, y, 15, a)}M${polar(x, y, 18.6, a + 20)}L${polar(x, y, R, a + 36)}`,
    )
    .join('');
  return (
    `<circle cx="${x}" cy="${y}" r="${R}" fill="#fafafa" ${ol(k)}/>` +
    `<path d="M${polar(x, y, R, 30)}A${R} ${R} 0 0 1 ${polar(x, y, R, 170)}A${R + 6} ${R + 6} 0 0 0 ${polar(x, y, R, 30)}Z" fill="${k.shade('#fafafa')}"/>` +
    `<path d="${seams}" fill="none" stroke="${dark}" stroke-width="1.6" stroke-linecap="round"/>` +
    `<path d="${centre}${angles.map(patch).join('')}" fill="${dark}" stroke="${dark}" stroke-width="1" stroke-linejoin="round"/>` +
    `<circle cx="${x}" cy="${y}" r="${R}" fill="none" ${ol(k)}/>` +
    `<path d="M${x - 14} ${y - 10}q4-6 10-8" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`
  );
}

/** A round frilly flower: `n` scallops of radius r around (x, y). */
function frilly(x: number, y: number, r: number, n: number, rot = 0): string {
  const pts = Array.from({ length: n }, (_, i) =>
    polar(x, y, r, rot + (360 / n) * i),
  );
  const bump = (r * Math.PI) / n;
  return (
    `M${pts[0]}` +
    pts
      .slice(1)
      .concat(pts[0])
      .map((p) => `A${bump.toFixed(1)} ${bump.toFixed(1)} 0 0 1 ${p}`)
      .join('') +
    'Z'
  );
}

/** Mexico: a crown of cempasúchil (marigold) blossoms and leaves on a vine. */
function marigoldCrown(k: PartKit): string {
  const x = FACE_X + 3;
  const yAt = (fx: number) => 58 + ((fx - x) / 50) ** 2 * 20;
  const leaf = (lx: number, ly: number, deg: number) =>
    `<path d="M${lx} ${ly}q8-8 16 0q-8 8-16 0Z" transform="rotate(${deg} ${lx} ${ly})" fill="#4d9a3a" ${ol(k, 1.6)}/>`;
  const flower = (fx: number, r: number) => {
    const fy = yAt(fx);
    return (
      `<path d="${frilly(fx, fy, r, 11)}" fill="#f97316" ${ol(k, 1.8)}/>` +
      `<path d="${frilly(fx, fy, r * 0.62, 8, 20)}" fill="#fbbf24" ${ol(k, 1.4)}/>` +
      `<circle cx="${fx}" cy="${fy}" r="${(r * 0.22).toFixed(1)}" fill="${k.shade('#f97316')}"/>`
    );
  };
  return (
    `<path d="M${x - 52} ${yAt(x - 52)}Q${x} ${38} ${x + 52} ${yAt(x + 52)}" fill="none" stroke="${k.outline}" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="M${x - 52} ${yAt(x - 52)}Q${x} ${38} ${x + 52} ${yAt(x + 52)}" fill="none" stroke="#4d9a3a" stroke-width="2.6" stroke-linecap="round"/>` +
    leaf(x - 38, yAt(x - 38) + 2, 150) +
    leaf(x - 14, yAt(x - 14) + 4, 120) +
    leaf(x + 14, yAt(x + 14) + 4, 60) +
    leaf(x + 38, yAt(x + 38) + 2, 30) +
    flower(x - 48, 10) +
    flower(x + 48, 10) +
    flower(x - 26, 12) +
    flower(x + 26, 12) +
    flower(x, 14)
  );
}

/** Japan: a small maneki-neko (beckoning cat) charm pinned on the chest. */
function manekiCharm(k: PartKit): string {
  const [cx, cy] = k.anchors.chest;
  const w = '#fbfaf5';
  const sh = k.shade(w);
  const hy = cy - 10;
  return (
    // raised paw (the cat's left), behind the head
    `<path d="M${cx + 8} ${cy + 2}L${cx + 14} ${hy - 6}" stroke="${k.outline}" stroke-width="9.4" stroke-linecap="round"/>` +
    `<path d="M${cx + 8} ${cy + 2}L${cx + 14} ${hy - 6}" stroke="${w}" stroke-width="5" stroke-linecap="round"/>` +
    `<circle cx="${cx + 14.5}" cy="${hy - 8}" r="4.6" fill="${w}" ${ol(k, 1.8)}/>` +
    // body
    `<path d="M${cx - 12} ${cy + 18}Q${cx - 14} ${cy} ${cx} ${cy - 2}Q${cx + 14} ${cy} ${cx + 12} ${cy + 18}Z" fill="${w}" ${ol(k, 1.8)}/>` +
    `<path d="M${cx + 6} ${cy}Q${cx + 13} ${cy + 4} ${cx + 11} ${cy + 17}H${cx + 6}Z" fill="${sh}"/>` +
    // head with ears
    `<path d="M${cx - 11} ${hy - 4}L${cx - 9} ${hy - 14}L${cx - 3} ${hy - 8}Q${cx} ${hy - 9} ${cx + 3} ${hy - 8}L${cx + 9} ${hy - 14}L${cx + 11} ${hy - 4}Q${cx + 13} ${hy + 8} ${cx} ${hy + 9}Q${cx - 13} ${hy + 8} ${cx - 11} ${hy - 4}Z" fill="${w}" ${ol(k, 1.8)}/>` +
    `<path d="M${cx - 8.4} ${hy - 9.6}l2.6 2.8-2.4 1.2ZM${cx + 8.4} ${hy - 9.6}l-2.6 2.8 2.4 1.2Z" fill="#f9a8c4"/>` +
    // happy closed eyes, nose and cheeks
    `<path d="M${cx - 7} ${hy}q2.4-2.6 4.8 0M${cx + 2.2} ${hy}q2.4-2.6 4.8 0" fill="none" stroke="${k.outline}" stroke-width="1.4" stroke-linecap="round"/>` +
    `<circle cx="${cx}" cy="${hy + 3}" r="1.2" fill="#e5484d"/>` +
    // red collar with a gold bell
    `<path d="M${cx - 10} ${hy + 7}Q${cx} ${hy + 12} ${cx + 10} ${hy + 7}" fill="none" stroke="${k.outline}" stroke-width="5" stroke-linecap="round"/>` +
    `<path d="M${cx - 10} ${hy + 7}Q${cx} ${hy + 12} ${cx + 10} ${hy + 7}" fill="none" stroke="#e5484d" stroke-width="2.2" stroke-linecap="round"/>` +
    `<circle cx="${cx}" cy="${hy + 12.4}" r="3" fill="${GOLD}" ${ol(k, 1.4)}/>` +
    // a gold coin held in front
    `<ellipse cx="${cx - 3}" cy="${cy + 9}" rx="5" ry="6.4" fill="${GOLD}" ${ol(k, 1.6)}/>` +
    `<path d="M${cx - 3} ${cy + 5}v8" stroke="${k.shade(GOLD)}" stroke-width="1.4" stroke-linecap="round"/>`
  );
}

/** Greece: an olive wreath of two leafy branches meeting over the brow. */
function oliveWreath(k: PartKit): string {
  const x = FACE_X + 3;
  const leafC = '#8aa66a';
  // One branch, from the side of the head up towards the front centre.
  const branch = (dir: 1 | -1) => {
    const bx = (t: number) => x + dir * (54 - 48 * t);
    const by = (t: number) => 92 - 40 * Math.sin((t * Math.PI) / 2);
    const stem = `M${bx(0)} ${by(0)}Q${x + dir * 52} ${56} ${bx(1)} ${by(1)}`;
    let leaves = '';
    for (let i = 0; i < 7; i++) {
      const t = 0.08 + i * 0.14;
      const lx = bx(t);
      const ly = by(t);
      for (const side of [-1, 1]) {
        const deg =
          dir === 1 ? -120 + side * 40 + t * 40 : -60 - side * 40 - t * 40;
        leaves += `<path d="M${lx.toFixed(1)} ${ly.toFixed(1)}q8-7 17 0q-9 7-17 0Z" transform="rotate(${deg.toFixed(0)} ${lx.toFixed(1)} ${ly.toFixed(1)})" fill="${side === 1 ? leafC : k.shade(leafC)}" ${ol(k, 1.6)}/>`;
      }
    }
    return (
      `<path d="${stem}" fill="none" stroke="#6b5a3a" stroke-width="2.4" stroke-linecap="round"/>` +
      leaves
    );
  };
  const olive = (ox: number, oy: number) =>
    `<ellipse cx="${ox}" cy="${oy}" rx="3.4" ry="4.4" fill="#4a3b5c" ${ol(k, 1.4)}/>`;
  return (
    branch(-1) +
    branch(1) +
    olive(x - 30, 70) +
    olive(x + 32, 70) +
    olive(x + 44, 84)
  );
}

/** China: a red paper lantern hanging from a stick held in the hand. */
function redLantern(k: PartKit): string {
  const [hx, hy] = k.anchors.hand;
  const red = '#d62828';
  const x = hx + 16;
  const y = 178;
  return (
    // the stick, hooked at the top, and the hanging cord
    `<path d="M${hx - 2} ${hy + 16}L${hx + 8} 142Q${hx + 10} 136 ${x} 140" fill="none" stroke="${k.outline}" stroke-width="7.4" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M${hx - 2} ${hy + 16}L${hx + 8} 142Q${hx + 10} 136 ${x} 140" fill="none" stroke="#9a5b2e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M${x} 140V156" stroke="${k.outline}" stroke-width="1.8"/>` +
    // tassel
    `<path d="M${x} 200V214" stroke="${k.outline}" stroke-width="1.8"/>` +
    `<path d="M${x - 4} 214H${x + 4}L${x + 6} 230H${x - 6}Z" fill="${red}" ${ol(k, 1.6)}/>` +
    `<circle cx="${x}" cy="212" r="3" fill="${GOLD}" ${ol(k, 1.4)}/>` +
    // paper body with its ribs, shaded side and gold caps
    `<ellipse cx="${x}" cy="${y}" rx="24" ry="20" fill="${red}" ${ol(k)}/>` +
    `<path d="M${x + 8} ${y - 19}A24 20 0 0 1 ${x + 8} ${y + 19}A14 20 0 0 0 ${x + 8} ${y - 19}Z" fill="${k.shade(red)}"/>` +
    `<path d="M${x} ${y - 20}V${y + 20}M${x - 8} ${y - 19}Q${x - 18} ${y} ${x - 8} ${y + 19}M${x + 8} ${y - 19}Q${x + 18} ${y} ${x + 8} ${y + 19}" fill="none" stroke="${k.shade(red)}" stroke-width="1.8"/>` +
    `<rect x="${x - 10}" y="${y - 24}" width="20" height="7" rx="2" fill="${GOLD}" ${ol(k, 1.8)}/>` +
    `<rect x="${x - 10}" y="${y + 17}" width="20" height="7" rx="2" fill="${GOLD}" ${ol(k, 1.8)}/>`
  );
}

/**
 * Costa Rica: a tapered ceramic coffee cup painted with a coffee sprig
 * (leaves and red cherries), steaming, held at the hand.
 */
function coffeeCup(k: PartKit): string {
  const [hx, hy] = k.anchors.hand;
  const c = '#fbfaf5';
  const top = hy - 34;
  const bot = hy + 14;
  return (
    // steam
    `<path d="M${hx - 8} ${top - 6}c-6-6 6-9 0-16M${hx} ${top - 8}c-6-6 6-9 0-16M${hx + 8} ${top - 6}c-6-6 6-9 0-16" fill="none" stroke="#b9b2c9" stroke-width="2.4" stroke-linecap="round"/>` +
    // small handle
    `<path d="M${hx + 18} ${top + 8}c9 0 10 12 0 14" fill="none" stroke="${k.outline}" stroke-width="8" stroke-linecap="round"/>` +
    `<path d="M${hx + 18} ${top + 8}c9 0 10 12 0 14" fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round"/>` +
    // tapered body and its shaded side
    `<path d="M${hx - 22} ${top}L${hx - 14} ${bot}Q${hx - 13} ${bot + 3} ${hx - 10} ${bot + 3}H${hx + 10}Q${hx + 13} ${bot + 3} ${hx + 14} ${bot}L${hx + 22} ${top}Z" fill="${c}" ${ol(k)}/>` +
    `<path d="M${hx + 12} ${top + 2}H${hx + 20}L${hx + 13} ${bot}Q${hx + 12} ${bot + 2} ${hx + 9} ${bot + 2}Z" fill="${k.shade(c)}"/>` +
    // painted sprig above the hand: two leaves and three cherries
    `<path d="M${hx - 14} ${top + 12}q6-8 14-4q-6 8-14 4Z" fill="#3f8f4a" ${ol(k, 1.4)}/>` +
    `<path d="M${hx} ${top + 8}q8-6 13 2q-8 5-13-2Z" fill="#3f8f4a" ${ol(k, 1.4)}/>` +
    `<circle cx="${hx - 3}" cy="${top + 15}" r="3" fill="#d62828" ${ol(k, 1.4)}/>` +
    `<circle cx="${hx + 3}" cy="${top + 16}" r="3" fill="#d62828" ${ol(k, 1.4)}/>` +
    `<circle cx="${hx}" cy="${top + 20}" r="3" fill="#d62828" ${ol(k, 1.4)}/>` +
    // rim with coffee
    `<ellipse cx="${hx}" cy="${top}" rx="22" ry="5" fill="#5a3320" ${ol(k)}/>`
  );
}

/** Portugal: a blue-and-white azulejo tile pin with a quatrefoil pattern. */
function azulejoPin(k: PartKit): string {
  const [cx, cy] = k.anchors.chest;
  const blue = '#1d4ed8';
  const light = '#7fa7f5';
  const s = 15;
  const corner = (dx: 1 | -1, dy: 1 | -1) =>
    `M${cx + dx * s} ${cy + dy * s}h${-dx * 8}a8 8 0 0 ${dx * dy === 1 ? 1 : 0} ${dx * 8} ${-dy * 8}Z`;
  const petal = (deg: number) =>
    `<path d="M${cx} ${cy}C${polar(cx, cy, 11, deg - 30)} ${polar(cx, cy, 11, deg + 30)} ${cx} ${cy}Z" fill="${blue}"/>`;
  return (
    `<rect x="${cx - s}" y="${cy - s}" width="${s * 2}" height="${s * 2}" rx="2.4" fill="#f8fafc" ${ol(k)}/>` +
    `<path d="${corner(-1, -1)}${corner(1, -1)}${corner(-1, 1)}${corner(1, 1)}" fill="${blue}"/>` +
    `<rect x="${cx - s + 3}" y="${cy - s + 3}" width="${s * 2 - 6}" height="${s * 2 - 6}" fill="none" stroke="${light}" stroke-width="1.4"/>` +
    [45, 135, 225, 315].map(petal).join('') +
    [0, 90, 180, 270]
      .map(
        (d) =>
          `<circle cx="${polar(cx, cy, 9, d).split(' ')[0]}" cy="${polar(cx, cy, 9, d).split(' ')[1]}" r="1.8" fill="${light}"/>`,
      )
      .join('') +
    `<circle cx="${cx}" cy="${cy}" r="2.6" fill="#f8fafc" stroke="${blue}" stroke-width="1.4"/>` +
    `<rect x="${cx - s}" y="${cy - s}" width="${s * 2}" height="${s * 2}" rx="2.4" fill="none" ${ol(k)}/>`
  );
}

/**
 * USA: a classic baseball cap facing forward. Navy crown with white front
 * panels, a curved red brim with stitching, a red button and a small
 * baseball on the front (no team logo).
 */
function baseballCap(k: PartKit): string {
  const x = FACE_X + 2;
  const navy = '#1e3a8a';
  const red = '#d62828';
  const white = '#f8fafc';
  return (
    // crown
    `<path d="M${x - 52} 76C${x - 56} 40 ${x - 30} 22 ${x} 22C${x + 30} 22 ${x + 56} 40 ${x + 52} 76C${x + 20} 68 ${x - 20} 68 ${x - 52} 76Z" fill="${navy}" ${ol(k)}/>` +
    `<path d="M${x + 30} 30C${x + 46} 40 ${x + 54} 56 ${x + 52} 74C${x + 46} 72 ${x + 40} 71 ${x + 34} 70C${x + 38} 56 ${x + 36} 42 ${x + 30} 30Z" fill="${k.shade(navy)}"/>` +
    // the two white front panels
    `<path d="M${x - 30} 70C${x - 34} 52 ${x - 26} 34 ${x} 23C${x + 26} 34 ${x + 34} 52 ${x + 30} 70C${x + 10} 68 ${x - 10} 68 ${x - 30} 70Z" fill="${white}" ${ol(k)}/>` +
    `<path d="M${x} 24V68" fill="none" stroke="${red}" stroke-width="1.8" stroke-dasharray="3 2"/>` +
    // a small baseball on the front
    `<circle cx="${x - 12}" cy="52" r="8" fill="#fff" ${ol(k, 1.6)}/>` +
    `<path d="M${x - 17} 46q3 6 0 12M${x - 7} 46q-3 6 0 12" fill="none" stroke="${red}" stroke-width="1.4" stroke-linecap="round"/>` +
    // button
    `<circle cx="${x}" cy="22" r="4.4" fill="${red}" ${ol(k)}/>` +
    // curved brim facing forward: underside shade, top and stitching
    `<path d="M${x - 52} 76C${x - 20} 66 ${x + 20} 66 ${x + 52} 76C${x + 46} 90 ${x + 22} 93 ${x} 93C${x - 22} 93 ${x - 46} 90 ${x - 52} 76Z" fill="${k.shade(red)}" ${ol(k)}/>` +
    `<path d="M${x - 52} 76C${x - 20} 66 ${x + 20} 66 ${x + 52} 76C${x + 44} 84 ${x + 22} 89 ${x} 89C${x - 22} 89 ${x - 44} 84 ${x - 52} 76Z" fill="${red}" ${ol(k)}/>` +
    `<path d="M${x - 42} 78C${x - 30} 83 ${x - 14} 85 ${x} 85C${x + 14} 85 ${x + 30} 83 ${x + 42} 78" fill="none" stroke="${white}" stroke-width="1.2" stroke-dasharray="2.4 2"/>`
  );
}

export const WORLD_PARTS: Record<string, AvatarPartDef> = {
  'held.football': { layer: 'front', svg: football },
  'hat.marigold-crown': {
    layer: 'head-front',
    hidesHair: false,
    svg: marigoldCrown,
  },
  'accessory.maneki-charm': { layer: 'front', svg: manekiCharm },
  'hat.olive-wreath': {
    layer: 'head-front',
    hidesHair: false,
    svg: oliveWreath,
  },
  'held.red-lantern': { layer: 'front', svg: redLantern },
  'held.coffee-cup': { layer: 'front', svg: coffeeCup },
  'accessory.azulejo-pin': { layer: 'front', svg: azulejoPin },
  'hat.baseball-cap': {
    layer: 'head-front',
    hidesHair: false,
    svg: baseballCap,
  },
};
