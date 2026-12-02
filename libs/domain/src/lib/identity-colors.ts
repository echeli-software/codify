/**
 * The 12-colour identity palette: the colour a user picks (or is given by
 * default) to tell apart their rows in leagues, friends and comments.
 */
export const IDENTITY_COLORS = Object.freeze({
  c01: '#e5484d',
  c02: '#f76b15',
  c03: '#ffb224',
  c04: '#99d52a',
  c05: '#30a46c',
  c06: '#12a594',
  c07: '#00a2c7',
  c08: '#4a70ec',
  c09: '#7a62dc',
  c10: '#ab4aba',
  c11: '#e93d82',
  c12: '#8b8d98',
} as const);

export type IdentityColorKey = keyof typeof IDENTITY_COLORS;

const KEYS = Object.keys(IDENTITY_COLORS) as IdentityColorKey[];

/** FNV-1a (32 bit) of the user id, modulo the palette size. */
export function defaultIdentityColor(userId: string): IdentityColorKey {
  let h = 0x811c9dc5;
  for (let i = 0; i < userId.length; i++) {
    h ^= userId.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return KEYS[h % KEYS.length];
}

/** The stored colour when it is a palette key, else the per-user default. */
export function resolveIdentityColor(
  userId: string,
  stored: string | null | undefined,
): IdentityColorKey {
  return stored && Object.hasOwn(IDENTITY_COLORS, stored)
    ? (stored as IdentityColorKey)
    : defaultIdentityColor(userId);
}
