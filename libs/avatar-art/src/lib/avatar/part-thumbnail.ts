/**
 * Shop / builder / inventory thumbnails for `part:` items: the part drawn on
 * a neutral mannequin (the same renderer as the avatar), cropped by slot so
 * a hat fills its square instead of being a speck on a bust.
 */
import { AVATAR_PARTS, partKeyOf } from '@codify/domain';
import { DEFAULT_AVATAR_CONFIG, SHIRT_COLORS } from '@codify/ui-core';
import { AVATAR_ANCHORS, PART_OUTLINE } from './avatar-anchors.js';
import { AVATAR_PART_ART, type PartKit } from './avatar-parts.registry.js';
import { shadeOf } from './bust.js';
import { prefixIds, renderAvatarSvg } from './render-avatar.js';

/**
 * Mid skin, short hair, a friendly mouth, no glasses or earrings. The shirt
 * is the neutral slate from the allow-list (a shirt outside it would be
 * re-rolled by the config normaliser).
 */
const MANNEQUIN = {
  ...DEFAULT_AVATAR_CONFIG,
  glasses: 'none',
  earrings: 'none',
  features: [] as string[],
  mouth: 'variant01',
  shirtColor: SHIRT_COLORS[7],
};

const { headBox: HB, hand } = AVATAR_ANCHORS;
const crop = (x: number, y: number, w: number, h: number) =>
  `${x} ${y} ${w} ${h}`;

const HEAD_CROP = crop(HB.x - 12, 0, HB.w + 24, HB.h + 14);
const TORSO_CROP = crop(36, 168, 184, 88);
const VIEWBOX: Record<string, string> = {
  HAT: HEAD_CROP,
  HAIR: HEAD_CROP,
  GLASSES: HEAD_CROP,
  TOP: TORSO_CROP,
  ACCESSORY: TORSO_CROP,
  HELD: crop(hand[0] - 40, hand[1] - 52, 80, 80),
  BACK: crop(16, 40, 224, 216),
  BACKGROUND: '0 0 256 256',
};

const cache = new Map<string, string | null>();

/** `null` unless `spriteAssetId` is a `part:` token with registered art. */
export function renderPartThumbnailSvg(
  spriteAssetId: string,
  opts: { idPrefix?: string } = {},
): string | null {
  const cacheKey = `${opts.idPrefix ?? ''}|${spriteAssetId}`;
  const hit = cache.get(cacheKey);
  if (hit !== undefined) return hit;
  const svg = build(spriteAssetId, opts.idPrefix);
  cache.set(cacheKey, svg);
  return svg;
}

function build(spriteAssetId: string, idPrefix?: string): string | null {
  const key = partKeyOf(spriteAssetId);
  if (!key || !Object.hasOwn(AVATAR_PART_ART, key)) return null;
  if (!Object.hasOwn(AVATAR_PARTS, key)) return null;
  const slot = AVATAR_PARTS[key].slot;
  const viewBox = VIEWBOX[slot];
  if (!viewBox) return null;
  const prefix = idPrefix ?? `cdf-pt-${key.replace(/[^a-z0-9]/gi, '-')}`;

  if (slot === 'BACKGROUND') {
    // Background only: no figure at all.
    const kit: PartKit = {
      outline: PART_OUTLINE,
      shade: shadeOf,
      anchors: AVATAR_ANCHORS,
      shirt: MANNEQUIN.shirtColor,
    };
    const inner = prefixIds(AVATAR_PART_ART[key].svg(kit), `${prefix}-`);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" class="cdf-avatar-art">${inner}</svg>`;
  }

  return renderAvatarSvg(
    MANNEQUIN,
    { [slot]: { spriteAssetId } },
    { idPrefix: prefix },
  ).replace('viewBox="0 0 256 256"', `viewBox="${viewBox}"`);
}
