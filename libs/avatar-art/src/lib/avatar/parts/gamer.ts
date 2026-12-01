/**
 * The Gamer collection: headset, the fictional "ByteBox" controller, gamer
 * hoodie, pixel shades, pixel medal, dyed-mint hair, the epic pixel wings
 * and the arcade background. No real consoles, games or logos. Drawn to
 * the part art rules in 256-unit canvas space against `AVATAR_ANCHORS`.
 */
import type { AvatarPartDef, PartKit } from '../avatar-parts.registry.js';
import { NECK_BASE_Y, NECK_HALF, TORSO_D, torsoFoldsSvg } from '../bust.js';
import { FACE_X, ol } from './basics.js';

const LIME = '#a3e635';
const GRAPHITE = '#2f3445';
const PURPLE = '#7c3aed';

/** An outlined thick line: an outline stroke, then the colour inside it. */
export const tube = (d: string, k: PartKit, color: string, w: number): string =>
  `<path d="${d}" fill="none" stroke="${k.outline}" stroke-width="${w + 4.8}" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

/**
 * Pixel art from a bitmap: each character of `rows` is one `s`-unit cell,
 * coloured by `palette` (`.` is empty). Runs of one colour are merged into
 * single rects, and the outline traces only the cells' outer edges, so the
 * shape reads as one sprite. `mirror` flips it horizontally.
 */
export function pixelArt(
  k: PartKit,
  rows: readonly string[],
  palette: Record<string, string>,
  x0: number,
  y0: number,
  s: number,
  mirror = false,
): string {
  const cells = mirror ? rows.map((r) => [...r].reverse().join('')) : rows;
  const on = (r: number, c: number) =>
    r >= 0 && r < cells.length && c >= 0 && (cells[r][c] ?? '.') !== '.';
  let fills = '';
  let edges = '';
  cells.forEach((row, r) => {
    const y = y0 + r * s;
    for (let c = 0; c < row.length; ) {
      const ch = row[c];
      let e = c;
      while (e < row.length && row[e] === ch) e++;
      if (ch !== '.')
        fills += `<rect x="${x0 + c * s}" y="${y}" width="${(e - c) * s}" height="${s}" fill="${palette[ch]}"/>`;
      c = e;
    }
    for (let c = 0; c < row.length; c++) {
      if (!on(r, c)) continue;
      const x = x0 + c * s;
      if (!on(r - 1, c)) edges += `M${x} ${y}h${s}`;
      if (!on(r + 1, c)) edges += `M${x} ${y + s}h${s}`;
      if (!on(r, c - 1)) edges += `M${x} ${y}v${s}`;
      if (!on(r, c + 1)) edges += `M${x + s} ${y}v${s}`;
    }
  });
  return fills + `<path d="${edges}" fill="none" ${ol(k)}/>`;
}

/** Graphite gaming headset with lime lights and a mic boom. */
function headset(k: PartKit): string {
  const band = `M74 108C68 58 96 38 126 38C158 38 184 56 180 108`;
  const cup = (x: number, w: number) =>
    `<rect x="${x - w / 2}" y="94" width="${w}" height="32" rx="7" fill="${GRAPHITE}" ${ol(k)}/>` +
    `<rect x="${x - w / 2 + 4}" y="100" width="${w - 8}" height="20" rx="4" fill="${k.shade(GRAPHITE)}"/>` +
    `<path d="M${x} 103v14" stroke="${LIME}" stroke-width="3" stroke-linecap="round"/>`;
  return (
    tube(band, k, GRAPHITE, 6) +
    `<path d="M104 43Q126 37 150 43" fill="none" stroke="${LIME}" stroke-width="2.4" stroke-linecap="round"/>` +
    // mic boom from the left cup towards the mouth
    tube('M74 122C76 136 88 142 104 140', k, GRAPHITE, 3) +
    `<circle cx="106" cy="140" r="4.6" fill="${LIME}" ${ol(k)}/>` +
    cup(74, 16) +
    cup(180, 18)
  );
}

/**
 * The fictional ByteBox controller held at the hand: a rounded slab with
 * two grips, a d-pad, two round buttons and a pixel-cube light.
 */
function byteboxController(k: PartKit): string {
  const [hx, hy] = k.anchors.hand;
  const x = hx - 20;
  const y = hy - 14;
  const sh = k.shade(PURPLE);
  return (
    // body with two grips hanging down
    `<path d="M${x - 34} ${y - 4}Q${x - 34} ${y - 14} ${x - 22} ${y - 14}H${x + 22}Q${x + 34} ${y - 14} ${x + 34} ${y - 4}L${x + 38} ${y + 14}Q${x + 40} ${y + 24} ${x + 30} ${y + 24}Q${x + 22} ${y + 24} ${x + 18} ${y + 12}H${x - 18}Q${x - 22} ${y + 24} ${x - 30} ${y + 24}Q${x - 40} ${y + 24} ${x - 38} ${y + 14}Z" fill="${PURPLE}" ${ol(k)}/>` +
    `<path d="M${x - 18} ${y + 12}H${x + 18}Q${x + 22} ${y + 22} ${x + 28} ${y + 23}Q${x + 22} ${y + 24} ${x + 18} ${y + 12}M${x - 36} ${y + 16}Q${x - 36} ${y + 22} ${x - 30} ${y + 24}Q${x - 38} ${y + 24} ${x - 38} ${y + 14}Z" fill="${sh}"/>` +
    // d-pad
    `<path d="M${x - 25} ${y - 8}h6v5h5v6h-5v5h-6v-5h-5v-6h5Z" fill="${GRAPHITE}" ${ol(k, 1.6)}/>` +
    // two round buttons
    `<circle cx="${x + 18}" cy="${y - 6}" r="4" fill="${LIME}" ${ol(k, 1.6)}/>` +
    `<circle cx="${x + 26}" cy="${y + 1}" r="4" fill="#ff4fa3" ${ol(k, 1.6)}/>` +
    // the ByteBox light: a little pixel cube
    `<rect x="${x - 4}" y="${y - 6}" width="8" height="8" rx="1" fill="#22d3ee" ${ol(k, 1.6)}/>` +
    `<rect x="${x - 2}" y="${y - 4}" width="3" height="3" fill="#e0fbff"/>`
  );
}

/** Graphite hoodie with a lime-lined hood, lime cuffs and a pixel heart. */
function gamerHoodie(k: PartKit): string {
  const c = GRAPHITE;
  const cx = k.anchors.chin[0];
  const nl = cx - NECK_HALF;
  const nr = cx + NECK_HALF;
  const y = NECK_BASE_Y;
  const heart = [
    '.##.##.',
    '#######',
    '#######',
    '.#####.',
    '..###..',
    '...#...',
  ];
  return (
    `<path d="${TORSO_D}" fill="${c}" ${ol(k)}/>` +
    torsoFoldsSvg(c) +
    // sleeve cuffs
    `<path d="M39.6 232L70.4 236V244L39 240Z" fill="${LIME}" ${ol(k)}/>` +
    `<path d="M216.4 232L185.6 236V244L217 240Z" fill="${LIME}" ${ol(k)}/>` +
    // hood on the shoulders, lined in lime around the neck
    `<path d="M${nl - 26} ${y + 12}C${nl - 26} ${y - 4} ${nl - 10} ${y - 16} ${nl} ${y - 18}V${y + 6}Z" fill="${c}" ${ol(k)}/>` +
    `<path d="M${nr + 26} ${y + 12}C${nr + 26} ${y - 4} ${nr + 10} ${y - 16} ${nr} ${y - 18}V${y + 6}Z" fill="${c}" ${ol(k)}/>` +
    `<path d="M${nl - 26} ${y + 12}C${nl - 22} ${y + 4} ${nl - 8} ${y + 2} ${nl} ${y + 6}Q${cx} ${y + 30} ${nr} ${y + 6}C${nr + 8} ${y + 2} ${nr + 22} ${y + 4} ${nr + 26} ${y + 12}C${nr + 12} ${y + 14} ${nr + 4} ${y + 30} ${cx} ${y + 36}C${nl - 4} ${y + 30} ${nl - 12} ${y + 14} ${nl - 26} ${y + 12}Z" fill="${LIME}" ${ol(k)}/>` +
    `<path d="M${nl - 18} ${y + 13}C${nl - 8} ${y + 16} ${nl - 2} ${y + 26} ${cx} ${y + 31}C${nr + 2} ${y + 26} ${nr + 8} ${y + 16} ${nr + 18} ${y + 13}" fill="none" stroke="${k.shade(LIME)}" stroke-width="3" stroke-linecap="round"/>` +
    pixelArt(k, heart, { '#': '#ff4fa3' }, cx - 14, 216, 4)
  );
}

/** Black pixel shades with white glints (replace the base glasses). */
function pixelShades(k: PartKit): string {
  const rows = [
    '####################',
    '.#w######..#w######.',
    '.##w#####..##w#####.',
    '..######....######..',
    '...####......####...',
  ];
  return (
    tube('M150 96L170 92', k, '#1b1b24', 2.4) +
    pixelArt(k, rows, { '#': '#1b1b24', w: '#ffffff' }, 72, 94, 4)
  );
}

/** A pixel-art gold medal with a red star on a two-colour ribbon. */
function pixelMedal(k: PartKit): string {
  const cx = k.anchors.chin[0];
  const top = NECK_BASE_Y + 6;
  const my = k.anchors.chest[1] - 12;
  const medal = [
    '..ooooo..',
    '.oyyoooo.',
    'oyoorooos',
    'ooorrroos',
    'oorrrrros',
    'ooorrross',
    'ooorososs',
    '.ossssss.',
    '..sssss..',
  ];
  return (
    `<path d="M${cx - 14} ${top}L${cx - 2} ${my + 2}H${cx - 9}L${cx - 20} ${top + 2}Z" fill="#3b82f6" ${ol(k)}/>` +
    `<path d="M${cx + 14} ${top}L${cx + 2} ${my + 2}H${cx + 9}L${cx + 20} ${top + 2}Z" fill="#e5484d" ${ol(k)}/>` +
    pixelArt(
      k,
      medal,
      { o: '#f5b301', y: '#ffe08a', s: k.shade('#f5b301'), r: '#e5484d' },
      cx - 13.5,
      my,
      3,
    )
  );
}

/**
 * Dyed-mint hair (replaces the Adventurer hair): a jaw-length bob with a
 * choppy fringe over the forehead, darker roots on top and light streaks.
 */
function dyedMint(k: PartKit): string {
  const c = '#6ee7b7';
  const sh = k.shade(c);
  const x = FACE_X;
  return (
    // the bob: crown, sides down to the jaw, fringe edge over the brow
    `<path d="M${x - 52} 138C${x - 62} 104 ${x - 58} 60 ${x - 34} 42C${x - 14} 26 ${x + 24} 24 ${x + 44} 38C${x + 66} 54 ${x + 70} 98 ${x + 62} 138C${x + 58} 142 ${x + 52} 140 ${x + 50} 136C${x + 52} 114 ${x + 52} 96 ${x + 46} 80L${x + 36} 72L${x + 28} 82L${x + 16} 72L${x + 2} 82L${x - 12} 72L${x - 24} 82L${x - 36} 76C${x - 40} 92 ${x - 40} 114 ${x - 36} 134C${x - 42} 140 ${x - 48} 140 ${x - 52} 138Z" fill="${c}" ${ol(k)}/>` +
    // shade on the far side and inside the near side
    `<path d="M${x + 44} 40C${x + 64} 58 ${x + 68} 100 ${x + 62} 136C${x + 58} 140 ${x + 54} 140 ${x + 52} 136C${x + 54} 112 ${x + 54} 94 ${x + 48} 78C${x + 52} 64 ${x + 50} 50 ${x + 44} 40Z" fill="${sh}"/>` +
    `<path d="M${x - 38} 80C${x - 42} 96 ${x - 42} 116 ${x - 38} 134C${x - 42} 138 ${x - 46} 138 ${x - 48} 136C${x - 50} 116 ${x - 48} 94 ${x - 38} 80Z" fill="${sh}"/>` +
    // darker roots along the parting
    `<path d="M${x - 6} 30C${x - 2} 40 ${x + 2} 50 ${x + 10} 58" fill="none" stroke="${sh}" stroke-width="5" stroke-linecap="round"/>` +
    // light streaks along the flow
    `<path d="M${x - 30} 52C${x - 22} 42 ${x - 12} 38 ${x - 4} 38M${x + 20} 40C${x + 34} 46 ${x + 42} 56 ${x + 46} 66M${x - 46} 96C${x - 46} 106 ${x - 46} 116 ${x - 44} 124" fill="none" stroke="#d1fae5" stroke-width="2.6" stroke-linecap="round"/>`
  );
}

/** One pixel wing (the left one; the right is its mirror). */
const WING = [
  'h.............',
  'hhh...........',
  'hhhhh.........',
  '.cchhhh.......',
  '.cccchhhh.....',
  '..cccccchhh...',
  '..ccvvvvcchhh.',
  '..cvvvvvvvcchh',
  '...vvvvvvvvvcc',
  '...pvvvpvvvvvv',
  '...pp.ppp.pppv',
  '...pp.ppp.ppp.',
  '....p.ppp..pp.',
  '......pp......',
];
const WING_PALETTE = {
  h: '#e0fbff',
  c: '#67e8f9',
  v: '#a78bfa',
  p: '#f472b6',
};

/** A plus-shaped pixel sparkle. */
const SPARKLE = ['.y.', 'yyy', '.y.'];

/** Epic pixel-art wings spreading from behind the shoulders, with sparkles. */
function pixelWings(k: PartKit): string {
  const s = 7;
  const w = WING[0].length * s;
  const y0 = 84;
  const root = 106;
  const sparkle = (x: number, y: number) =>
    pixelArt(k, SPARKLE, { y: '#ffd23f' }, x, y, 3);
  return (
    pixelArt(k, WING, WING_PALETTE, root - w, y0, s) +
    pixelArt(k, WING, WING_PALETTE, 256 - root, y0, s, true) +
    sparkle(14, 196) +
    sparkle(36, 64) +
    sparkle(233, 196) +
    sparkle(211, 64)
  );
}

/** A dim arcade: neon ceiling, pixel stars, two fictional cabinets and a grid floor. */
function arcade(k: PartKit): string {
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
    `<path d="M${x} 260V96L${x + 6} 84H${x + 46}L${x + 52} 96V260Z" fill="${body}" ${ol(k)}/>` +
    `<rect x="${x + 6}" y="90" width="40" height="12" rx="2" fill="${LIME}" ${ol(k, 1.6)}/>` +
    `<rect x="${x + 6}" y="110" width="40" height="34" rx="3" fill="#0f172a" ${ol(k, 1.6)}/>` +
    screen +
    `<path d="M${x - 2} 160L${x + 4} 148H${x + 48}L${x + 54} 160Z" fill="${k.shade(body)}" ${ol(k)}/>` +
    `<path d="M${x + 16} 154v-8" stroke="${k.outline}" stroke-width="2.4" stroke-linecap="round"/>` +
    `<circle cx="${x + 16}" cy="145" r="3.4" fill="#e5484d" ${ol(k, 1.4)}/>` +
    `<circle cx="${x + 32}" cy="154" r="2.6" fill="#22d3ee" ${ol(k, 1.2)}/>` +
    `<circle cx="${x + 40}" cy="152" r="2.6" fill="#ffd23f" ${ol(k, 1.2)}/>`;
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
      pixelArt(k, ['.#.#.', '#####', '.###.'], { '#': '#ff4fa3' }, 18, 118, 4),
    ) +
    cabinet(
      200,
      '#1e3a8a',
      `<path d="M210 136h6v-8h6v-6h6v14h6v-10h6v10" fill="none" stroke="${LIME}" stroke-width="3" stroke-linejoin="round"/>`,
    )
  );
}

export const GAMER_PARTS: Record<string, AvatarPartDef> = {
  'hat.headset': { layer: 'head-front', hidesHair: false, svg: headset },
  'held.bytebox-controller': { layer: 'front', svg: byteboxController },
  'top.gamer-hoodie': { layer: 'body', svg: gamerHoodie },
  'glasses.pixel-shades': {
    layer: 'head-front',
    hidesGlasses: true,
    svg: pixelShades,
  },
  'accessory.pixel-medal': { layer: 'front', svg: pixelMedal },
  'hair.dyed-mint': { layer: 'head-front', svg: dyedMint },
  'back.pixel-wings': { layer: 'back', svg: pixelWings },
  'background.arcade': { layer: 'background', svg: arcade },
};
