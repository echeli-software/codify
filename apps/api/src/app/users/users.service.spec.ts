import { UsersService } from './users.service.js';
import type { CompleteOnboardingDto } from './users.dto.js';

describe('UsersService.getById', () => {
  it('maps onboarding fields + interest slugs into MeResponse', async () => {
    const prisma = {
      user: {
        findUnique: async () => ({
          id: 'u1', email: 'a@x', displayName: 'A', role: 'STUDENT',
          locale: 'pt-BR', timezone: 'UTC', marketingEmailOptIn: false,
          quietHoursStart: null, quietHoursEnd: null,
          onboardedAt: new Date('2026-06-30T00:00:00Z'),
          dailyXpGoal: 20, startingLevel: 'SOME', pushConsentAt: null,
          lastSeenAt: null, createdAt: new Date('2026-01-01T00:00:00Z'),
          totalXp: 100, coins: 5,
          interests: [{ category: { slug: 'frontend' } }, { category: { slug: 'ai-llms' } }],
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
    const calls: Record<string, unknown[]> = { deleteMany: [], createMany: [], update: [] };
    const tx = {
      userInterest: {
        deleteMany: async (a: unknown) => (calls.deleteMany.push(a), { count: 0 }),
        createMany: async (a: unknown) => (calls.createMany.push(a), { count: 1 }),
      },
      user: {
        update: async (a: unknown) => {
          calls.update.push(a);
          return {
            id: 'u1', email: 'a@x', displayName: 'A', role: 'STUDENT', locale: 'pt-BR',
            timezone: 'UTC', marketingEmailOptIn: false, quietHoursStart: null, quietHoursEnd: null,
            onboardedAt: new Date(), dailyXpGoal: 20, startingLevel: 'SOME', pushConsentAt: null,
            lastSeenAt: null, createdAt: new Date(), totalXp: 0, coins: 0,
            interests: [{ category: { slug: 'frontend' } }],
          };
        },
      },
    };
    const prisma = {
      category: { findMany: async () => [{ id: 'cat-fe' }] },
      $transaction: async (fn: (t: typeof tx) => unknown) => fn(tx),
    };
    return { prisma, calls };
  }

  it('writes interests + onboarding fields and stamps onboardedAt', async () => {
    const { prisma, calls } = makePrisma();
    const svc = new UsersService(prisma as never);
    const dto: CompleteOnboardingDto = { dailyXpGoal: 20, startingLevel: 'SOME', interests: ['frontend'] };
    const me = await svc.completeOnboarding('u1', dto);
    expect(calls.deleteMany).toHaveLength(1);
    expect(calls.createMany).toHaveLength(1);
    const updateArg = calls.update[0] as { data: { dailyXpGoal: number; onboardedAt: Date } };
    expect(updateArg.data.dailyXpGoal).toBe(20);
    expect(updateArg.data.onboardedAt).toBeInstanceOf(Date);
    expect(me.interests).toEqual(['frontend']);
  });
});
