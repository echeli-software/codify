/**
 * Pet cosmetics registry (pets-only identity). A shop item references a
 * cosmetic as `spriteAssetId: "<prefix>:<key>"`; the prefix decides which
 * slot may hold it. Shared by the API (admin validation, seed) and the
 * clients (rendering).
 */
import type { ItemSlot } from './items.js';
import { PET_CATALOG } from './pets/pet-catalog.js';
import { partKeyOf, AVATAR_PARTS } from './avatar-parts.js';

export const HABITAT_KEYS = [
  'sky',
  'jungle',
  'reef',
  'library',
  'dev-desk',
  'mountain-lake',
  'arcade',
  'rooftop',
  'night-city',
  'stage',
  'castle',
  'space',
  'pumpkin-patch',
  'snowy-village',
  'fireworks',
  'carnival',
  'code-fest',
  'spring-meadow',
  /** Never sold: the streak-100 reward. */
  'ember-valley',
] as const;
export const FRAME_KEYS = [
  'leaves',
  'waves',
  'clouds',
  'stars',
  'pixels',
  'circuit',
  'laurel',
] as const;
export const TRICK_KEYS = [
  'spin',
  'wiggle',
  'double-hop',
  'flip',
  'dance',
  'sparkle',
] as const;
/** The accessories a pet can wear from the shop (`petacc:<key>` items). */
export const PET_SHOP_ACCESSORY_KEYS = [
  'laco',
  'flor',
  'estrela',
  'coroa',
  'oculos',
  'gravata',
  'antena',
  'pena',
  'chapeu',
  'medalha',
  'festa',
  'cogumelo',
] as const;

export type HabitatKey = (typeof HABITAT_KEYS)[number];
export type FrameKey = (typeof FRAME_KEYS)[number];
export type TrickKey = (typeof TRICK_KEYS)[number];
export type PetShopAccessoryKey = (typeof PET_SHOP_ACCESSORY_KEYS)[number];

/** A flat colour per habitat, for the badge size where the scene is too small. */
export const HABITAT_SWATCH: Readonly<Record<HabitatKey, string>> =
  Object.freeze({
    sky: '#8fd0ff',
    jungle: '#3f9e4d',
    reef: '#2ab5c4',
    library: '#a9743f',
    'dev-desk': '#3b4a6b',
    'mountain-lake': '#5b9bb5',
    arcade: '#7a3fd1',
    rooftop: '#e0875a',
    'night-city': '#1f2547',
    stage: '#b3264f',
    castle: '#8a8fa3',
    space: '#14122e',
    'pumpkin-patch': '#e8761c',
    'snowy-village': '#d6e6f2',
    fireworks: '#2b1b4f',
    carnival: '#e83e8c',
    'code-fest': '#2fbf9b',
    'spring-meadow': '#9bd96a',
    'ember-valley': '#c2410c',
  });

export type CosmeticToken =
  | { kind: 'habitat'; key: HabitatKey }
  | { kind: 'frame'; key: FrameKey }
  | { kind: 'trick'; key: TrickKey }
  | { kind: 'petacc'; key: PetShopAccessoryKey }
  | { kind: 'color'; hex: string }
  | { kind: 'upload'; ref: string };

const KEYED = {
  habitat: HABITAT_KEYS,
  frame: FRAME_KEYS,
  trick: TRICK_KEYS,
  petacc: PET_SHOP_ACCESSORY_KEYS,
} as const;

/** Prefixes that belong to a typed token, so they never read as an upload. */
const RESERVED_PREFIXES = ['part:', 'emoji:'];

/**
 * `'habitat:sky'` → `{ kind: 'habitat', key: 'sky' }`. A known prefix with an
 * unknown key → null. `color:<hex>` and any other ref (an uploaded asset id
 * or URL) are `color` and `upload` tokens. `part:`/`emoji:` (legacy) → null.
 */
export function parseCosmeticToken(
  spriteAssetId: string | null | undefined,
): CosmeticToken | null {
  if (!spriteAssetId) return null;
  const colon = spriteAssetId.indexOf(':');
  const prefix = colon > 0 ? spriteAssetId.slice(0, colon) : '';
  if (Object.hasOwn(KEYED, prefix)) {
    const key = spriteAssetId.slice(colon + 1);
    const list = KEYED[prefix as keyof typeof KEYED] as readonly string[];
    return list.includes(key) ? ({ kind: prefix, key } as CosmeticToken) : null;
  }
  if (prefix === 'color') {
    const hex = spriteAssetId.slice(colon + 1);
    return /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(hex)
      ? { kind: 'color', hex }
      : null;
  }
  if (RESERVED_PREFIXES.some((p) => spriteAssetId.startsWith(p))) return null;
  return { kind: 'upload', ref: spriteAssetId };
}

/** `'petacc:laco'` → `'laco'`; anything but a shop accessory ref → null. */
export function petAccessoryKeyOf(
  spriteAssetId: string | null | undefined,
): PetShopAccessoryKey | null {
  const t = parseCosmeticToken(spriteAssetId);
  return t?.kind === 'petacc' ? t.key : null;
}

/**
 * Whether a sprite ref may be used by an item in `slot`:
 *   - PET_ACCESSORY — `petacc:` only;
 *   - BACKGROUND — `habitat:`, `color:` or an upload;
 *   - FRAME — `frame:`, `color:` or an upload;
 *   - EMOTE — `trick:` (and legacy `emoji:` until Task 22);
 *   - avatar slots — `part:` of the same slot (until Task 23);
 *   - each prefix fits only its own slot.
 */
export function isValidSpriteForSlot(
  spriteAssetId: string,
  slot: ItemSlot,
): boolean {
  if (spriteAssetId.startsWith('part:')) {
    const key = partKeyOf(spriteAssetId);
    const info =
      key && Object.hasOwn(AVATAR_PARTS, key) ? AVATAR_PARTS[key] : null;
    return info?.slot === slot;
  }
  if (spriteAssetId.startsWith('emoji:')) return slot === 'EMOTE';
  const t = parseCosmeticToken(spriteAssetId);
  if (!t) return false;
  switch (t.kind) {
    case 'petacc':
      return slot === 'PET_ACCESSORY';
    case 'habitat':
      return slot === 'BACKGROUND';
    case 'frame':
      return slot === 'FRAME';
    case 'trick':
      return slot === 'EMOTE';
    case 'color':
    case 'upload':
      return slot === 'BACKGROUND' || slot === 'FRAME';
  }
}

/** Whether a pet has a free accessory slot (no built-in accessory). */
export function petCanWearShopAccessory(entry: {
  art: { accessory: string };
}): boolean {
  return entry.art.accessory === 'none';
}

/** How many catalog pets can wear a shop accessory (164 of 200). */
export const SHOP_ACCESSORY_WEARERS: number = PET_CATALOG.filter(
  petCanWearShopAccessory,
).length;
