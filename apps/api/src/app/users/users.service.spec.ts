import { UsersService } from './users.service.js';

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
