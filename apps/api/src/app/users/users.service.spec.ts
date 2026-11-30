import type { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from './users.service.js';
import type { CompleteOnboardingDto } from './users.dto.js';

const row = {
  id: 'u1',
  email: 's@codify.local',
  displayName: 'S',
  role: 'STUDENT',
  locale: 'pt-BR',
  timezone: 'America/Sao_Paulo',
  marketingEmailOptIn: false,
  quietHoursStart: null,
  quietHoursEnd: null,
  onboardedAt: null,
  lastSeenAt: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  totalXp: 0,
  coins: 0,
  referralCode: null,
};

function setup() {
  const prisma = {
    $transaction: jest.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
    user: {
      update: jest.fn(async () => row),
      updateMany: jest.fn(async () => ({ count: 1 })),
      findMany: jest.fn(async () => []),
      count: jest.fn(async () => 0),
    },
    userItem: {
      findFirst: jest.fn(async (): Promise<unknown> => null),
      update: jest.fn(async () => ({})),
    },
  };
  return {
    svc: new UsersService(prisma as unknown as PrismaService),
    prisma,
  };
}

describe('UsersService.update', () => {
  it('stamps onboardedAt only while it is still unset', async () => {
    const { svc, prisma } = setup();
    await svc.update('u1', { onboarded: true, displayName: 'New' });
    expect(prisma.user.updateMany).toHaveBeenCalledWith({
      where: { id: 'u1', onboardedAt: null },
      data: { onboardedAt: expect.any(Date) },
    });
    // The flag itself is not a column.
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { displayName: 'New' } }),
    );
  });

  it('leaves onboardedAt alone without the flag', async () => {
    const { svc, prisma } = setup();
    await svc.update('u1', { onboarded: false, locale: 'en-US' });
    expect(prisma.user.updateMany).not.toHaveBeenCalled();
  });
});

describe('UsersService petName (docs/08 §10)', () => {
  it('names the equipped pet; User.petName mirrors only the starter pet', async () => {
    const { svc, prisma } = setup();
    prisma.userItem.findFirst.mockResolvedValue({
      itemId: 'dog',
      nickname: 'Rex',
      source: 'PURCHASE',
    });
    const me = await svc.update('u1', { petName: ' Rex ' });
    expect(prisma.userItem.update).toHaveBeenCalledWith({
      where: { userId_itemId: { userId: 'u1', itemId: 'dog' } },
      data: { nickname: 'Rex' },
    });
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: {} }),
    );
    expect(me.petName).toBe('Rex');
  });

  it('keeps writing User.petName for the starter pet or with no pet out', async () => {
    const { svc, prisma } = setup();
    prisma.userItem.findFirst.mockResolvedValueOnce({
      itemId: 'kitten',
      nickname: null,
      source: 'ONBOARDING',
    });
    await svc.update('u1', { petName: 'Mimi' });
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { petName: 'Mimi' } }),
    );
    await svc.update('u1', { petName: '' });
    expect(prisma.user.update).toHaveBeenLastCalledWith(
      expect.objectContaining({ data: { petName: null } }),
    );
    expect(prisma.userItem.update).toHaveBeenCalledTimes(1);
  });
});

describe('UsersService.listForAdmin', () => {
  it('filters by role and searches email, name or exact id', async () => {
    const { svc, prisma } = setup();
    await svc.listForAdmin({ skip: 0, take: 20, q: ' ana ', role: 'TEACHER' });
    const where = {
      deletedAt: null,
      role: 'TEACHER',
      OR: [
        { email: { contains: 'ana', mode: 'insensitive' } },
        { displayName: { contains: 'ana', mode: 'insensitive' } },
        { id: 'ana' },
      ],
    };
    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where }),
    );
    expect(prisma.user.count).toHaveBeenCalledWith({ where });
  });

  it('filters by locale, last-seen range and subscription status', async () => {
    const { svc, prisma } = setup();
    const from = new Date('2026-10-01T00:00:00Z');
    const to = new Date('2026-11-01T00:00:00Z');
    await svc.listForAdmin({
      skip: 0,
      take: 20,
      locale: 'en-US',
      lastSeenFrom: from,
      lastSeenTo: to,
      subscriptionStatus: 'ACTIVE',
    });
    expect(prisma.user.count).toHaveBeenCalledWith({
      where: {
        deletedAt: null,
        locale: 'en-US',
        lastSeenAt: { gte: from, lte: to },
        subscriptions: { some: { status: 'ACTIVE' } },
      },
    });
  });

  it('subscriptionStatus NONE matches users without subscriptions', async () => {
    const { svc, prisma } = setup();
    await svc.listForAdmin({ skip: 0, take: 20, subscriptionStatus: 'NONE' });
    expect(prisma.user.count).toHaveBeenCalledWith({
      where: { deletedAt: null, subscriptions: { none: {} } },
    });
  });

  it('lists everyone not deleted without filters', async () => {
    const { svc, prisma } = setup();
    await svc.listForAdmin({ skip: 0, take: 20 });
    expect(prisma.user.count).toHaveBeenCalledWith({
      where: { deletedAt: null },
    });
  });
});

describe('UsersService.getById', () => {
  it('maps onboarding fields + interest slugs into MeResponse', async () => {
    const prisma = {
      userItem: { findFirst: async () => null },
      user: {
        findUnique: async () => ({
          id: 'u1',
          email: 'a@x',
          displayName: 'A',
          role: 'STUDENT',
          locale: 'pt-BR',
          timezone: 'UTC',
          marketingEmailOptIn: false,
          quietHoursStart: null,
          quietHoursEnd: null,
          onboardedAt: new Date('2026-06-30T00:00:00Z'),
          dailyXpGoal: 20,
          startingLevel: 'SOME',
          pushConsentAt: null,
          lastSeenAt: null,
          createdAt: new Date('2026-01-01T00:00:00Z'),
          totalXp: 100,
          coins: 5,
          interests: [
            { category: { slug: 'frontend' } },
            { category: { slug: 'ai-llms' } },
          ],
        }),
      },
    };
    const svc = new UsersService(prisma as never);
    const me = await svc.getById('u1');
    expect(me.dailyXpGoal).toBe(20);
    expect(me.startingLevel).toBe('SOME');
    expect(me.interests).toEqual(['frontend', 'ai-llms']);
    expect(me.pushConsentAt).toBeNull();
  });
});

describe('UsersService.completeOnboarding', () => {
  function makePrisma() {
    const calls: Record<string, unknown[]> = {
      deleteMany: [],
      createMany: [],
      update: [],
    };
    const tx = {
      userInterest: {
        deleteMany: async (a: unknown) => (
          calls.deleteMany.push(a),
          { count: 0 }
        ),
        createMany: async (a: unknown) => (
          calls.createMany.push(a),
          { count: 1 }
        ),
      },
      user: {
        update: async (a: unknown) => {
          calls.update.push(a);
          return {
            id: 'u1',
            email: 'a@x',
            displayName: 'A',
            role: 'STUDENT',
            locale: 'pt-BR',
            timezone: 'UTC',
            marketingEmailOptIn: false,
            quietHoursStart: null,
            quietHoursEnd: null,
            onboardedAt: new Date(),
            dailyXpGoal: 20,
            startingLevel: 'SOME',
            pushConsentAt: null,
            lastSeenAt: null,
            createdAt: new Date(),
            totalXp: 0,
            coins: 0,
            interests: [{ category: { slug: 'frontend' } }],
          };
        },
      },
    };
    const prisma = {
      userItem: { findFirst: async () => null },
      category: { findMany: async () => [{ id: 'cat-fe' }] },
      $transaction: async (fn: (t: typeof tx) => unknown) => fn(tx),
    };
    return { prisma, calls };
  }

  it('writes interests + onboarding fields and stamps onboardedAt', async () => {
    const { prisma, calls } = makePrisma();
    const svc = new UsersService(prisma as never);
    const dto: CompleteOnboardingDto = {
      dailyXpGoal: 20,
      startingLevel: 'SOME',
      interests: ['frontend'],
    };
    const me = await svc.completeOnboarding('u1', dto);
    expect(calls.deleteMany).toHaveLength(1);
    expect(calls.createMany).toHaveLength(1);
    const updateArg = calls.update[0] as {
      data: { dailyXpGoal: number; onboardedAt: Date };
    };
    expect(updateArg.data.dailyXpGoal).toBe(20);
    expect(updateArg.data.onboardedAt).toBeInstanceOf(Date);
    expect(me.interests).toEqual(['frontend']);
  });
});
