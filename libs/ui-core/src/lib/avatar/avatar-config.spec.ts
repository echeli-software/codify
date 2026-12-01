import {
  ADVENTURER,
  DEFAULT_AVATAR_CONFIG,
  HAIR_COLORS,
  SHIRT_COLORS,
  SKIN_COLORS,
  normalizeAvatarConfig,
  randomAvatarConfig,
  validateAvatarConfig,
} from './index.js';

const isV2 = (c: ReturnType<typeof normalizeAvatarConfig>): boolean =>
  c.v === 2 &&
  ADVENTURER.mouth.includes(c.mouth as never) &&
  ADVENTURER.eyes.includes(c.eyes as never) &&
  ADVENTURER.eyebrows.includes(c.eyebrows as never) &&
  ADVENTURER.hair.includes(c.hair as never) &&
  ADVENTURER.glasses.includes(c.glasses as never) &&
  ADVENTURER.earrings.includes(c.earrings as never) &&
  c.features.every((f) => ADVENTURER.features.includes(f as never)) &&
  (SKIN_COLORS as readonly string[]).includes(c.skinColor) &&
  (HAIR_COLORS as readonly string[]).includes(c.hairColor) &&
  (SHIRT_COLORS as readonly string[]).includes(c.shirtColor);

describe('avatar config v2', () => {
  it('has the expected palettes and allow-list sizes', () => {
    expect(SKIN_COLORS).toHaveLength(8);
    expect(HAIR_COLORS).toHaveLength(8);
    expect(SHIRT_COLORS).toHaveLength(8);
    expect(ADVENTURER.hair).toHaveLength(45);
    expect(ADVENTURER.glasses).toHaveLength(6);
    expect(ADVENTURER.earrings).toHaveLength(7);
    expect(isV2(DEFAULT_AVATAR_CONFIG as never)).toBe(true);
  });

  it('validate rejects mouth outside allow-list and unknown keys', () => {
    const res = validateAvatarConfig({ mouth: 'variant12', wings: true });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errors).toHaveLength(2);
      expect(res.errors[0]).toMatch(/^mouth: must be one of variant01/);
      expect(res.errors[1]).toBe('wings: unknown avatar setting');
    }
    expect(validateAvatarConfig(null)).toEqual({
      ok: false,
      errors: ['config: must be an object'],
    });
    expect(validateAvatarConfig([1]).ok).toBe(false);
    expect(validateAvatarConfig({ features: ['horns'] }).ok).toBe(false);
  });

  it('validate accepts a partial patch {hair:"long05"}', () => {
    expect(validateAvatarConfig({ hair: 'long05' })).toEqual({
      ok: true,
      value: { hair: 'long05' },
    });
  });

  it('validate canonicalises colour case and dedupes features', () => {
    expect(
      validateAvatarConfig({
        hairColor: HAIR_COLORS[2].toUpperCase(),
        features: ['blush', 'blush', 'freckles'],
      }),
    ).toEqual({
      ok: true,
      value: { hairColor: HAIR_COLORS[2], features: ['blush', 'freckles'] },
    });
  });

  it('normalize(v1 object) returns a full v2 config, deterministic per fallbackSeed', () => {
    const v1 = { skinTone: 'deep', baseHairStyle: 'curly', pose: 'wave' };
    const a = normalizeAvatarConfig(v1, 'user-1');
    expect(isV2(a)).toBe(true);
    expect(a.seed).toBe('user-1');
    expect(normalizeAvatarConfig(v1, 'user-1')).toEqual(a);
    expect(normalizeAvatarConfig(v1, 'user-2')).not.toEqual(a);
  });

  it('normalize(garbage | null | {v:2, mouth:"variant12"}) gives a valid v2', () => {
    for (const bad of [null, undefined, 'x', 7, ['x'], {}])
      expect(isV2(normalizeAvatarConfig(bad))).toBe(true);
    expect(normalizeAvatarConfig(null).seed).toBe('codify');
    const fixed = normalizeAvatarConfig({
      v: 2,
      seed: 'kid',
      hair: 'long05',
      mouth: 'variant12',
    });
    expect(isV2(fixed)).toBe(true);
    expect(fixed.mouth).not.toBe('variant12');
    expect(fixed.hair).toBe('long05');
    expect(fixed.seed).toBe('kid');
  });

  it('validate treats prototype keys as unknown, not a crash', () => {
    const res = validateAvatarConfig(
      JSON.parse('{"__proto__":1,"constructor":1,"toString":1}'),
    );
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errors).toContain('constructor: unknown avatar setting');
      expect(res.errors).toContain('toString: unknown avatar setting');
    }
  });

  it('normalize keeps valid fields of a partial config without v', () => {
    const c = normalizeAvatarConfig(
      { skinColor: SKIN_COLORS[3], hair: 'long05', eyes: 'bad' },
      'p',
    );
    expect(isV2(c)).toBe(true);
    expect(c.skinColor).toBe(SKIN_COLORS[3]);
    expect(c.hair).toBe('long05');
    expect(c.eyes).not.toBe('bad');
  });

  it('validate rejects non-objects and bad v / seed / features', () => {
    for (const input of [null, undefined, 'x', 3, ['hair']])
      expect(validateAvatarConfig(input)).toEqual({
        ok: false,
        errors: ['config: must be an object'],
      });
    const bad = validateAvatarConfig({
      v: 1,
      seed: '',
      features: ['blush', 'tattoo'],
    });
    expect(bad.ok).toBe(false);
    if (bad.ok) return;
    expect(bad.errors).toEqual([
      'v: must be 2',
      'seed: must be a string of 1-64 characters',
      expect.stringMatching(/^features: must be a list of /),
    ]);
    expect(validateAvatarConfig({ seed: 'x'.repeat(65) }).ok).toBe(false);
    expect(validateAvatarConfig({ features: 'blush' }).ok).toBe(false);
    expect(
      validateAvatarConfig({ v: 2, seed: 'abc', features: ['Blush'] }),
    ).toEqual({
      ok: true,
      value: { v: 2, seed: 'abc', features: ['blush'] },
    });
  });

  it('normalize uses the stored seed, else "codify", and keeps only valid features', () => {
    const stored = normalizeAvatarConfig({ seed: 'kid-7', features: 'x' });
    expect(stored.seed).toBe('kid-7');
    expect(stored).toEqual(normalizeAvatarConfig({ seed: 'kid-7' }));
    const fallback = normalizeAvatarConfig({ seed: 42 });
    expect(fallback).toEqual(normalizeAvatarConfig(null));
    expect(fallback.seed).toBe('codify');
    expect(
      normalizeAvatarConfig({ features: ['Freckles', 'blush'] }).features,
    ).toEqual(['freckles', 'blush']);
    expect(normalizeAvatarConfig({ seed: 'kid-7' }, 'other').seed).toBe(
      'kid-7',
    );
  });

  it('random without keep draws every field from rng', () => {
    const c = randomAvatarConfig(() => 0);
    expect(c).toMatchObject({
      v: 2,
      skinColor: SKIN_COLORS[0],
      hair: ADVENTURER.hair[0],
      features: [],
    });
  });

  it('random ignores undefined entries in keep', () => {
    const c = randomAvatarConfig(() => 0, { hair: undefined });
    expect(c.hair).toBe('short01');
  });

  it('random only draws allow-listed values over 500 draws', () => {
    let n = 1;
    const rng = () => {
      n = (n * 16807) % 2147483647;
      return (n - 1) / 2147483646;
    };
    for (let i = 0; i < 500; i++) {
      const c = randomAvatarConfig(rng);
      expect(isV2(c)).toBe(true);
      expect(c.features.length).toBeLessThanOrEqual(1);
    }
    expect(isV2(randomAvatarConfig(() => 1))).toBe(true);
    expect(randomAvatarConfig(() => 0, { hair: 'long26' }).hair).toBe('long26');
  });
});

describe('avatar entry points', () => {
  it('re-exports every palette from the module and the package root', async () => {
    const mod = await import('./index.js');
    const direct = await import('./avatar-config.js');
    const root = await import('../../index.js');
    for (const key of Object.keys(direct)) {
      expect((mod as Record<string, unknown>)[key]).toBe(
        (direct as Record<string, unknown>)[key],
      );
      expect((root as Record<string, unknown>)[key]).toBe(
        (direct as Record<string, unknown>)[key],
      );
    }
    expect(mod.AVATAR_CONFIG_KEYS).toContain('mouth');
    expect(mod.ADVENTURER.hair).toHaveLength(45);
  });
});
