import { petEntry } from '@codify/domain';
import { SKIN_COLORS } from '@codify/ui-core';
import { ItemsService } from '../items/items.service.js';
import { LeaguesService } from './leagues.service.js';
import { ProfileService } from './profile.service.js';

/**
 * One user, one face: GET /avatar, the league row and the public profile
 * fill a partial stored config from the same user-id seed, and a user who
 * never saved a look keeps `config: null` on the social screens (initials).
 */

const ADULT = new Date('1990-01-01T00:00:00Z');
// A pre-Avatar-2.0 row: no seed, only a skin tone.
const PARTIAL = { v: 2, skinColor: SKIN_COLORS[3] };

async function ownAvatar(userId: string, stored: unknown) {
  const prisma = {
    user: {
      findUniqueOrThrow: jest.fn(async () => ({
        avatarConfig: stored,
        activePet: null,
      })),
    },
    equippedItem: { findMany: jest.fn(async () => [] as unknown[]) },
    userItem: { findFirst: jest.fn(async () => null) },
    asset: { findMany: jest.fn(async () => [] as unknown[]) },
  };
  const svc = new ItemsService(
    prisma as never,
    {} as never,
    {} as never,
    {} as never,
  );
  return (await svc.getAvatar(userId)).config;
}

async function profileOf(
  userId: string,
  stored: unknown,
  activePet: unknown = null,
) {
  const prisma = {
    user: {
      findFirst: jest.fn(async () => ({
        id: userId,
        displayName: 'Ana',
        totalXp: 0,
        avatarConfig: stored,
        activePet,
        timezone: 'UTC',
        birthDate: ADULT,
      })),
    },
    friendship: {
      findUnique: jest.fn(async () => null),
      count: jest.fn(async () => 0),
    },
    equippedItem: { findMany: jest.fn(async () => [] as unknown[]) },
    userBadge: { findMany: jest.fn(async () => [] as unknown[]) },
    progress: { count: jest.fn(async () => 0) },
    streak: { findUnique: jest.fn(async () => null) },
    userItem: {
      count: jest.fn(async () => 0),
      findFirst: jest.fn(async () => null),
    },
    asset: { findMany: jest.fn(async () => [] as unknown[]) },
    $queryRaw: jest.fn(async () => [] as unknown[]),
  };
  return new ProfileService(prisma as never).get(userId, 'viewer');
}

async function profileAvatar(userId: string, stored: unknown) {
  return (await profileOf(userId, stored)).avatar.config;
}

async function leagueAvatar(userId: string, stored: unknown) {
  const prisma = {
    $transaction: jest.fn(async (fn: (tx: unknown) => unknown) => fn({})),
    leagueMembership: {
      findFirst: jest.fn(async () => ({
        leagueId: 'L',
        league: { tier: 'BRONZE' },
      })),
      findMany: jest.fn(async () => [
        {
          userId,
          weeklyXp: 10,
          user: {
            id: userId,
            displayName: 'Ana',
            totalXp: 0,
            avatarConfig: stored,
            birthDate: ADULT,
            timezone: 'UTC',
          },
        },
      ]),
    },
    friendship: { findMany: jest.fn(async () => [] as unknown[]) },
    equippedItem: { findMany: jest.fn(async () => [] as unknown[]) },
    asset: { findMany: jest.fn(async () => [] as unknown[]) },
  };
  const svc = new LeaguesService(
    prisma as never,
    {} as never,
    { ensureMembership: jest.fn(async () => undefined) } as never,
    { get: jest.fn(async () => undefined) } as never,
    {} as never,
    {} as never,
  );
  const res = await svc.getCurrent(userId);
  return res.members[0].avatar.config;
}

describe('avatar config is seeded by user id on every surface', () => {
  it('league row and public profile match GET /avatar for a partial config', async () => {
    const own = await ownAvatar('ana', PARTIAL);
    expect(await leagueAvatar('ana', PARTIAL)).toEqual(own);
    expect(await profileAvatar('ana', PARTIAL)).toEqual(own);
  });

  it('two users with the same partial config get different faces', async () => {
    const ana = await leagueAvatar('ana', PARTIAL);
    const bia = await leagueAvatar('bia', PARTIAL);
    expect(ana).not.toEqual(bia);
  });

  it('keeps null when no look was ever saved (initials fallback)', async () => {
    expect(await leagueAvatar('ana', null)).toBeNull();
    expect(await profileAvatar('ana', null)).toBeNull();
  });
});

describe('public profile pet', () => {
  it('public profile pet is the active pet', async () => {
    const entry = petEntry('capivara.base');
    const p = await profileOf('ana', null, {
      entryKey: 'capivara.base',
      nickname: 'Cappy',
      xp: 2500,
    });
    expect(p.pet).toEqual({
      art: entry?.art,
      stage: 'adult',
      nickname: 'Cappy',
      names: entry?.names,
    });
    expect((await profileOf('ana', null)).pet).toBeNull();
  });
});
