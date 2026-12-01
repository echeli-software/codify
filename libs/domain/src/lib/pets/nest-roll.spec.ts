import { rollNest, type NestRollInput, type PetOdds } from './nest-roll.js';
import type { PetRarity } from './pet-catalog.js';

const INVITE: PetOdds = {
  COMMON: 0.65,
  UNCOMMON: 0.28,
  RARE: 0.07,
  LEGENDARY: 0,
};
const TREAT: PetOdds = {
  COMMON: 0.35,
  UNCOMMON: 0.4,
  RARE: 0.2,
  LEGENDARY: 0.05,
};

function pool(counts: Partial<Record<PetRarity, number>>) {
  return (Object.entries(counts) as [PetRarity, number][]).flatMap(
    ([rarity, n]) =>
      Array.from({ length: n }, (_, i) => ({ key: `${rarity}.${i}`, rarity })),
  );
}
const BIG = pool({ COMMON: 80, UNCOMMON: 60, RARE: 36, LEGENDARY: 12 });
const rarityOf = (key: string) => key.split('.')[0] as PetRarity;

const input = (over: Partial<NestRollInput> = {}): NestRollInput => ({
  seed: 'u1:nest:1',
  pool: BIG,
  owned: new Set(),
  odds: INVITE,
  count: 3,
  forceRarePlus: false,
  ...over,
});

describe('rollNest', () => {
  it('never returns owned or duplicate keys', () => {
    const owned = new Set(BIG.filter((_, i) => i % 2 === 0).map((e) => e.key));
    for (let i = 0; i < 500; i++) {
      const keys = rollNest(input({ seed: `s${i}`, owned, odds: TREAT }));
      expect(keys).toHaveLength(3);
      expect(new Set(keys).size).toBe(3);
      keys.forEach((k) => expect(owned.has(k)).toBe(false));
    }
  });

  it('respects odds over 20k seeded rolls within ±1.5pp', () => {
    for (const odds of [INVITE, TREAT]) {
      const tally: Record<PetRarity, number> = {
        COMMON: 0,
        UNCOMMON: 0,
        RARE: 0,
        LEGENDARY: 0,
      };
      let total = 0;
      for (let i = 0; i < 20000; i++)
        for (const k of rollNest(
          input({ seed: `odds-${i}`, odds, count: 1 }),
        )) {
          tally[rarityOf(k)]++;
          total++;
        }
      expect(total).toBe(20000);
      for (const r of Object.keys(odds) as PetRarity[])
        expect(Math.abs(tally[r] / total - odds[r])).toBeLessThanOrEqual(0.015);
    }
  });

  it('falls back lower then higher when a tier is empty', () => {
    const onlyRare = { COMMON: 0, UNCOMMON: 0, RARE: 1, LEGENDARY: 0 };
    // RARE empty, COMMON + UNCOMMON + LEGENDARY present → nearest lower is UNCOMMON.
    const p1 = pool({ COMMON: 5, UNCOMMON: 5, LEGENDARY: 5 });
    for (let i = 0; i < 50; i++)
      rollNest(input({ seed: `f${i}`, pool: p1, odds: onlyRare })).forEach(
        (k) => expect(rarityOf(k)).toBe('UNCOMMON'),
      );
    // RARE + UNCOMMON empty → COMMON (lower before higher).
    const p2 = pool({ COMMON: 5, LEGENDARY: 5 });
    for (let i = 0; i < 50; i++)
      rollNest(input({ seed: `g${i}`, pool: p2, odds: onlyRare })).forEach(
        (k) => expect(rarityOf(k)).toBe('COMMON'),
      );
    // No lower tier available → nearest higher.
    const onlyCommon = { COMMON: 1, UNCOMMON: 0, RARE: 0, LEGENDARY: 0 };
    const p3 = pool({ RARE: 5, LEGENDARY: 5 });
    for (let i = 0; i < 50; i++)
      rollNest(input({ seed: `h${i}`, pool: p3, odds: onlyCommon })).forEach(
        (k) => expect(rarityOf(k)).toBe('RARE'),
      );
  });

  it('forceRarePlus yields ≥1 RARE+ when available', () => {
    const starter = { COMMON: 0.75, UNCOMMON: 0.25, RARE: 0, LEGENDARY: 0 };
    for (let i = 0; i < 300; i++) {
      const keys = rollNest(
        input({ seed: `p${i}`, odds: starter, forceRarePlus: true }),
      );
      expect(keys).toHaveLength(3);
      expect(
        keys.some((k) => rarityOf(k) === 'RARE' || rarityOf(k) === 'LEGENDARY'),
      ).toBe(true);
    }
    // No RARE+ left un-owned → still a full nest, just without one.
    const owned = new Set(
      BIG.filter((e) => e.rarity === 'RARE' || e.rarity === 'LEGENDARY').map(
        (e) => e.key,
      ),
    );
    expect(rollNest(input({ owned, forceRarePlus: true }))).toHaveLength(3);
  });

  it('returns fewer than count when the pool is nearly exhausted, [] when exhausted', () => {
    const owned = new Set(BIG.map((e) => e.key));
    owned.delete('UNCOMMON.3');
    owned.delete('LEGENDARY.0');
    expect(rollNest(input({ owned })).sort()).toEqual([
      'LEGENDARY.0',
      'UNCOMMON.3',
    ]);
    expect(rollNest(input({ owned: new Set(BIG.map((e) => e.key)) }))).toEqual(
      [],
    );
    expect(rollNest(input({ pool: [] }))).toEqual([]);
  });

  it('is deterministic for the same seed', () => {
    const a = rollNest(input({ seed: 'same', odds: TREAT }));
    expect(rollNest(input({ seed: 'same', odds: TREAT }))).toEqual(a);
    const others = Array.from({ length: 20 }, (_, i) =>
      rollNest(input({ seed: `other${i}`, odds: TREAT })).join(),
    );
    expect(others.some((o) => o !== a.join())).toBe(true);
  });
});
