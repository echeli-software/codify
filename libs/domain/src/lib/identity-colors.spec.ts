import {
  IDENTITY_COLORS,
  defaultIdentityColor,
  resolveIdentityColor,
} from './identity-colors.js';

describe('identity colours', () => {
  it('12 distinct colours', () => {
    const keys = Object.keys(IDENTITY_COLORS);
    expect(keys).toEqual(
      Array.from(
        { length: 12 },
        (_, i) => `c${String(i + 1).padStart(2, '0')}`,
      ),
    );
    const values = Object.values(IDENTITY_COLORS);
    for (const v of values) expect(v).toMatch(/^#[0-9a-f]{6}$/);
    expect(new Set(values).size).toBe(12);
  });

  it('defaultIdentityColor is stable per id and spreads 1,000 uuids over all 12 within ±40%', () => {
    expect(defaultIdentityColor('user-1')).toBe(defaultIdentityColor('user-1'));
    const counts: Record<string, number> = {};
    for (let i = 0; i < 1000; i++) {
      const c = defaultIdentityColor(
        `${((i * 2654435761) >>> 0).toString(16).padStart(8, '0')}-0000-4000-8000-${String(i).padStart(12, '0')}`,
      );
      counts[c] = (counts[c] ?? 0) + 1;
    }
    const expected = 1000 / 12;
    expect(Object.keys(counts)).toHaveLength(12);
    for (const n of Object.values(counts)) {
      expect(n).toBeGreaterThanOrEqual(expected * 0.6);
      expect(n).toBeLessThanOrEqual(expected * 1.4);
    }
  });

  it('resolveIdentityColor falls back to the default for unknown keys', () => {
    expect(resolveIdentityColor('u', 'c05')).toBe('c05');
    for (const bad of ['c13', 'red', '', null, undefined, 'toString'])
      expect(resolveIdentityColor('u', bad)).toBe(defaultIdentityColor('u'));
  });
});
