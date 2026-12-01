/**
 * Avatar 2.0 item parts — the in-repo SVG layers drawn over the DiceBear
 * Adventurer head. An item references one as `spriteAssetId: "part:<key>"`;
 * the key must exist here with the same slot as the item. Shared by the API
 * (admin validation) and the clients (rendering).
 */
import type { ItemSlot } from './items.js';

/** The slots that have drawable part art. */
export type AvatarPartSlot =
  | 'TOP'
  | 'HAT'
  | 'HAIR'
  | 'GLASSES'
  | 'ACCESSORY'
  | 'BACKGROUND'
  | 'HELD'
  | 'BACK';

export type AvatarCollection =
  | 'basics'
  | 'medieval'
  | 'futuristic'
  | 'gamer'
  | 'music'
  | 'world'
  | 'rewards';

export interface AvatarPartInfo {
  slot: AvatarPartSlot;
  collection: AvatarCollection;
}

const part = (
  slot: AvatarPartSlot,
  collection: AvatarCollection,
): AvatarPartInfo => ({ slot, collection });

/** Every part key → its slot and collection. Key names are final. */
export const AVATAR_PARTS: Readonly<Record<string, AvatarPartInfo>> =
  Object.freeze({
    // basics
    'top.tee': part('TOP', 'basics'),
    'top.hoodie': part('TOP', 'basics'),
    'hat.cap': part('HAT', 'basics'),
    'hat.beanie': part('HAT', 'basics'),
    'glasses.round': part('GLASSES', 'basics'),
    'held.mug': part('HELD', 'basics'),
    'back.backpack': part('BACK', 'basics'),
    'background.sky': part('BACKGROUND', 'basics'),
    // medieval
    'hat.wizard': part('HAT', 'medieval'),
    'top.wizard-robe': part('TOP', 'medieval'),
    'held.staff': part('HELD', 'medieval'),
    'back.cape': part('BACK', 'medieval'),
    'hat.crown': part('HAT', 'medieval'),
    'top.armor': part('TOP', 'medieval'),
    'held.sword': part('HELD', 'medieval'),
    'background.castle': part('BACKGROUND', 'medieval'),
    // futuristic
    'glasses.visor': part('GLASSES', 'futuristic'),
    'top.neon-suit': part('TOP', 'futuristic'),
    'hair.neon': part('HAIR', 'futuristic'),
    'back.jetpack': part('BACK', 'futuristic'),
    'held.holo-tablet': part('HELD', 'futuristic'),
    'hat.antenna-band': part('HAT', 'futuristic'),
    'accessory.core-light': part('ACCESSORY', 'futuristic'),
    'background.night-city': part('BACKGROUND', 'futuristic'),
    // gamer
    'hat.headset': part('HAT', 'gamer'),
    'held.bytebox-controller': part('HELD', 'gamer'),
    'top.gamer-hoodie': part('TOP', 'gamer'),
    'glasses.pixel-shades': part('GLASSES', 'gamer'),
    'accessory.pixel-medal': part('ACCESSORY', 'gamer'),
    'hair.dyed-mint': part('HAIR', 'gamer'),
    'back.pixel-wings': part('BACK', 'gamer'),
    'background.arcade': part('BACKGROUND', 'gamer'),
    // music
    'hat.headphones': part('HAT', 'music'),
    'held.guitar': part('HELD', 'music'),
    'top.band-tee': part('TOP', 'music'),
    'back.guitar-case': part('BACK', 'music'),
    'held.mic': part('HELD', 'music'),
    'glasses.star-shades': part('GLASSES', 'music'),
    'accessory.note-necklace': part('ACCESSORY', 'music'),
    'background.stage': part('BACKGROUND', 'music'),
    // world — one item each country is proud of (spec §7.1)
    'held.football': part('HELD', 'world'), // Brazil
    'hat.marigold-crown': part('HAT', 'world'), // Mexico
    'accessory.maneki-charm': part('ACCESSORY', 'world'), // Japan
    'hat.olive-wreath': part('HAT', 'world'), // Greece
    'held.red-lantern': part('HELD', 'world'), // China
    'held.coffee-cup': part('HELD', 'world'), // Costa Rica
    'accessory.azulejo-pin': part('ACCESSORY', 'world'), // Portugal
    'hat.baseball-cap': part('HAT', 'world'), // USA
    // rewards
    'hat.blaze': part('HAT', 'rewards'), // streak 100
  });

const PART_PREFIX = 'part:';

/** `'part:hat.wizard'` → `'hat.wizard'`; any other ref → null. */
export function partKeyOf(spriteAssetId: string): string | null {
  if (!spriteAssetId.startsWith(PART_PREFIX)) return null;
  const key = spriteAssetId.slice(PART_PREFIX.length);
  return key.length > 0 ? key : null;
}

/**
 * Whether a sprite ref may be used by an item in `slot`:
 *   - `part:<key>` — the key exists and its slot matches;
 *   - `emoji:` — PET and EMOTE only;
 *   - `color:` — BACKGROUND and FRAME only;
 *   - anything else (uploaded asset id or URL) — any slot.
 */
export function isValidSpriteForSlot(
  spriteAssetId: string,
  slot: ItemSlot,
): boolean {
  if (spriteAssetId.startsWith(PART_PREFIX)) {
    const key = partKeyOf(spriteAssetId);
    const info =
      key && Object.hasOwn(AVATAR_PARTS, key) ? AVATAR_PARTS[key] : null;
    return info?.slot === slot;
  }
  if (spriteAssetId.startsWith('emoji:'))
    return slot === 'PET' || slot === 'EMOTE';
  if (spriteAssetId.startsWith('color:'))
    return slot === 'BACKGROUND' || slot === 'FRAME';
  return true;
}
