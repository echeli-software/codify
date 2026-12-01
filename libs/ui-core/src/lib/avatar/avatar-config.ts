/**
 * AvatarConfig v2: the free base look stored as JSON on `User.avatarConfig`.
 * The look is a set of allow-listed DiceBear Adventurer options. Shared by
 * the API (validation) and the client renderer, so both agree on the
 * allowed values. The API stores options only, never SVG.
 */

const pad = (n: number): string => String(n).padStart(2, '0');
const range = (prefix: string, from: number, to: number): string[] =>
  Array.from({ length: to - from + 1 }, (_, i) => `${prefix}${pad(from + i)}`);

/** Friendly Adventurer option allow-lists (curated 2026-12-01). */
export const ADVENTURER = {
  mouth: [
    'variant01',
    'variant05',
    'variant20',
    'variant21',
    'variant22',
    'variant23',
    'variant25',
    'variant26',
    'variant29',
    'variant30',
  ],
  eyes: [
    'variant02',
    'variant03',
    'variant05',
    'variant09',
    'variant10',
    'variant11',
    'variant13',
    'variant20',
    'variant23',
    'variant24',
  ],
  eyebrows: ['variant03', 'variant04', 'variant05', 'variant13', 'variant14'],
  hair: [...range('short', 1, 19), ...range('long', 1, 26)],
  glasses: ['none', ...range('variant', 1, 5)],
  earrings: ['none', ...range('variant', 1, 6)],
  features: ['blush', 'freckles', 'birthmark', 'mustache'],
} as const;

/** The 8 skin tones (descriptive labels live in i18n). */
export const SKIN_COLORS = [
  '#fbe4d5',
  '#f3d0b5',
  '#e8b996',
  '#d39a6a',
  '#b9875a',
  '#93603b',
  '#6b4128',
  '#4a2c1c',
] as const;

/** Curated hair palette (docs/08 §14: curated to avoid contrast traps). */
export const HAIR_COLORS = [
  '#1f1a17',
  '#4a3123',
  '#7b4b2a',
  '#b5793d',
  '#e2c178',
  '#a8a29e',
  '#b8432f',
  '#6d5bd0',
] as const;

/** Bust colours for the default top. */
export const SHIRT_COLORS = [
  '#6a2bff',
  '#14b8a6',
  '#ef4444',
  '#f59e0b',
  '#3b82f6',
  '#22c55e',
  '#ec4899',
  '#64748b',
] as const;

export interface AvatarConfig {
  v: 2;
  /** Adventurer seed (stable identity for any option left unset). */
  seed: string;
  skinColor: string;
  hair: string;
  hairColor: string;
  eyes: string;
  eyebrows: string;
  mouth: string;
  glasses: string;
  earrings: string;
  features: string[];
  shirtColor: string;
}

export const DEFAULT_AVATAR_CONFIG: Readonly<AvatarConfig> = {
  v: 2,
  seed: 'codify',
  skinColor: SKIN_COLORS[3],
  hair: 'short01',
  hairColor: HAIR_COLORS[1],
  eyes: 'variant02',
  eyebrows: 'variant03',
  mouth: 'variant01',
  glasses: 'none',
  earrings: 'none',
  features: [],
  shirtColor: SHIRT_COLORS[0],
};

const MAX_SEED = 64;

type ScalarKey = Exclude<keyof AvatarConfig, 'v' | 'seed' | 'features'>;

const SCALAR_RULES: Readonly<Record<ScalarKey, readonly string[]>> = {
  skinColor: SKIN_COLORS,
  hair: ADVENTURER.hair,
  hairColor: HAIR_COLORS,
  eyes: ADVENTURER.eyes,
  eyebrows: ADVENTURER.eyebrows,
  mouth: ADVENTURER.mouth,
  glasses: ADVENTURER.glasses,
  earrings: ADVENTURER.earrings,
  shirtColor: SHIRT_COLORS,
};
const SCALAR_KEYS = Object.keys(SCALAR_RULES) as ScalarKey[];

export const AVATAR_CONFIG_KEYS = [
  'v',
  'seed',
  ...SCALAR_KEYS,
  'features',
] as (keyof AvatarConfig)[];

export type AvatarConfigValidation =
  | { ok: true; value: Partial<AvatarConfig> }
  | { ok: false; errors: string[] };

/** Allow-list lookup, case-insensitive (colours come back canonical). */
function match(values: readonly string[], v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const l = v.toLowerCase();
  return values.find((x) => x.toLowerCase() === l) ?? null;
}

function matchFeatures(v: unknown): string[] | null {
  if (!Array.isArray(v)) return null;
  const out: string[] = [];
  for (const f of v) {
    const hit = match(ADVENTURER.features, f);
    if (hit === null) return null;
    if (!out.includes(hit)) out.push(hit);
  }
  return out;
}

const validSeed = (v: unknown): v is string =>
  typeof v === 'string' && v.length > 0 && v.length <= MAX_SEED;

/**
 * Validate a (partial) config patch: only known keys, each one of its
 * allow-listed values. Errors are `field: message` strings.
 */
export function validateAvatarConfig(input: unknown): AvatarConfigValidation {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    return { ok: false, errors: ['config: must be an object'] };
  const errors: string[] = [];
  const value: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(input as Record<string, unknown>)) {
    if (key === 'v') {
      if (v === 2) value['v'] = 2;
      else errors.push('v: must be 2');
    } else if (key === 'seed') {
      if (validSeed(v)) value['seed'] = v;
      else errors.push(`seed: must be a string of 1-${MAX_SEED} characters`);
    } else if (key === 'features') {
      const hit = matchFeatures(v);
      if (hit === null)
        errors.push(
          `features: must be a list of ${ADVENTURER.features.join(', ')}`,
        );
      else value['features'] = hit;
    } else if (Object.hasOwn(SCALAR_RULES, key)) {
      const values = SCALAR_RULES[key as ScalarKey];
      const hit = match(values, v);
      if (hit === null)
        errors.push(`${key}: must be one of ${values.join(', ')}`);
      else value[key] = hit;
    } else {
      errors.push(`${key}: unknown avatar setting`);
    }
  }
  return errors.length
    ? { ok: false, errors }
    : { ok: true, value: value as Partial<AvatarConfig> };
}

/** Small deterministic PRNG seeded from a string (FNV-1a + mulberry32). */
function seededRng(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A complete v2 config from whatever is stored. An object keeps its
 * valid v2 fields (so a partial config works as a patch) and re-rolls the
 * invalid or missing ones; anything else (null, garbage, v1) becomes a
 * fresh look, deterministic for the same seed
 * (`fallbackSeed`, else the stored seed, else 'codify').
 */
export function normalizeAvatarConfig(
  stored: unknown,
  fallbackSeed?: string,
): AvatarConfig {
  const rec =
    stored && typeof stored === 'object' && !Array.isArray(stored)
      ? (stored as Record<string, unknown>)
      : null;
  const seed =
    fallbackSeed ?? (rec && validSeed(rec['seed']) ? rec['seed'] : 'codify');
  const base = randomAvatarConfig(seededRng(seed), { seed });
  if (!rec) return base;
  const out: AvatarConfig = { ...base };
  if (validSeed(rec['seed'])) out.seed = rec['seed'];
  for (const key of SCALAR_KEYS) {
    const hit = match(SCALAR_RULES[key], rec[key]);
    if (hit !== null) out[key] = hit;
  }
  const features = matchFeatures(rec['features']);
  if (features !== null) out.features = features;
  return out;
}

/** A random look (the dressing room's "Random"); `rng` in [0, 1). */
export function randomAvatarConfig(
  rng: () => number,
  keep: Partial<AvatarConfig> = {},
): AvatarConfig {
  const pick = <T>(xs: readonly T[]): T =>
    xs[Math.min(xs.length - 1, Math.floor(rng() * xs.length))];
  const out: AvatarConfig = {
    v: 2,
    seed: `s${Math.floor(rng() * 36 ** 6).toString(36)}`,
    skinColor: pick(SKIN_COLORS),
    hair: pick(ADVENTURER.hair),
    hairColor: pick(HAIR_COLORS),
    eyes: pick(ADVENTURER.eyes),
    eyebrows: pick(ADVENTURER.eyebrows),
    mouth: pick(ADVENTURER.mouth),
    glasses: pick(ADVENTURER.glasses),
    earrings: pick(ADVENTURER.earrings),
    features: rng() < 0.5 ? [] : [pick(ADVENTURER.features)],
    shirtColor: pick(SHIRT_COLORS),
  };
  for (const [k, v] of Object.entries(keep))
    if (v !== undefined) (out as unknown as Record<string, unknown>)[k] = v;
  return out;
}
