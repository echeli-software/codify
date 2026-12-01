/**
 * The bust under the Adventurer head (spec §5.2): neck, shoulders and upper
 * torso, plus the holding hand. Drawn to the part art rules (flat fills,
 * outline #2a2238 at 2.4, round joins, one shade tone).
 */
import { mix, SHADE_TO } from '../color.js';
import {
  AVATAR_ANCHORS,
  PART_OUTLINE,
  PART_OUTLINE_WIDTH,
} from './avatar-anchors.js';

/** The one shade tone of the avatar art rules. */
export const shadeOf = (hex: string): string => mix(hex, SHADE_TO, 0.25);

const stroke = `stroke="${PART_OUTLINE}" stroke-width="${PART_OUTLINE_WIDTH}" stroke-linejoin="round" stroke-linecap="round"`;

/** Neck (skin) and shoulders + torso (shirt). */
export function bustSvg(skin: string, shirt: string): string {
  const [cx, chinY] = AVATAR_ANCHORS.chin;
  const [lx, ly] = AVATAR_ANCHORS.shoulderL;
  const [rx, ry] = AVATAR_ANCHORS.shoulderR;
  const nw = 17; // neck half-width
  const top = ly - 10; // shoulder line where it meets the neck
  const neck =
    `<path d="M${cx - nw} ${chinY - 14}V${top + 8}h${nw * 2}V${chinY - 14}Z" fill="${skin}" ${stroke}/>` +
    // shadow the chin casts on the neck
    `<path d="M${cx - nw + 1.2} ${chinY - 4}Q${cx} ${chinY + 14} ${cx + nw - 1.2} ${chinY - 4}V${chinY + 6}Q${cx} ${chinY + 20} ${cx - nw + 1.2} ${chinY + 6}Z" fill="${shadeOf(skin)}"/>`;
  const torso =
    `<path d="M${lx - 26} 258C${lx - 24} ${ly + 16} ${lx - 14} ${ly + 2} ${lx} ${ly}` +
    `C${lx + 12} ${top + 2} ${cx - nw - 12} ${top} ${cx - nw - 2} ${top}` +
    `Q${cx} ${top + 22} ${cx + nw + 2} ${top}` +
    `C${cx + nw + 12} ${top} ${rx - 12} ${top + 2} ${rx} ${ry}` +
    `C${rx + 14} ${ry + 2} ${rx + 24} ${ry + 16} ${rx + 26} 258Z" fill="${shirt}" ${stroke}/>`;
  // armpit folds in the shade tone, so the arms read against the chest
  const folds =
    `<path d="M${lx + 6} 258C${lx + 4} ${ly + 30} ${lx + 6} ${ly + 22} ${lx + 10} ${ly + 16}" fill="none" stroke="${shadeOf(shirt)}" stroke-width="${PART_OUTLINE_WIDTH * 1.5}" stroke-linecap="round"/>` +
    `<path d="M${rx - 6} 258C${rx - 4} ${ry + 30} ${rx - 6} ${ry + 22} ${rx - 10} ${ry + 16}" fill="none" stroke="${shadeOf(shirt)}" stroke-width="${PART_OUTLINE_WIDTH * 1.5}" stroke-linecap="round"/>`;
  return `<g data-layer="bust">${neck}${torso}${folds}</g>`;
}

/** The small holding hand at `AVATAR_ANCHORS.hand` (only with HELD). */
export function handSvg(skin: string): string {
  const [hx, hy] = AVATAR_ANCHORS.hand;
  return (
    `<g data-layer="hand">` +
    `<path d="M${hx - 11} ${hy - 2}c0-7 5-11 11-11s11 4 11 11v6c0 6-5 10-11 10s-11-4-11-10Z" fill="${skin}" ${stroke}/>` +
    `<path d="M${hx - 11} ${hy + 1}c-5-1-7 3-5 6s5 3 7 1" fill="${skin}" ${stroke}/>` +
    `<path d="M${hx - 5} ${hy - 9}v8M${hx + 1} ${hy - 10}v9M${hx + 7} ${hy - 9}v8" fill="none" ${stroke}/>` +
    `</g>`
  );
}
