import type { TrickKey } from '@codify/domain';

/** How long each trick plays once (ms). All stay within 1200. */
export const TRICK_MS: Readonly<Record<TrickKey, number>> = {
  spin: 700,
  wiggle: 600,
  'double-hop': 800,
  flip: 900,
  dance: 1200,
  sparkle: 1000,
};

export function isTrickKey(v: string): v is TrickKey {
  return Object.prototype.hasOwnProperty.call(TRICK_MS, v);
}
