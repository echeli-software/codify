import { PET_CATALOG, publicPetNames } from '@codify/domain';
import { FriendsService } from '../leagues/friends.service.js';
import { LeaguesService } from '../leagues/leagues.service.js';
import { ProfileService } from '../leagues/profile.service.js';

/**
 * Pets-only identity on the social screens: every other user is shown as
 * a `PublicIdentity` (loaded in one batch, flag-aware), and nicknames
 * stay on the public profile only.
 */

const ADULT = new Date('1990-01-01T00:00:00Z');
const STAGE_XP = { teen: 500, adult: 2000 };
const RARE = PET_CATALOG.find(
  (x) => x.art.material !== 'none' && x.art.rarePart !== 'none' && x.art.aura,
)!;
const NICK = 'SecretNick';

/** Identity-forbidden keys (exact match inside an `identity` subtree). */
const FORBIDDEN = [
  'rarity',
  'family',
  'source',
  'key',
  'entryKey',
  'xp',
  'mood',
  'nickname',
];

function keysOf(v: unknown, out: string[] = []): string[] {
  if (Array.isArray(v)) v.forEach((x) => keysOf(x, out));
  else if (v && typeof v === 'object')
    for (const [k, x] of Object.entries(v)) {
      out.push(k);
      keysOf(x, out);
    }
  return out;
}

const userRows = () => [
  {
    id: 'u1',
    displayName: 'Ana',
    identityColor: null,
    activePet: { entryKey: RARE.key, nickname: NICK, xp: 2500 },
  },
  { id: 'u2', displayName: 'Bia', identityColor: 'c05', activePet: null },
];

function identityPrisma() {
  return {
    user: {
      findMany: jest.fn(async (args: { where: { id: { in: string[] } } }) =>
        userRows().filter((u) => args.where.id.in.includes(u.id)),
      ),
    },
    equippedItem: { findMany: jest.fn(async () => [] as unknown[]) },
    asset: { findMany: jest.fn(async () => [] as unknown[]) },
  };
}

function config(flag: { on: boolean }) {
  return {
    get: jest.fn(async () => undefined),
    getMany: jest.fn(async () => ({
      'pets.stageXp': STAGE_XP,
      'identity.publicBaseMaterial': flag.on,
    })),
  };
}

function leagueSetup(flag = { on: false }) {
  const member = (id: string, xp: number) => ({
    userId: id,
    weeklyXp: xp,
    user: {
      id,
      displayName: id === 'u1' ? 'Ana' : 'Bia',
      totalXp: 10,
      birthDate: ADULT,
      timezone: 'UTC',
    },
  });
  const prisma = {
    ...identityPrisma(),
    $transaction: jest.fn(async (fn: (tx: unknown) => unknown) => fn({})),
    leagueMembership: {
      findFirst: jest.fn(async () => ({
        leagueId: 'L',
        league: { tier: 'BRONZE', weekStart: new Date() },
      })),
      findMany: jest.fn(async () => [member('u1', 50), member('u2', 40)]),
    },
    friendship: { findMany: jest.fn(async () => [] as unknown[]) },
  };
  const svc = new LeaguesService(
    prisma as never,
    {} as never,
    { ensureMembership: jest.fn(async () => undefined) } as never,
    config(flag) as never,
    {} as never,
    {} as never,
  );
  return { svc, prisma };
}

describe('league identities', () => {
  it('league members carry identity and no nickname anywhere in the payload', async () => {
    const { svc, prisma } = leagueSetup();
    const res = await svc.getCurrent('u2');
    const [ana, bia] = res.members;
    expect(ana.identity.displayName).toBe('Ana');
    expect(ana.identity.pet?.art).toEqual(RARE.art);
    expect(ana.identity.pet?.stage).toBe('adult');
    expect(bia.identity.color).toBe('c05');
    expect('avatar' in ana).toBe(false);
    expect(keysOf(res)).not.toContain('nickname');
    expect(JSON.stringify(res)).not.toContain(NICK);
    for (const m of res.members) {
      const inner = keysOf(m.identity);
      for (const k of FORBIDDEN) expect(inner).not.toContain(k);
    }
    // One batched user query for the cohort, not one per row.
    expect(prisma.user.findMany).toHaveBeenCalledTimes(1);
  });

  it('a member with no pet has identity.pet null', async () => {
    const { svc } = leagueSetup();
    const res = await svc.getCurrent('u1');
    expect(res.members.find((m) => m.userId === 'u2')?.identity.pet).toBeNull();
  });

  it('publicBaseMaterial on: league identity has base material', async () => {
    const flag = { on: false };
    const { svc } = leagueSetup(flag);
    const off = (await svc.getCurrent('u1')).members[0].identity.pet!.art;
    expect(off.material).toBe(RARE.art.material);
    expect(off.rarePart).toBe(RARE.art.rarePart);
    flag.on = true;
    const on = (await svc.getCurrent('u1')).members[0].identity.pet!.art;
    expect(on.material).toBe('none');
    expect(on.rarePart).toBe('none');
    expect('aura' in on).toBe(false);
  });
});

describe('friends identities', () => {
  function friendsSetup(flag = { on: false }) {
    const prisma = {
      ...identityPrisma(),
      friendship: {
        findMany: jest.fn(async () => [
          {
            userAId: 'me',
            userBId: 'u1',
            since: new Date('2026-01-01T00:00:00Z'),
            userA: { id: 'me', displayName: 'Me', totalXp: 0 },
            userB: { id: 'u1', displayName: 'Ana', totalXp: 10 },
          },
          {
            userAId: 'me',
            userBId: 'u2',
            since: new Date('2026-01-02T00:00:00Z'),
            userA: { id: 'me', displayName: 'Me', totalXp: 0 },
            userB: { id: 'u2', displayName: 'Bia', totalXp: 10 },
          },
        ]),
      },
      friendRequest: {
        findMany: jest.fn(async () => [
          {
            id: 'r1',
            senderId: 'u1',
            sender: { displayName: 'Ana' },
            createdAt: new Date('2026-01-03T00:00:00Z'),
          },
        ]),
      },
    };
    const svc = new FriendsService(
      prisma as never,
      {} as never,
      {} as never,
      undefined,
      config(flag) as never,
    );
    return { svc, prisma };
  }

  it('friends and requests carry identity, no nickname', async () => {
    const { svc, prisma } = friendsSetup();
    const list = await svc.list('me');
    const reqs = await svc.incomingRequests('me');
    expect(list.map((f) => f.identity.displayName)).toEqual(['Ana', 'Bia']);
    expect(list[0].identity.pet?.art).toEqual(RARE.art);
    expect(list[1].identity.pet).toBeNull();
    expect(reqs[0].identity.displayName).toBe('Ana');
    for (const payload of [list, reqs]) {
      expect(keysOf(payload)).not.toContain('nickname');
      expect(JSON.stringify(payload)).not.toContain(NICK);
    }
    // One batched query per list.
    expect(prisma.user.findMany).toHaveBeenCalledTimes(2);
  });

  it('friends honour publicBaseMaterial', async () => {
    const { svc } = friendsSetup({ on: true });
    const [ana] = await svc.list('me');
    expect(ana.identity.pet?.art.material).toBe('none');
  });
});

describe('public profile identity', () => {
  function profileSetup(flag = { on: false }) {
    const prisma = {
      ...identityPrisma(),
      user: {
        ...identityPrisma().user,
        findFirst: jest.fn(async () => ({
          id: 'u1',
          displayName: 'Ana',
          totalXp: 120,
          activePet: { nickname: NICK },
          timezone: 'UTC',
          birthDate: ADULT,
        })),
      },
      friendship: {
        findUnique: jest.fn(async () => null),
        count: jest.fn(async () => 0),
      },
      userBadge: { findMany: jest.fn(async () => [] as unknown[]) },
      progress: { count: jest.fn(async () => 3) },
      streak: { findUnique: jest.fn(async () => null) },
      userItem: { count: jest.fn(async () => 0) },
      $queryRaw: jest.fn(async () => [] as unknown[]),
    };
    prisma.user.findMany = identityPrisma().user.findMany;
    const svc = new ProfileService(
      prisma as never,
      undefined,
      config(flag) as never,
    );
    return { svc, prisma };
  }

  it('public profile carries identity + moderated nickname; no rarity/mood/xp/key/codex count', async () => {
    const { svc } = profileSetup();
    const p = await svc.get('u1', 'viewer');
    expect(p.nickname).toBe(NICK);
    expect(p.identity.pet?.art).toEqual(RARE.art);
    // The bare species name, not the entry name (rarity is private).
    expect(p.identity.pet?.names).toEqual(publicPetNames(RARE));
    expect('pet' in p).toBe(false);
    expect('avatar' in p).toBe(false);
    for (const k of FORBIDDEN) expect(keysOf(p.identity)).not.toContain(k);
    // The nickname is a top-level field only, never inside the portrait.
    expect(JSON.stringify(p.identity)).not.toContain(NICK);
    // No Codex count or pet stats anywhere on the profile.
    const all = keysOf(p);
    for (const k of ['codex', 'codexCount', 'petsOwned', 'mood', 'rarity'])
      expect(all).not.toContain(k);
    expect(Object.keys(p.stats).sort()).toEqual([
      'coursesCompleted',
      'friends',
      'itemsOwned',
      'lessonsCompleted',
      'longestStreak',
      'streakDays',
    ]);
  });

  it('no drawable pet (key gone from the catalog): no nickname either', async () => {
    const { svc, prisma } = profileSetup();
    prisma.user.findMany = jest.fn(async () => [
      {
        id: 'u1',
        displayName: 'Ana',
        identityColor: null,
        activePet: { entryKey: 'retired.key', nickname: NICK, xp: 2500 },
      },
    ]);
    const p = await svc.get('u1', 'viewer');
    expect(p.identity.pet).toBeNull();
    expect(p.nickname).toBeNull();
  });

  it('profile identity honours publicBaseMaterial', async () => {
    const flag = { on: true };
    const { svc } = profileSetup(flag);
    const p = await svc.get('u1', 'viewer');
    expect(p.identity.pet?.art.material).toBe('none');
    expect(p.identity.pet?.art.rarePart).toBe('none');
    expect(JSON.stringify(p)).not.toContain(
      `"material":"${RARE.art.material}"`,
    );
  });
});
