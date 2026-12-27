import { BadRequestException } from '@nestjs/common';
import {
  GAMIFICATION_CONFIG_DEFAULTS,
  GamificationConfigService,
  validateConfigValue,
} from './gamification-config.service.js';

function makePrisma(initial: Record<string, unknown> = {}) {
  const rows = new Map(Object.entries(initial));
  const prisma = {
    gamificationConfig: {
      findUnique: async ({ where }: { where: { key: string } }) =>
        rows.has(where.key)
          ? {
              key: where.key,
              value: rows.get(where.key),
              updatedAt: new Date(),
            }
          : null,
      findMany: async ({ where }: { where: { key: { in: string[] } } }) =>
        where.key.in
          .filter((k) => rows.has(k))
          .map((k) => ({ key: k, value: rows.get(k), updatedAt: new Date(0) })),
      upsert: ({
        where,
        create,
      }: {
        where: { key: string };
        create: { value: unknown };
      }) => {
        rows.set(where.key, create.value);
        return Promise.resolve();
      },
      deleteMany: ({ where }: { where: { key: string } }) => {
        rows.delete(where.key);
        return Promise.resolve();
      },
    },
    $transaction: async (ops: Promise<unknown>[]) => Promise.all(ops),
  };
  return { prisma, rows };
}

describe('validateConfigValue', () => {
  it('accepts defaults for every key', () => {
    for (const [k, v] of Object.entries(GAMIFICATION_CONFIG_DEFAULTS)) {
      expect(validateConfigValue(k as never, v)).toBeNull();
    }
  });
  it('rejects out-of-range or malformed values', () => {
    expect(validateConfigValue('multiplier.cap', 0)).not.toBeNull();
    expect(validateConfigValue('multiplier.cap', '30')).not.toBeNull();
    expect(validateConfigValue('billing.pastDueGraceDays', 2.5)).not.toBeNull();
    expect(
      validateConfigValue('billing.firstPaymentBonusCoins', -1),
    ).not.toBeNull();
    expect(
      validateConfigValue('billing.firstPaymentBonusCoins', 100_001),
    ).not.toBeNull();
    expect(
      validateConfigValue('billing.firstPaymentBonusCoins', 100_000),
    ).toBeNull();
    expect(validateConfigValue('billing.firstPaymentBonusCoins', 0)).toBeNull();
    expect(validateConfigValue('billing.refundWindowDays', 366)).not.toBeNull();
    expect(validateConfigValue('billing.refundWindowDays', 1.5)).not.toBeNull();
    // Billing knobs: bonus off by default, 7-day refund window.
    expect(GAMIFICATION_CONFIG_DEFAULTS['billing.firstPaymentBonusCoins']).toBe(
      0,
    );
    expect(GAMIFICATION_CONFIG_DEFAULTS['billing.refundWindowDays']).toBe(7);
    expect(validateConfigValue('quest.dailyCount', 0)).not.toBeNull();
    expect(
      validateConfigValue('streak.milestones', { '0': { xp: 1, coins: 1 } }),
    ).not.toBeNull();
    expect(
      validateConfigValue('streak.milestones', { '7': { xp: -1, coins: 1 } }),
    ).not.toBeNull();
    expect(
      validateConfigValue('league.promotionReward', { xp: 1, coins: 1 }),
    ).not.toBeNull();
    expect(
      validateConfigValue('league.rank1Reward', { xp: 1, coins: 1, extra: 1 }),
    ).not.toBeNull();
  });
});

describe('earning.review', () => {
  const check = (v: unknown) => validateConfigValue('earning.review', v);
  it('takes a positive XP and daily limit, and any coins', () => {
    expect(check({ xp: 1, coins: 0, dailyCap: 1 })).toBeNull();
    expect(check({ xp: 5, coins: 2, dailyCap: 10 })).toBeNull();
  });
  it('refuses 0: the streak week would show a studied day as frozen', () => {
    for (const v of [
      { xp: 0, coins: 0, dailyCap: 5 },
      { xp: 5, coins: 0, dailyCap: 0 },
      { xp: 5, coins: 0, dailyCap: 11 },
      { xp: 5, coins: 0 },
      null,
    ])
      expect(check(v)).toMatch(/xp ≥ 1/);
  });
});

describe('pet config', () => {
  it('config defaults expose pet odds summing to 1', () => {
    for (const k of [
      'pets.odds.invite',
      'pets.odds.treat',
      'pets.odds.starter',
    ] as const) {
      const o = GAMIFICATION_CONFIG_DEFAULTS[k];
      const sum = o.COMMON + o.UNCOMMON + o.RARE + o.LEGENDARY;
      expect(sum).toBeCloseTo(1, 10);
    }
    expect(GAMIFICATION_CONFIG_DEFAULTS['pets.odds.invite']).toEqual({
      COMMON: 0.65,
      UNCOMMON: 0.28,
      RARE: 0.07,
      LEGENDARY: 0,
    });
    expect(GAMIFICATION_CONFIG_DEFAULTS['pets.odds.treat']).toEqual({
      COMMON: 0.35,
      UNCOMMON: 0.4,
      RARE: 0.2,
      LEGENDARY: 0.05,
    });
    expect(GAMIFICATION_CONFIG_DEFAULTS['pets.odds.starter']).toEqual({
      COMMON: 0.75,
      UNCOMMON: 0.25,
      RARE: 0,
      LEGENDARY: 0,
    });
    expect(GAMIFICATION_CONFIG_DEFAULTS['pets.pityThreshold']).toBe(8);
    expect(GAMIFICATION_CONFIG_DEFAULTS['pets.maxInvites']).toBe(3);
    expect(GAMIFICATION_CONFIG_DEFAULTS['pets.maxTreats']).toBe(3);
    expect(GAMIFICATION_CONFIG_DEFAULTS['pets.xpShare']).toBe(0.5);
    expect(GAMIFICATION_CONFIG_DEFAULTS['pets.stageXp']).toEqual({
      teen: 500,
      adult: 2000,
    });
  });

  it('rejects malformed pet values', () => {
    expect(
      validateConfigValue('pets.odds.invite', {
        COMMON: 0.5,
        UNCOMMON: 0.2,
        RARE: 0.1,
        LEGENDARY: 0,
      }),
    ).not.toBeNull();
    expect(
      validateConfigValue('pets.odds.treat', {
        COMMON: 1.2,
        UNCOMMON: -0.2,
        RARE: 0,
        LEGENDARY: 0,
      }),
    ).not.toBeNull();
    expect(validateConfigValue('pets.pityThreshold', 0)).not.toBeNull();
    expect(validateConfigValue('pets.maxInvites', 1.5)).not.toBeNull();
    expect(validateConfigValue('pets.xpShare', 2)).not.toBeNull();
    expect(
      validateConfigValue('pets.stageXp', { teen: 2000, adult: 500 }),
    ).not.toBeNull();
  });

  it('rejects LEGENDARY in invite odds and RARE+ in starter odds', () => {
    expect(
      validateConfigValue('pets.odds.invite', {
        COMMON: 0.6,
        UNCOMMON: 0.28,
        RARE: 0.07,
        LEGENDARY: 0.05,
      }),
    ).toMatch(/LEGENDARY/);
    expect(
      validateConfigValue('pets.odds.starter', {
        COMMON: 0.7,
        UNCOMMON: 0.25,
        RARE: 0.05,
        LEGENDARY: 0,
      }),
    ).toMatch(/RARE/);
    expect(
      validateConfigValue('pets.odds.starter', {
        COMMON: 0.7,
        UNCOMMON: 0.25,
        RARE: 0,
        LEGENDARY: 0.05,
      }),
    ).toMatch(/LEGENDARY/);
    // LEGENDARY stays allowed in treat odds.
    expect(
      validateConfigValue('pets.odds.treat', {
        COMMON: 0.35,
        UNCOMMON: 0.4,
        RARE: 0.2,
        LEGENDARY: 0.05,
      }),
    ).toBeNull();
  });
});

describe('GamificationConfigService', () => {
  it('falls back to the default when a row is missing or invalid', async () => {
    const { prisma } = makePrisma({ 'multiplier.cap': 'nonsense' });
    const svc = new GamificationConfigService(prisma as never);
    expect(await svc.get('multiplier.cap')).toBe(30);
    expect(await svc.get('quest.dailyCount')).toBe(3);
  });

  it('lists every known key with value, default and isDefault', async () => {
    const { prisma } = makePrisma({ 'quest.dailyCount': 4 });
    const svc = new GamificationConfigService(prisma as never);
    const list = await svc.list();
    expect(list.map((e) => e.key)).toEqual(
      Object.keys(GAMIFICATION_CONFIG_DEFAULTS),
    );
    const q = list.find((e) => e.key === 'quest.dailyCount')!;
    expect(q.value).toBe(4);
    expect(q.isDefault).toBe(false);
    expect(list.find((e) => e.key === 'multiplier.cap')!.isDefault).toBe(true);
  });

  it('updates valid keys, resets with null, returns the before values', async () => {
    const { prisma, rows } = makePrisma({ 'streak.freezeCap': 3 });
    const svc = new GamificationConfigService(prisma as never);
    const res = await svc.update({
      'multiplier.cap': 12.5,
      'streak.freezeCap': null,
    });
    expect(rows.get('multiplier.cap')).toBe(12.5);
    expect(rows.has('streak.freezeCap')).toBe(false);
    expect(res.before).toEqual({
      'multiplier.cap': null,
      'streak.freezeCap': 3,
    });
  });

  it('rejects unknown keys and invalid values atomically', async () => {
    const { prisma, rows } = makePrisma();
    const svc = new GamificationConfigService(prisma as never);
    await expect(
      svc.update({ 'multiplier.cap': 10, 'no.such.key': 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(svc.update({ 'multiplier.cap': -1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(rows.size).toBe(0);
  });
});
