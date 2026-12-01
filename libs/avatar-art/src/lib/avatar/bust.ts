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

/** Neck half-width; the neckline dips between `cx ± (NECK_HALF + 2)`. */
export const NECK_HALF = 17;

const [CX, CHIN_Y] = AVATAR_ANCHORS.chin;
const [LX, LY] = AVATAR_ANCHORS.shoulderL;
const [RX, RY] = AVATAR_ANCHORS.shoulderR;
/** Shoulder line where it meets the neck. */
export const NECK_BASE_Y = LY - 10;

/**
 * The torso silhouette (shoulders, arms and chest down past the canvas
 * edge). TOP parts fill this path so they follow the bust exactly.
 */
export const TORSO_D =
  `M${LX - 26} 258C${LX - 24} ${LY + 16} ${LX - 14} ${LY + 2} ${LX} ${LY}` +
  `C${LX + 12} ${NECK_BASE_Y + 2} ${CX - NECK_HALF - 12} ${NECK_BASE_Y} ${CX - NECK_HALF - 2} ${NECK_BASE_Y}` +
  `Q${CX} ${NECK_BASE_Y + 22} ${CX + NECK_HALF + 2} ${NECK_BASE_Y}` +
  `C${CX + NECK_HALF + 12} ${NECK_BASE_Y} ${RX - 12} ${NECK_BASE_Y + 2} ${RX} ${RY}` +
  `C${RX + 14} ${RY + 2} ${RX + 24} ${RY + 16} ${RX + 26} 258Z`;

/** Armpit folds (shade tone), so the arms read against the chest. */
export function torsoFoldsSvg(color: string): string {
  const f = `fill="none" stroke="${shadeOf(color)}" stroke-width="${PART_OUTLINE_WIDTH * 1.5}" stroke-linecap="round"`;
  return (
    `<path d="M${LX + 6} 258C${LX + 4} ${LY + 30} ${LX + 6} ${LY + 22} ${LX + 10} ${LY + 16}" ${f}/>` +
    `<path d="M${RX - 6} 258C${RX - 4} ${RY + 30} ${RX - 6} ${RY + 22} ${RX - 10} ${RY + 16}" ${f}/>`
  );
}

/** Neck (skin) and shoulders + torso (shirt). */
export function bustSvg(skin: string, shirt: string): string {
  const nw = NECK_HALF;
  // The neck runs down into the neckline dip, so no gap shows under it.
  const neck =
    `<path d="M${CX - nw} ${CHIN_Y - 14}V${NECK_BASE_Y + 14}h${nw * 2}V${CHIN_Y - 14}Z" fill="${skin}" ${stroke}/>` +
    // shadow the chin casts on the neck
    `<path d="M${CX - nw + 1.2} ${CHIN_Y - 4}Q${CX} ${CHIN_Y + 14} ${CX + nw - 1.2} ${CHIN_Y - 4}V${CHIN_Y + 6}Q${CX} ${CHIN_Y + 20} ${CX - nw + 1.2} ${CHIN_Y + 6}Z" fill="${shadeOf(skin)}"/>`;
  const torso = `<path d="${TORSO_D}" fill="${shirt}" ${stroke}/>`;
  return `<g data-layer="bust">${neck}${torso}${torsoFoldsSvg(shirt)}</g>`;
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
