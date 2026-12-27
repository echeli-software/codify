import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { SavingsGoalService } from './savings-goal.service.js';

const NOW = new Date('2026-12-28T12:00:00Z');
const item = (over: Record<string, unknown> = {}) => ({
  id: 'i1',
  name: 'Forest',
  slot: 'BACKGROUND',
  costCoins: 250,
  requiredLevel: 1,
  isPremiumOnly: false,
  isLimitedDrop: false,
  dropStartsAt: null,
  dropEndsAt: null,
  seasonEventKey: null,
  spriteAssetId: 'habitat:forest',
  isActive: true,
  deletedAt: null,
  ...over,
});

function setup(
  opts: {
    item?: Record<string, unknown> | null;
    coins?: number;
    owned?: boolean;
    premium?: boolean;
    event?: Record<string, unknown>;
  } = {},
) {
  const row = opts.item === undefined ? item() : opts.item;
  const prisma = {
    user: {
      findUniqueOrThrow: jest.fn(async () => ({
        coins: opts.coins ?? 75,
        totalXp: 0,
        savingsGoalItem: row,
      })),
      update: jest.fn(async () => ({})),
      updateMany: jest.fn(async () => ({ count: 1 })),
    },
    item: { findFirst: jest.fn(async () => row) },
    userItem: {
      findUnique: jest.fn(async () => (opts.owned ? { id: 'x' } : null)),
    },
    petEvent: {
      findMany: jest.fn(async () => (opts.event ? [opts.event] : [])),
    },
    asset: { findMany: jest.fn(async () => []) },
  };
  const access = { hasActiveSubscription: async () => !!opts.premium };
  return {
    prisma,
    svc: new SavingsGoalService(prisma as never, access as never),
  };
}
const closed = {
  isLimitedDrop: true,
  dropStartsAt: new Date('2026-12-01T00:00:00Z'),
  dropEndsAt: new Date('2026-12-28T00:00:00Z'),
};
const event = {
  key: 'cartola',
  startsAt: new Date('2025-12-20T00:00:00Z'),
  endsAt: new Date('2026-01-07T00:00:00Z'),
  isActive: true,
};

describe('SavingsGoalService', () => {
  it('shows the goal while coins are short, and once there are enough', async () => {
    for (const coins of [75, 250]) {
      const s = await setup({ coins }).svc.state('u', NOW);
      expect(s).toEqual({
        savingsGoalGoneId: null,
        savingsGoal: {
          itemId: 'i1',
          name: 'Forest',
          slot: 'BACKGROUND',
          spriteAssetId: 'habitat:forest',
          spriteUrl: null,
          costCoins: 250,
          availableUntil: null,
          returnsYearly: false,
        },
      });
    }
  });

  it('has nothing to say when none was picked', async () => {
    expect(await setup({ item: null }).svc.state('u', NOW)).toEqual({
      savingsGoal: null,
      savingsGoalGoneId: null,
    });
  });

  it('a limited or seasonal item carries the end of its sale', async () => {
    const end = new Date('2026-12-31T00:00:00Z');
    const limited = setup({ item: item({ ...closed, dropEndsAt: end }) });
    expect((await limited.svc.state('u', NOW)).savingsGoal).toMatchObject({
      availableUntil: end.toISOString(),
      returnsYearly: false,
    });
    const seasonal = setup({
      item: item({ seasonEventKey: 'cartola' }),
      event,
    });
    expect((await seasonal.svc.state('u', NOW)).savingsGoal).toMatchObject({
      availableUntil: '2027-01-07T00:00:00.000Z',
      returnsYearly: true,
    });
  });

  it.each([
    ['retired', { item: item({ isActive: false }) }, NotFoundException],
    ['deleted', { item: item({ deletedAt: NOW }) }, NotFoundException],
    ['sale closed', { item: item(closed) }, BadRequestException],
    [
      'season over',
      {
        item: item({ seasonEventKey: 'cartola' }),
        event: {
          ...event,
          startsAt: new Date('2025-06-01T00:00:00Z'),
          endsAt: new Date('2025-07-01T00:00:00Z'),
        },
      },
      BadRequestException,
    ],
    [
      'premium lapsed',
      { item: item({ isPremiumOnly: true }) },
      ForbiddenException,
    ],
    ['level too low', { item: item({ requiredLevel: 9 }) }, ForbiddenException],
    ['already owned', { owned: true }, ConflictException],
  ])('%s: hidden on read, refused on pick', async (name, opts, error) => {
    const { svc, prisma } = setup(opts);
    expect(await svc.state('u', NOW)).toEqual({
      savingsGoal: null,
      savingsGoalGoneId: 'i1',
    });
    // The query itself leaves out retired and deleted rows.
    if (error === NotFoundException)
      prisma.item.findFirst.mockResolvedValue(null);
    await expect(svc.set('u', 'i1', NOW)).rejects.toBeInstanceOf(error);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('a premium item is fine for a subscriber', async () => {
    const { svc } = setup({
      item: item({ isPremiumOnly: true }),
      premium: true,
    });
    expect((await svc.state('u', NOW)).savingsGoal?.itemId).toBe('i1');
  });

  it('pins one item in place of the last, and lets go of it', async () => {
    const { svc, prisma } = setup();
    expect((await svc.set('u', 'i1', NOW)).itemId).toBe('i1');
    expect(prisma.user.update).toHaveBeenLastCalledWith({
      where: { id: 'u' },
      data: { savingsGoalItemId: 'i1' },
    });
    await svc.clear('u', 'i1');
    // Only that one: a newer pick from another device stays.
    expect(prisma.user.updateMany).toHaveBeenCalledWith({
      where: { id: 'u', savingsGoalItemId: 'i1' },
      data: { savingsGoalItemId: null },
    });
  });
});
