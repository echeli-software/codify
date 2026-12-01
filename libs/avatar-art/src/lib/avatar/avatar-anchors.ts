/**
 * Fixed geometry of the Avatar 2.0 composite, in the 256×256 canvas.
 * Calibrated by eye in the "Avatar/Anchors" Storybook story: the DiceBear
 * Adventurer head sits top-centre at `headBox`, the bust's shoulders meet
 * its neck, and HELD items sit at `hand` (lower right of the bust).
 * Item parts (Tasks 4–6) are drawn against these points, so changing one
 * means re-checking every part.
 */
export const AVATAR_ANCHORS = {
  /** Where the 762×762 Adventurer viewBox is placed. */
  headBox: { x: 44, y: 14, w: 168, h: 168 },
  /** Top of the skull (without hair). */
  headTop: [128, 50],
  /** Eye height (y). */
  eyeLine: 110,
  /** Bottom of the chin. */
  chin: [128, 148],
  shoulderL: [64, 186],
  shoulderR: [192, 186],
  /** Centre of the holding hand. */
  hand: [196, 228],
  /** Centre of the chest (badges, necklaces). */
  chest: [128, 212],
} as const satisfies {
  headBox: { x: number; y: number; w: number; h: number };
  headTop: readonly [number, number];
  eyeLine: number;
  chin: readonly [number, number];
  shoulderL: readonly [number, number];
  shoulderR: readonly [number, number];
  hand: readonly [number, number];
  chest: readonly [number, number];
};

/** Glow colours per rarity (docs/08 §3: a filter, not baked into assets). */
export const RARITY_GLOW: Record<string, string> = {
  UNCOMMON: '#4ade80',
  RARE: '#60a5fa',
  EPIC: '#f5b301',
  LEGENDARY: '#e879f9',
};

/** Part art line weight and colour (spec §6 art rules, 256-unit canvas). */
export const PART_OUTLINE = '#2a2238';
export const PART_OUTLINE_WIDTH = 2.4;
