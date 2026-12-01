/**
 * The Medieval collection: wizard hat and robe, staff, cape, crown, armour,
 * a toy sword and the castle background. Drawn to the part art rules in
 * 256-unit canvas space against `AVATAR_ANCHORS`.
 */
import type { AvatarPartDef, PartKit } from '../avatar-parts.registry.js';
import { NECK_BASE_Y, NECK_HALF, TORSO_D, torsoFoldsSvg } from '../bust.js';
import { FACE_X, ol } from './basics.js';

/** A five-point star centred at (x, y), outer radius r. */
export function starPath(x: number, y: number, r: number): string {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const d = i % 2 ? r * 0.45 : r;
    const t = (Math.PI / 5) * i - Math.PI / 2;
    return `${(x + d * Math.cos(t)).toFixed(1)} ${(y + d * Math.sin(t)).toFixed(1)}`;
  });
  return `M${pts.join('L')}Z`;
}

/** Tall indigo cone hat with a drooping tip, a gold band and stars. */
function wizardHat(k: PartKit): string {
  const c = '#4338ca';
  const x = FACE_X + 2;
  return (
    // cone, tip drooping to the viewer's right
    `<path d="M${x - 42} 70C${x - 30} 50 ${x - 14} 24 ${x + 6} 8C${x + 18} -2 ${x + 36} 2 ${x + 46} 14C${x + 36} 10 ${x + 26} 12 ${x + 22} 22C${x + 30} 40 ${x + 38} 56 ${x + 44} 70Z" fill="${c}" ${ol(k)}/>` +
    `<path d="M${x + 20} 26C${x + 28} 42 ${x + 36} 56 ${x + 42} 68H${x + 28}C${x + 24} 52 ${x + 20} 38 ${x + 20} 26Z" fill="${k.shade(c)}"/>` +
    // band
    `<path d="M${x - 44} 70Q${x + 2} 58 ${x + 46} 70L${x + 48} 80Q${x + 2} 68 ${x - 46} 80Z" fill="#f5b301" ${ol(k)}/>` +
    // wide brim
    `<path d="M${x - 70} 84C${x - 50} 70 ${x + 56} 68 ${x + 74} 82C${x + 60} 94 ${x - 56} 96 ${x - 70} 84Z" fill="${c}" ${ol(k)}/>` +
    `<path d="M${x - 62} 88C${x - 30} 96 ${x + 40} 96 ${x + 68} 86C${x + 52} 94 ${x - 44} 98 ${x - 62} 88Z" fill="${k.shade(c)}"/>` +
    `<path d="${starPath(x - 8, 46, 7)}" fill="#ffd23f" ${ol(k, 1.6)}/>` +
    `<path d="${starPath(x + 14, 30, 4.5)}" fill="#ffd23f" ${ol(k, 1.6)}/>` +
    `<circle cx="${x + 48}" cy="16" r="5" fill="#ffd23f" ${ol(k)}/>`
  );
}

/** Indigo robe with a gold-trimmed V neck, a moon and stars. */
function wizardRobe(k: PartKit): string {
  const c = '#3730a3';
  const cx = k.anchors.chin[0];
  const y = NECK_BASE_Y;
  const a = NECK_HALF + 2;
  const [sx, sy] = k.anchors.chest;
  return (
    `<path d="${TORSO_D}" fill="${c}" ${ol(k)}/>` +
    torsoFoldsSvg(c) +
    // gold trim: around the neckline and down the front opening
    `<path d="M${cx - a} ${y}L${cx - 4} 258H${cx + 4}L${cx + a} ${y}L${cx + a + 8} ${y + 1}L${cx + 9} 258H${cx - 9}L${cx - a - 8} ${y + 1}Z" fill="#f5b301" ${ol(k)}/>` +
    // inner shirt in the wearer's colour
    `<path d="M${cx - a + 0.5} ${y + 1}Q${cx} ${y + 22} ${cx + a - 0.5} ${y + 1}L${cx + 3} 252H${cx - 3}Z" fill="${k.shirt}" ${ol(k, 1.6)}/>` +
    // crescent moon and stars
    `<path d="M${sx - 36} ${sy - 8}a11 11 0 1 0 12 14a9 9 0 1 1-12-14Z" fill="#ffd23f" ${ol(k, 1.6)}/>` +
    `<path d="${starPath(sx + 34, sy - 2, 7)}" fill="#ffd23f" ${ol(k, 1.6)}/>` +
    `<path d="${starPath(sx + 26, sy + 24, 4.5)}" fill="#ffd23f" ${ol(k, 1.6)}/>` +
    `<path d="${starPath(sx - 26, sy + 28, 4.5)}" fill="#ffd23f" ${ol(k, 1.6)}/>`
  );
}

/** Wooden staff in the hand, topped by a glowing orb in a claw. */
function staff(k: PartKit): string {
  const [hx, hy] = k.anchors.hand;
  const wood = '#9a5b2e';
  const top = 136;
  return (
    // glow halo
    `<circle cx="${hx + 6}" cy="${top - 4}" r="17" fill="#7dd3fc" fill-opacity=".35"/>` +
    // shaft (outlined thick stroke, then the wood)
    `<path d="M${hx - 6} 262L${hx + 6} ${top + 6}" fill="none" stroke="${k.outline}" stroke-width="11" stroke-linecap="round"/>` +
    `<path d="M${hx - 6} 262L${hx + 6} ${top + 6}" fill="none" stroke="${wood}" stroke-width="6.2" stroke-linecap="round"/>` +
    `<path d="M${hx - 1} ${hy + 30}L${hx + 7} ${top + 12}" fill="none" stroke="${k.shade(wood)}" stroke-width="2" stroke-linecap="round"/>` +
    // orb
    `<circle cx="${hx + 6}" cy="${top - 4}" r="10" fill="#38bdf8" ${ol(k)}/>` +
    `<path d="M${hx + 1} ${top - 8}q2-4 6-4" fill="none" stroke="#e0f7ff" stroke-width="2.4" stroke-linecap="round"/>` +
    // claw holding the orb
    `<path d="M${hx - 4} ${top - 2}C${hx - 6} ${top + 6} ${hx + 2} ${top + 12} ${hx + 6} ${top + 12}C${hx + 10} ${top + 12} ${hx + 18} ${top + 6} ${hx + 16} ${top - 2}" fill="none" stroke="${k.outline}" stroke-width="6.4" stroke-linecap="round"/>` +
    `<path d="M${hx - 4} ${top - 2}C${hx - 6} ${top + 6} ${hx + 2} ${top + 12} ${hx + 6} ${top + 12}C${hx + 10} ${top + 12} ${hx + 18} ${top + 6} ${hx + 16} ${top - 2}" fill="none" stroke="${wood}" stroke-width="2.4" stroke-linecap="round"/>`
  );
}

const CAPE = '#c0262d';

/** Red cape behind the bust, flaring past the shoulders, with a gold lining. */
function cape(k: PartKit): string {
  const [lx, ly] = k.anchors.shoulderL;
  const [rx, ry] = k.anchors.shoulderR;
  return (
    `<path d="M${lx - 4} ${ly - 8}C${lx + 20} ${ly - 18} ${rx - 20} ${ry - 18} ${rx + 4} ${ry - 8}C${rx + 30} ${ry + 10} ${rx + 40} 230 ${rx + 46} 258H${lx - 46}C${lx - 40} 230 ${lx - 30} ${ly + 10} ${lx - 4} ${ly - 8}Z" fill="${CAPE}" ${ol(k)}/>` +
    // lining showing where it turns at the hem of each side
    `<path d="M${lx - 30} 220C${lx - 34} 236 ${lx - 40} 248 ${lx - 44} 258H${lx - 30}C${lx - 28} 244 ${lx - 28} 232 ${lx - 30} 220Z" fill="#f5b301" ${ol(k, 1.6)}/>` +
    `<path d="M${rx + 30} 220C${rx + 34} 236 ${rx + 40} 248 ${rx + 44} 258H${rx + 30}C${rx + 28} 244 ${rx + 28} 232 ${rx + 30} 220Z" fill="#f5b301" ${ol(k, 1.6)}/>` +
    // folds
    `<path d="M${lx - 16} 214C${lx - 18} 230 ${lx - 18} 244 ${lx - 16} 258M${rx + 16} 214C${rx + 18} 230 ${rx + 18} 244 ${rx + 16} 258" fill="none" stroke="${k.shade(CAPE)}" stroke-width="3.6" stroke-linecap="round"/>`
  );
}

/** The cape's front: cords over the shoulders to a gold clasp under the neck. */
function capeFront(k: PartKit): string {
  const cx = k.anchors.chin[0];
  const y = NECK_BASE_Y + 16;
  const cord = `M${cx - NECK_HALF - 16} ${NECK_BASE_Y + 1}Q${cx - 14} ${y - 6} ${cx - 6} ${y}M${cx + NECK_HALF + 16} ${NECK_BASE_Y + 1}Q${cx + 14} ${y - 6} ${cx + 6} ${y}`;
  return (
    `<path d="${cord}" fill="none" stroke="${k.outline}" stroke-width="7.4" stroke-linecap="round"/>` +
    `<path d="${cord}" fill="none" stroke="${CAPE}" stroke-width="3" stroke-linecap="round"/>` +
    `<circle cx="${cx}" cy="${y}" r="8" fill="#f5b301" ${ol(k)}/>` +
    `<circle cx="${cx}" cy="${y}" r="3.6" fill="${CAPE}" ${ol(k, 1.6)}/>`
  );
}

/** Gold crown with five points and gems, sitting on top of the hair. */
function crown(k: PartKit): string {
  const gold = '#f5b301';
  const x = FACE_X + 3;
  const w = 36;
  const base = 58;
  const peaks = [-w, -w / 2, 0, w / 2, w];
  const pts = peaks
    .map((d, i) => {
      const py = i === 2 ? 18 : i % 2 ? 30 : 24;
      const vx = i < 4 ? x + d + w / 4 : 0;
      return `L${x + d} ${py}` + (i < 4 ? `L${vx} ${base - 18}` : '');
    })
    .join('');
  return (
    `<path d="M${x - w - 2} ${base}${pts}L${x + w + 2} ${base}Z" fill="${gold}" ${ol(k)}/>` +
    `<path d="M${x + w / 2 + 6} ${base - 17}L${x + w} 24L${x + w + 2} ${base}H${x + w / 2 + 4}Z" fill="${k.shade(gold)}"/>` +
    // band
    `<path d="M${x - w - 4} ${base - 6}Q${x} ${base - 12} ${x + w + 4} ${base - 6}V${base + 6}Q${x} ${base} ${x - w - 4} ${base + 6}Z" fill="${gold}" ${ol(k)}/>` +
    peaks
      .map((d, i) => {
        const py = i === 2 ? 18 : i % 2 ? 30 : 24;
        return `<circle cx="${x + d}" cy="${py - 1}" r="3.2" fill="#fff3d6" ${ol(k, 1.6)}/>`;
      })
      .join('') +
    `<circle cx="${x}" cy="${base - 3}" r="4.6" fill="#e5484d" ${ol(k, 1.6)}/>` +
    `<circle cx="${x - 22}" cy="${base - 2}" r="3.4" fill="#38bdf8" ${ol(k, 1.6)}/>` +
    `<circle cx="${x + 22}" cy="${base - 2}" r="3.4" fill="#22c55e" ${ol(k, 1.6)}/>`
  );
}

/** Steel plate armour: gorget, chest plate with a ridge, rounded pauldrons. */
function armor(k: PartKit): string {
  const steel = '#b8c2d1';
  const sh = k.shade(steel);
  const cx = k.anchors.chin[0];
  const [lx, ly] = k.anchors.shoulderL;
  const [rx, ry] = k.anchors.shoulderR;
  const y = NECK_BASE_Y;
  const rivet = (x: number, ry2: number) =>
    `<circle cx="${x}" cy="${ry2}" r="2" fill="${sh}" ${ol(k, 1.2)}/>`;
  const pauldron = (x: number, py: number, dir: 1 | -1) =>
    `<path d="M${x - 26 * dir} ${py + 30}C${x - 30 * dir} ${py + 4} ${x - 14 * dir} ${py - 10} ${x + 4 * dir} ${py - 8}C${x + 22 * dir} ${py - 6} ${x + 28 * dir} ${py + 6} ${x + 26 * dir} ${py + 20}C${x + 10 * dir} ${py + 14} ${x - 12 * dir} ${py + 18} ${x - 26 * dir} ${py + 30}Z" fill="${steel}" ${ol(k)}/>` +
    `<path d="M${x - 20 * dir} ${py + 20}C${x - 8 * dir} ${py + 10} ${x + 10 * dir} ${py + 6} ${x + 22 * dir} ${py + 10}" fill="none" stroke="${sh}" stroke-width="2.4" stroke-linecap="round"/>`;
  return (
    `<path d="${TORSO_D}" fill="${sh}" ${ol(k)}/>` +
    torsoFoldsSvg(sh) +
    // chest plate
    `<path d="M${lx + 10} ${ly + 4}C${lx + 20} ${y + 4} ${cx - 30} ${y + 4} ${cx - NECK_HALF - 4} ${y + 4}Q${cx} ${y + 20} ${cx + NECK_HALF + 4} ${y + 4}C${cx + 30} ${y + 4} ${rx - 20} ${y + 4} ${rx - 10} ${ry + 4}C${rx - 6} ${ry + 30} ${rx - 8} 240 ${rx - 12} 258H${lx + 12}C${lx + 8} 240 ${lx + 6} ${ly + 30} ${lx + 10} ${ly + 4}Z" fill="${steel}" ${ol(k)}/>` +
    `<path d="M${cx} ${y + 22}V258" fill="none" stroke="${sh}" stroke-width="3" stroke-linecap="round"/>` +
    `<path d="M${lx + 14} 236Q${cx} 226 ${rx - 14} 236" fill="none" ${ol(k, 1.8)}/>` +
    `<path d="M${cx + 10} ${y + 24}C${cx + 30} ${y + 26} ${rx - 24} ${y + 30} ${rx - 18} 228" fill="none" stroke="#e8edf4" stroke-width="3" stroke-linecap="round"/>` +
    rivet(lx + 22, 244) +
    rivet(rx - 22, 244) +
    rivet(cx, 246) +
    // gorget around the neck
    `<path d="M${cx - NECK_HALF - 6} ${y - 2}Q${cx} ${y + 18} ${cx + NECK_HALF + 6} ${y - 2}L${cx + NECK_HALF + 10} ${y + 6}Q${cx} ${y + 30} ${cx - NECK_HALF - 10} ${y + 6}Z" fill="${steel}" ${ol(k)}/>` +
    pauldron(lx + 2, ly, -1) +
    pauldron(rx - 2, ry, 1)
  );
}

/** Cartoon toy sword: a round-tipped blade, gold guard with a gem, held at the hand. */
function sword(k: PartKit): string {
  const [hx, hy] = k.anchors.hand;
  const blade = '#dfe7f0';
  const guardY = hy - 18;
  const tip = 122;
  return (
    // blade with a rounded tip, then the fuller
    `<path d="M${hx - 8} ${guardY}V${tip + 12}Q${hx - 8} ${tip} ${hx} ${tip}Q${hx + 8} ${tip} ${hx + 8} ${tip + 12}V${guardY}Z" fill="${blade}" ${ol(k)}/>` +
    `<path d="M${hx + 2} ${guardY - 2}V${tip + 12}Q${hx + 2} ${tip + 4} ${hx + 6} ${tip + 8}V${guardY - 2}Z" fill="${k.shade(blade)}"/>` +
    `<path d="M${hx - 3} ${guardY - 8}V${tip + 14}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>` +
    // grip and pommel (mostly under the hand)
    `<path d="M${hx - 5} ${guardY + 4}V${hy + 18}H${hx + 5}V${guardY + 4}Z" fill="#7a4a2b" ${ol(k)}/>` +
    `<circle cx="${hx}" cy="${hy + 22}" r="6" fill="#f5b301" ${ol(k)}/>` +
    // cross guard with a gem
    `<path d="M${hx - 22} ${guardY - 2}Q${hx - 24} ${guardY + 6} ${hx - 16} ${guardY + 6}H${hx + 16}Q${hx + 24} ${guardY + 6} ${hx + 22} ${guardY - 2}Q${hx + 20} ${guardY - 6} ${hx + 14} ${guardY - 4}H${hx - 14}Q${hx - 20} ${guardY - 6} ${hx - 22} ${guardY - 2}Z" fill="#f5b301" ${ol(k)}/>` +
    `<circle cx="${hx}" cy="${guardY + 1}" r="3.6" fill="#e5484d" ${ol(k, 1.6)}/>`
  );
}

/** Dusk sky, a stone castle with towers and pennants, and a green hill. */
function castle(k: PartKit): string {
  const stone = '#a3a8c3';
  const sh = k.shade(stone);
  const merlons = (x: number, y: number, w: number, n: number) =>
    `M${x} ${y}` +
    Array.from({ length: n }, (_, i) => {
      const s = w / n;
      return i % 2 ? `h${s}` : `v-8h${s}v8`;
    }).join('');
  const tower = (x: number, w: number, top: number, roof: string) =>
    `<path d="M${x} 260V${top}${merlons(0, 0, w, 5).replace(/^M0 0/, '')}V260Z" fill="${stone}" ${ol(k)}/>` +
    `<path d="M${x + w / 2 - 4} ${top + 26}v-6a4 4 0 0 1 8 0v6Z" fill="#2a2238"/>` +
    `<path d="M${x - 4} ${top - 8}L${x + w / 2} ${top - 40}L${x + w + 4} ${top - 8}Z" fill="${roof}" ${ol(k)}/>` +
    `<path d="M${x + w / 2} ${top - 40}V${top - 54}l12 4-12 4" fill="#f5b301" ${ol(k, 1.6)}/>`;
  return (
    `<rect width="256" height="256" fill="#f6c6a8"/>` +
    `<path d="M0 0H256V120Q128 96 0 120Z" fill="#b9a3e3"/>` +
    `<circle cx="34" cy="40" r="12" fill="#fff3d6" ${ol(k)}/>` +
    // curtain wall behind
    `<path d="M0 260V164${merlons(0, 0, 256, 21).replace(/^M0 0/, '')}V260Z" fill="${sh}" ${ol(k)}/>` +
    tower(6, 40, 120, '#5b4bb7') +
    tower(210, 40, 108, '#c0262d') +
    `<path d="M-4 260V214Q60 196 128 210T260 206V260Z" fill="#8fd18a" ${ol(k)}/>`
  );
}

export const MEDIEVAL_PARTS: Record<string, AvatarPartDef> = {
  'hat.wizard': { layer: 'head-front', hidesHair: false, svg: wizardHat },
  'top.wizard-robe': { layer: 'body', svg: wizardRobe },
  'held.staff': { layer: 'front', svg: staff },
  'back.cape': { layer: 'back', svg: cape, svgFront: capeFront },
  'hat.crown': { layer: 'head-front', hidesHair: false, svg: crown },
  'top.armor': { layer: 'body', svg: armor },
  'held.sword': { layer: 'front', svg: sword },
  'background.castle': { layer: 'background', svg: castle },
};
