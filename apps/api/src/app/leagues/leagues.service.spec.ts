import { NotFoundException } from '@nestjs/common';
import { GAMIFICATION_CONFIG_DEFAULTS } from '../gamification/gamification-config.service.js';
import {
  LeaguesService,
  leagueResultCopy,
  leagueResultDue,
  weeklyBadgeSlug,
} from './leagues.service.js';
import { LeagueAccumulatorService } from './league-accumulator.service.js';

const config = {
  getMany: async (keys: string[]) =>
    Object.fromEntries(
      keys.map((k) => [
        k,
        GAMIFICATION_CONFIG_DEFAULTS[
          k as keyof typeof GAMIFICATION_CONFIG_DEFAULTS
        ],
      ]),
    ),
  get: async (k: keyof typeof GAMIFICATION_CONFIG_DEFAULTS) =>
    GAMIFICATION_CONFIG_DEFAULTS[k],
};

function setupRollover(memberCount: number) {
  const members = Array.from({ length: memberCount }, (_, i) => ({
    leagueId: 'L1',
    userId: `u${i}`,
    weeklyXp: (memberCount - i) * 10,
    rewardedAt: null as Date | null,
  }));
  const stamped = new Set<string>();
  const userBadges = new Set<string>();
  const tx = {
    leagueMembership: {
      updateMany: jest.fn(async ({ where }: { where: { userId: string } }) => {
        if (stamped.has(where.userId)) return { count: 0 };
        stamped.add(where.userId);
        return { count: 1 };
      }),
    },
    userBadge: {
      createMany: jest.fn(async ({ data }: { data: { userId: string }[] }) => {
        const k = data[0].userId;
        if (userBadges.has(k)) return { count: 0 };
        userBadges.add(k);
        return { count: 1 };
      }),
    },
    streak: {
      findUnique: jest.fn(async () => ({ freezesAvailable: 2 })),
      update: jest.fn(),
      create: jest.fn(),
    },
  };
  const prisma = {
    league: {
      findMany: jest.fn(async () => [{ id: 'L1', tier: 'SILVER', members }]),
    },
    badge: {
      findUnique: jest.fn(async () => null),
      create: jest.fn(async () => ({ id: 'B1' })),
    },
    $transaction: jest.fn(async (fn: (t: typeof tx) => Promise<unknown>) =>
      fn(tx),
    ),
  };
  const gamification = { grantReward: jest.fn(async () => ({})) };
  const push = { sendToUser: jest.fn(async () => ({ sent: 1 })) };
  const petGrants = {
    promotedInto: jest.fn(async () => ({ invites: 0, treats: 1 })),
    flush: jest.fn(async () => undefined),
  };
  const svc = new LeaguesService(
    prisma as never,
    gamification as never,
    {} as never,
    config as never,
    push as never,
    petGrants as never,
  );
  return { svc, prisma, tx, gamification, push, petGrants };
}

describe('LeaguesService.runRollover', () => {
  it('rewards, awards the weekly badge, and is idempotent (results are pushed Monday 09:00 local)', async () => {
    const { svc, tx, gamification, push, prisma } = setupRollover(10);
    const res = await svc.runRollover('2026-09-28T00:00:00.000Z');
    // 10 × 7/30 ≈ 2.3 → 2 promote.
    expect(res.promotions).toBe(2);
    expect(res.membersRewarded).toBe(10);
    expect(res.badgesAwarded).toBe(1);
    expect(res.pushesSent).toBe(0);
    expect(gamification.grantReward).toHaveBeenCalledTimes(2);
    expect(gamification.grantReward.mock.calls[0]).toEqual([
      expect.objectContaining({
        userId: 'u0',
        baseXp: 75,
        baseCoins: 150,
        idempotencyKey: 'league:L1:u0',
      }),
      tx,
    ]);
    // Freeze capped at streak.freezeCap (2) — already 2 banked.
    expect(tx.streak.update).toHaveBeenCalledWith({
      where: { userId: 'u0' },
      data: { freezesAvailable: 2 },
    });
    expect(prisma.badge.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          slug: 'league-champion-2026-09',
          isHidden: true,
        }),
      }),
    );
    // LEAGUE_RESULT is not sent at rollover (Sunday night in the Americas).
    expect(push.sendToUser).not.toHaveBeenCalled();

    const again = await svc.runRollover('2026-09-28T00:00:00.000Z');
    expect(again.membersRewarded).toBe(0);
    expect(again.pushesSent).toBe(0);
    expect(gamification.grantReward).toHaveBeenCalledTimes(2);
  });

  it('asks for the promotion pet treat once per promoted member, in the tx, then flushes', async () => {
    // The once-per-tier guard ("second GOLD promotion grants nothing") lives
    // in PetGrantsService.promotedInto and is covered by its own spec.
    const { svc, tx, petGrants } = setupRollover(10);
    await svc.runRollover('2026-09-28T00:00:00.000Z');
    expect(petGrants.promotedInto.mock.calls).toEqual([
      [tx, 'u0', 'GOLD'],
      [tx, 'u1', 'GOLD'],
    ]);
    // After commit: the cohort transaction's notices.
    expect(petGrants.flush).toHaveBeenCalledWith(tx);
    await svc.runRollover('2026-09-28T00:00:00.000Z');
    expect(petGrants.promotedInto).toHaveBeenCalledTimes(2);
  });

  it('scheduled run is disabled under jest', async () => {
    const { svc, prisma } = setupRollover(3);
    expect(await svc.runScheduledRollover()).toBeNull();
    expect(prisma.league.findMany).not.toHaveBeenCalled();
  });
});

describe('LeaguesService.getLastWeek', () => {
  it('404 before the rollover; maps the stamped membership + ledger rewards', async () => {
    const prisma = {
      leagueMembership: { findFirst: jest.fn(async () => null as unknown) },
      xpEvent: { findUnique: jest.fn(async () => ({ amount: 75 })) },
      coinTransaction: { findUnique: jest.fn(async () => ({ delta: 150 })) },
    };
    const svc = new LeaguesService(
      prisma as never,
      {} as never,
      {} as never,
      config as never,
      {} as never,
      {} as never,
    );
    const now = new Date('2026-10-07T12:00:00Z');
    await expect(svc.getLastWeek('u1', now)).rejects.toBeInstanceOf(
      NotFoundException,
    );

    prisma.leagueMembership.findFirst.mockResolvedValueOnce({
      leagueId: 'L1',
      finalRank: 1,
      promoted: true,
      demoted: false,
      league: { tier: 'SILVER', _count: { members: 12 } },
    });
    const res = await svc.getLastWeek('u1', now);
    expect(res).toEqual({
      tier: 'SILVER',
      newTier: 'GOLD',
      finalRank: 1,
      cohortSize: 12,
      promoted: true,
      demoted: false,
      xpReward: 75,
      coinReward: 150,
      freezeAwarded: true,
      weekStart: '2026-09-28T00:00:00.000Z',
    });
    expect(prisma.xpEvent.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { idempotencyKey: 'league:L1:u1' } }),
    );
  });
});

describe('league helpers', () => {
  it('weekly badge rotates monthly', () => {
    expect(weeklyBadgeSlug(new Date('2026-09-28T00:00:00Z'))).toBe(
      'league-champion-2026-09',
    );
  });
  it('localized result copy', () => {
    const r = {
      rank: 1,
      promoted: true,
      demoted: false,
      newTier: 'GOLD' as const,
    };
    expect(leagueResultCopy('pt-BR', 'SILVER', r).title).toContain('Ouro');
    expect(leagueResultCopy('en-US', 'SILVER', r).title).toContain('Gold');
  });
});

describe('LeagueAccumulatorService.ensureMembership', () => {
  it('takes the per-tier advisory lock and re-checks before placing', async () => {
    const calls: string[] = [];
    const tx = {
      leagueMembership: {
        findFirst: jest
          .fn()
          .mockImplementationOnce(async () => (calls.push('check'), null)) // existing
          .mockImplementationOnce(async () => (calls.push('prevTier'), null)) // resolveTier
          .mockImplementationOnce(
            async () => (calls.push('recheck'), { leagueId: 'L9' }),
          ),
        create: jest.fn(),
      },
      $executeRaw: jest.fn(async () => (calls.push('lock'), 1)),
      league: { findMany: jest.fn(), create: jest.fn() },
    };
    const svc = new LeagueAccumulatorService();
    const res = await svc.ensureMembership(tx as never, 'u1');
    expect(res).toEqual({ leagueId: 'L9' });
    expect(calls).toEqual(['check', 'prevTier', 'lock', 'recheck']);
    expect(tx.leagueMembership.create).not.toHaveBeenCalled();
  });
});

describe('LEAGUE_RESULT at Monday 09:00 user-local (ECO-10)', () => {
  // The week 2026-09-28 … ended at UTC Monday 2026-10-05 00:00.
  const monday = '2026-10-05';
  it('leagueResultDue follows the user zone', () => {
    // 2026-10-05T11:30Z = 08:30 São Paulo → not yet; 12:00Z = 09:00 → due.
    expect(
      leagueResultDue(
        new Date('2026-10-05T11:30:00Z'),
        'America/Sao_Paulo',
        monday,
      ),
    ).toBe(false);
    expect(
      leagueResultDue(
        new Date('2026-10-05T12:00:00Z'),
        'America/Sao_Paulo',
        monday,
      ),
    ).toBe(true);
    // Rollover time (00:05Z) is still Sunday evening in São Paulo.
    expect(
      leagueResultDue(
        new Date('2026-10-05T00:05:00Z'),
        'America/Sao_Paulo',
        monday,
      ),
    ).toBe(false);
    // Tokyo reaches Monday 09:00 at 00:00Z.
    expect(
      leagueResultDue(new Date('2026-10-05T00:05:00Z'), 'Asia/Tokyo', monday),
    ).toBe(true);
    // Later in the week it is still due (a missed hour catches up).
    expect(
      leagueResultDue(
        new Date('2026-10-07T03:00:00Z'),
        'America/Sao_Paulo',
        monday,
      ),
    ).toBe(true);
  });

  it('sendLeagueResults notifies due members once', async () => {
    const claimed = new Set<string>();
    const prisma = {
      leagueMembership: {
        findMany: jest.fn(async () => [
          {
            leagueId: 'L1',
            userId: 'sp',
            finalRank: 1,
            promoted: true,
            demoted: false,
            league: { tier: 'SILVER' },
            user: { timezone: 'America/Sao_Paulo' },
          },
          {
            leagueId: 'L1',
            userId: 'la',
            finalRank: 5,
            promoted: false,
            demoted: false,
            league: { tier: 'SILVER' },
            user: { timezone: 'America/Los_Angeles' },
          },
        ]),
      },
      idempotencyRecord: {
        create: jest.fn(async ({ data }: { data: { key: string } }) => {
          if (claimed.has(data.key)) {
            const { Prisma } = await import('@prisma/client');
            throw new Prisma.PrismaClientKnownRequestError('dup', {
              code: 'P2002',
              clientVersion: '7',
            });
          }
          claimed.add(data.key);
          return data;
        }),
      },
    };
    const push = { sendToUser: jest.fn(async () => ({ sent: 1 })) };
    const svc = new LeaguesService(
      prisma as never,
      {} as never,
      {} as never,
      config as never,
      push as never,
      {} as never,
    );
    // 13:00Z Monday: 10:00 São Paulo (due), 06:00 Los Angeles (not yet).
    const at = new Date('2026-10-05T13:00:00Z');
    expect(await svc.sendLeagueResults(at)).toEqual({
      due: 1,
      sent: 1,
      pushed: 1,
    });
    expect(push.sendToUser).toHaveBeenCalledWith(
      'sp',
      expect.any(Function),
      at,
    );
    const built = (
      push.sendToUser.mock.calls[0] as unknown as [
        string,
        (u: { locale: string }) => { kind: string; title: string },
      ]
    )[1]({ locale: 'en-US' });
    expect(built).toMatchObject({ kind: 'LEAGUE_RESULT' });
    expect(built.title).toMatch(/Gold/);
    // Re-run: already claimed → nothing new.
    expect((await svc.sendLeagueResults(at)).sent).toBe(0);
    expect(prisma.leagueMembership.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          league: { weekStart: new Date('2026-09-28T00:00:00Z') },
        }),
      }),
    );
  });
});
