/**
 * Registry of in-repo avatar part art, keyed by the `part:<key>` ids of
 * `AVATAR_PARTS` (@codify/domain). Part files (Tasks 4–6) export a record
 * of defs and are registered at the bottom of this file, so anything that
 * reads `AVATAR_PART_ART` sees every collection.
 */
import type { AVATAR_ANCHORS } from './avatar-anchors.js';
import { BASICS_PARTS } from './parts/basics.js';
import { FUTURISTIC_PARTS } from './parts/futuristic.js';
import { GAMER_PARTS } from './parts/gamer.js';
import { MEDIEVAL_PARTS } from './parts/medieval.js';
import { MUSIC_PARTS } from './parts/music.js';
import { REWARDS_PARTS } from './parts/rewards.js';
import { WORLD_PARTS } from './parts/world.js';

/** Composite layer a part is drawn in (see `renderAvatarSvg`). */
export type AvatarPartLayer =
  | 'background'
  | 'back'
  | 'body'
  | 'head-back'
  | 'head-front'
  | 'front';

/** What a part's `svg` gets to draw with. */
export interface PartKit {
  /** Outline colour (`#2a2238`); stroke width is 2.4. */
  outline: string;
  /** The one shade tone: `mix(hex, #1b1030, .25)`. */
  shade: (hex: string) => string;
  anchors: typeof AVATAR_ANCHORS;
  /** The wearer's shirt colour (`#rrggbb`). */
  shirt: string;
}

export interface AvatarPartDef {
  layer: AvatarPartLayer;
  /** Suppresses the base Adventurer hair while equipped (helmets). */
  hidesHair?: boolean;
  /** Suppresses the base Adventurer glasses while equipped (visors). */
  hidesGlasses?: boolean;
  /** SVG markup in 256×256 canvas coordinates. */
  svg: (k: PartKit) => string;
  /**
   * Optional markup drawn in front of the bust and TOP (before the head and
   * HELD), e.g. a BACK part's straps or clasp.
   */
  svgFront?: (k: PartKit) => string;
}

const registry: Record<string, AvatarPartDef> = {};

/** Every registered part, by key. */
export const AVATAR_PART_ART: Readonly<Record<string, AvatarPartDef>> =
  registry;

/** Add part art; registering a key twice throws. */
export function registerAvatarParts(
  parts: Record<string, AvatarPartDef>,
): void {
  for (const key of Object.keys(parts))
    if (Object.hasOwn(registry, key))
      throw new Error(`avatar part "${key}" is already registered`);
  Object.assign(registry, parts);
}

registerAvatarParts(BASICS_PARTS);
registerAvatarParts(REWARDS_PARTS);
registerAvatarParts(MEDIEVAL_PARTS);
registerAvatarParts(FUTURISTIC_PARTS);
registerAvatarParts(GAMER_PARTS);
registerAvatarParts(MUSIC_PARTS);
registerAvatarParts(WORLD_PARTS);
