/**
 * Reward parts (earned, never sold). `hat.blaze` is the streak-100 reward:
 * a plum cap with a flame that licks up past the crown, an ember brim and
 * two sparkles.
 */
import type { AvatarPartDef, PartKit } from '../avatar-parts.registry.js';
import { capSvg, FACE_X, ol } from './basics.js';

const sparkle = (k: PartKit, x: number, y: number, r: number): string =>
  `<path d="M${x} ${y - r}Q${x + r * 0.2} ${y - r * 0.2} ${x + r} ${y}Q${x + r * 0.2} ${y + r * 0.2} ${x} ${y + r}Q${x - r * 0.2} ${y + r * 0.2} ${x - r} ${y}Q${x - r * 0.2} ${y - r * 0.2} ${x} ${y - r}Z" fill="#ffd23f" ${ol(k, 1.6)}/>`;

function blaze(k: PartKit): string {
  const x = FACE_X + 2;
  const flame =
    `<path d="M${x} 72C${x - 18} 72 ${x - 24} 58 ${x - 18} 46C${x - 16} 52 ${x - 12} 54 ${x - 10} 52C${x - 14} 40 ${x - 8} 24 ${x + 2} 12C${x + 2} 24 ${x + 8} 30 ${x + 12} 34C${x + 14} 30 ${x + 14} 26 ${x + 12} 22C${x + 24} 32 ${x + 26} 50 ${x + 20} 60C${x + 16} 68 ${x + 10} 72 ${x} 72Z" fill="#ff7a1a" ${ol(k)}/>` +
    `<path d="M${x} 70C${x - 9} 70 ${x - 12} 62 ${x - 8} 54C${x - 6} 58 ${x - 3} 58 ${x - 2} 56C${x - 4} 48 ${x} 40 ${x + 4} 36C${x + 4} 44 ${x + 10} 48 ${x + 10} 56C${x + 11} 64 ${x + 7} 70 ${x} 70Z" fill="#ffd23f"/>`;
  return (
    capSvg(k, '#4a2366', '#ff7a1a', flame) +
    sparkle(k, FACE_X - 50, 32, 7) +
    sparkle(k, FACE_X + 58, 24, 5)
  );
}

export const REWARDS_PARTS: Record<string, AvatarPartDef> = {
  'hat.blaze': { layer: 'head-front', svg: blaze },
};
