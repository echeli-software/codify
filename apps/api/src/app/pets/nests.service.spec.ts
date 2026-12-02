import { PET_CATALOG, PET_CATALOG_VERSION, petEntry } from '@codify/domain';
import { NestsService } from './nests.service.js';
import { PetFamilyBadgesService } from './pet-family-badges.service.js';
import { PetGrantsService } from './pet-grants.service.js';
import { PetWalletService } from './pet-wallet.service.js';
import { catalogRowsFromCode, makeFakePetsDb } from './testing/fake-pets-db.js';

type Db = ReturnType<typeof makeFakePetsDb>;

function setup(opts: Parameters<typeof makeFakePetsDb>[0] = {}) {
  const db = makeFakePetsDb(opts);
  const wallets = new PetWalletService(
    db.prisma as never,
    db.configService as never,
  );
  const owned = new Set<string>();
  const notify = jest.fn(async () => ({ status: 'ok' }));
  const grants = new PetGrantsService(db.configService as never, wallets, {
    notify,
  } as never);
  const badges = {
    unlockBySlug: jest.fn(async (_tx: object, userId: string, slug: string) => {
      if (owned.has(`${userId}:${slug}`)) return null;
      owned.add(`${userId}:${slug}`);
      return {
        id: `badge-${slug}`,
        slug,
        name: slug,
        icon: 'paw',
        reward: { xp: 0, coins: 0 },
      };
    }),
  };
  const svc = new NestsService(
    db.prisma as never,
    db.configService as never,
    wallets,
    new PetFamilyBadgesService(badges as never),
    grants,
  );
  return { db, svc, badges, grants, notify };
}

async function expectError(p: Promise<unknown>, status: number, code: string) {
  await expect(p).rejects.toMatchObject({ status, response: { code } });
}

const NEST_KEYS = PET_CATALOG.filter((e) => e.availability === 'NEST').map(
  (e) => e.key,
);
const rarityOf = (k: string) => petEntry(k)?.rarity;

/** Pre-own `keys` for u1. */
function own(db: Db, keys: string[]) {
  for (const k of keys)
    db.instances.push({
      id: `own-${k}`,
      userId: 'u1',
      entryKey: k,
      nickname: null,
      adoptedAt: new Date(),
      source: 'NEST',
      xp: 0,
      accessoryItemId: null,
    });
}

const COMMON_ONLY = { COMMON: 1, UNCOMMON: 0, RARE: 0, LEGENDARY: 0 };

describe('NestsService', () => {
  it('open spends one invite, rolls 3 unowned unique candidates, stores seed + version', async () => {
    const { db, svc } = setup({ wallets: [{ userId: 'u1', invites: 2 }] });
    own(db, NEST_KEYS.slice(0, 50));

    const view = await svc.open('u1', {});

    expect(db.wallet().invites).toBe(1);
    expect(db.wallet().treats).toBe(0);
    expect(view.kind).toBe('invite');
    expect(view.candidates).toHaveLength(3);
    const keys = view.candidates.map((c) => c.key);
    expect(new Set(keys).size).toBe(3);
    for (const k of keys) expect(NEST_KEYS.slice(0, 50)).not.toContain(k);
    for (const c of view.candidates) {
      expect(c.art).toEqual(petEntry(c.key)?.art);
      expect(c.names['pt-BR']).toBeTruthy();
      expect(c.rarity).toBe(rarityOf(c.key));
    }
    expect(view.odds).toEqual({
      COMMON: 0.65,
      UNCOMMON: 0.28,
      RARE: 0.07,
      LEGENDARY: 0,
    });
    expect(view.pity).toEqual({ count: 0, threshold: 8 });
    expect(view.rerollUsed).toBe(false);

    const [nest] = db.nests;
    expect(db.nests).toHaveLength(1);
    expect(nest.seed).toMatch(/^[0-9a-f]{32}$/);
    expect(nest.dropTableVersion).toBe(PET_CATALOG_VERSION);
    expect(nest.status).toBe('OPEN');
    expect(nest.candidates).toEqual(keys);
    expect(await svc.current('u1')).toEqual(view);
  });

  it('creates the wallet lazily: no wallet → 400 pets.no_invite', async () => {
    const { db, svc } = setup();
    await expectError(svc.open('u1', {}), 400, 'pets.no_invite');
    expect(db.wallet()).toMatchObject({ invites: 0, treats: 0 });
  });

  it('a treat nest without a treat → 400 pets.no_treat, nothing spent', async () => {
    const { db, svc } = setup({ wallets: [{ userId: 'u1', invites: 1 }] });
    await expectError(svc.open('u1', { useTreat: true }), 400, 'pets.no_treat');
    expect(db.wallet().invites).toBe(1);
    expect(db.nests).toHaveLength(0);
  });

  it('a second open while one is OPEN → 409 pets.nest_open', async () => {
    const { db, svc } = setup({ wallets: [{ userId: 'u1', invites: 3 }] });
    await svc.open('u1', {});
    await expectError(svc.open('u1', {}), 409, 'pets.nest_open');
    expect(db.wallet().invites).toBe(2);
  });

  describe('concurrent opens → one OPEN nest, one invite spent', () => {
    it('serialized by the wallet row lock taken inside the transaction', async () => {
      const { db, svc } = setup({ wallets: [{ userId: 'u1', invites: 2 }] });
      const results = await Promise.allSettled([
        svc.open('u1', {}),
        svc.open('u1', {}),
      ]);
      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      const rejected = results.find((r) => r.status === 'rejected');
      expect(rejected).toMatchObject({
        reason: { status: 409, response: { code: 'pets.nest_open' } },
      });
      expect(db.nests.filter((n) => n.status === 'OPEN')).toHaveLength(1);
      expect(db.wallet().invites).toBe(1);
      expect(db.lockCalls.length).toBeGreaterThanOrEqual(2);
      for (const call of db.lockCalls) {
        expect(call).toMatchObject({ userId: 'u1', inTx: true });
        expect(call.sql).toMatch(/FROM "(User|PetWallet)".*FOR UPDATE/s);
      }
    });

    it('without the lock, the partial unique index P2002 maps to 409 pets.nest_open', async () => {
      const { db, svc } = setup({
        wallets: [{ userId: 'u1', invites: 2 }],
        locking: false,
      });
      const results = await Promise.allSettled([
        svc.open('u1', {}),
        svc.open('u1', {}),
      ]);
      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      expect(results.find((r) => r.status === 'rejected')).toMatchObject({
        reason: { status: 409, response: { code: 'pets.nest_open' } },
      });
      expect(db.nests.filter((n) => n.status === 'OPEN')).toHaveLength(1);
      // The fake has no rollback; the service writes the nest before the
      // wallet, so the losing transaction never reaches the decrement.
      expect(db.wallet().invites).toBe(1);
    });
  });

  it('treat nest can include LEGENDARY, invite nest cannot', async () => {
    // Every NEST entry owned except one COMMON: an invite nest offers that
    // one COMMON only — never a LEGENDARY (TREAT_ONLY), even though rollNest
    // would fall through to higher tiers.
    const lastCommon = NEST_KEYS.find(
      (k) => rarityOf(k) === 'COMMON',
    ) as string;
    const a = setup({ wallets: [{ userId: 'u1', invites: 1 }] });
    own(
      a.db,
      NEST_KEYS.filter((k) => k !== lastCommon),
    );
    const invite = await a.svc.open('u1', {});
    expect(invite.candidates.map((c) => c.key)).toEqual([lastCommon]);

    const b = setup({ wallets: [{ userId: 'u1', invites: 1, treats: 1 }] });
    own(b.db, NEST_KEYS);
    const treat = await b.svc.open('u1', { useTreat: true });
    expect(treat.kind).toBe('treat');
    expect(treat.candidates).toHaveLength(3);
    for (const c of treat.candidates) expect(c.rarity).toBe('LEGENDARY');
    expect(treat.odds).toEqual({
      COMMON: 0.35,
      UNCOMMON: 0.4,
      RARE: 0.2,
      LEGENDARY: 0.05,
    });
    expect(b.db.wallet()).toMatchObject({ invites: 0, treats: 0 });
  });

  it('never offers EVENT or RETIRED entries (effective availability)', async () => {
    const { db, svc } = setup({
      wallets: [{ userId: 'u1', invites: 1, treats: 1 }],
    });
    const keep = NEST_KEYS.slice(0, 2);
    // Retire every NEST entry but two via the admin override; own all LEGENDARY.
    for (const k of NEST_KEYS.slice(2))
      (
        db.catalog.get(k) as { availabilityOverride: string | null }
      ).availabilityOverride = 'RETIRED';
    own(
      db,
      PET_CATALOG.filter((e) => e.rarity === 'LEGENDARY').map((e) => e.key),
    );
    const view = await svc.open('u1', { useTreat: true });
    expect(view.candidates.map((c) => c.key).sort()).toEqual([...keep].sort());
  });

  it('a LEGENDARY overridden to NEST is never offered by an invite nest (fallback or pity)', async () => {
    const legends = PET_CATALOG.filter((e) => e.rarity === 'LEGENDARY').map(
      (e) => e.key,
    );
    const promote = (db: Db) => {
      for (const k of legends)
        (
          db.catalog.get(k) as { availabilityOverride: string | null }
        ).availabilityOverride = 'NEST';
    };
    // Fallback: every NEST entry owned except one COMMON — tiers above fall through.
    const lastCommon = NEST_KEYS.find(
      (k) => rarityOf(k) === 'COMMON',
    ) as string;
    const a = setup({ wallets: [{ userId: 'u1', invites: 1 }] });
    promote(a.db);
    own(
      a.db,
      NEST_KEYS.filter((k) => k !== lastCommon),
    );
    expect((await a.svc.open('u1', {})).candidates.map((c) => c.key)).toEqual([
      lastCommon,
    ]);

    // Pity-forced with every RARE owned: the RARE+ slot cannot reach LEGENDARY.
    for (let i = 0; i < 10; i++) {
      const b = setup({
        wallets: [{ userId: 'u1', invites: 1, nestsSinceRarePlus: 8 }],
      });
      promote(b.db);
      own(
        b.db,
        NEST_KEYS.filter((k) => rarityOf(k) === 'RARE'),
      );
      const v = await b.svc.open('u1', {});
      for (const c of v.candidates) expect(c.rarity).not.toBe('LEGENDARY');
    }

    // Nothing but promoted legendaries left → collection complete, invite kept.
    const c = setup({ wallets: [{ userId: 'u1', invites: 1 }] });
    promote(c.db);
    own(c.db, NEST_KEYS);
    await expectError(c.svc.open('u1', {}), 409, 'pets.collection_complete');
    expect(c.db.wallet().invites).toBe(1);
  });

  it('pity forces a RARE+ candidate at threshold', async () => {
    const below = setup({
      wallets: [{ userId: 'u1', invites: 1, nestsSinceRarePlus: 7 }],
      config: { 'pets.odds.invite': COMMON_ONLY },
    });
    const v1 = await below.svc.open('u1', {});
    expect(v1.candidates.every((c) => c.rarity === 'COMMON')).toBe(true);
    expect(v1.pity).toEqual({ count: 7, threshold: 8 });

    const at = setup({
      wallets: [{ userId: 'u1', invites: 1, nestsSinceRarePlus: 8 }],
      config: { 'pets.odds.invite': COMMON_ONLY },
    });
    const v2 = await at.svc.open('u1', {});
    expect(v2.candidates.filter((c) => c.rarity === 'RARE')).toHaveLength(1);
  });

  it('collection complete → 409 and invite kept', async () => {
    const { db, svc } = setup({ wallets: [{ userId: 'u1', invites: 1 }] });
    own(db, NEST_KEYS);
    await expectError(svc.open('u1', {}), 409, 'pets.collection_complete');
    expect(db.wallet().invites).toBe(1);
    expect(db.nests).toHaveLength(0);
  });

  it('2 left → nest with 2 candidates, invite spent', async () => {
    const { db, svc } = setup({ wallets: [{ userId: 'u1', invites: 1 }] });
    own(db, NEST_KEYS.slice(2));
    const view = await svc.open('u1', {});
    expect(view.candidates.map((c) => c.key).sort()).toEqual(
      NEST_KEYS.slice(0, 2).sort(),
    );
    expect(db.wallet().invites).toBe(0);
  });

  it('reroll once, second reroll 409', async () => {
    const { db, svc } = setup({ wallets: [{ userId: 'u1', invites: 1 }] });
    const first = await svc.open('u1', {});
    const second = await svc.reroll('u1');
    expect(second.id).toBe(first.id);
    expect(second.rerollUsed).toBe(true);
    expect(second.candidates).toHaveLength(3);
    const before = first.candidates.map((c) => c.key);
    for (const c of second.candidates) expect(before).not.toContain(c.key);
    expect(db.nests[0].candidates).toEqual(second.candidates.map((c) => c.key));
    expect(db.nests[0].rerollSeed).toMatch(/^[0-9a-f]{32}$/);
    expect(db.nests[0].rerollSeed).not.toBe(db.nests[0].seed);
    const originalSeed = db.nests[0].seed;
    expect(db.wallet().invites).toBe(0);

    await expectError(svc.reroll('u1'), 409, 'pets.reroll_used');
    expect(db.nests[0].seed).toBe(originalSeed);
  });

  it('reroll keeps current candidates eligible when excluding them leaves fewer', async () => {
    const { db, svc } = setup({ wallets: [{ userId: 'u1', invites: 1 }] });
    own(db, NEST_KEYS.slice(4)); // 4 left
    await svc.open('u1', {});
    const rerolled = await svc.reroll('u1');
    expect(rerolled.candidates).toHaveLength(3);
    for (const c of rerolled.candidates)
      expect(NEST_KEYS.slice(0, 4)).toContain(c.key);
  });

  it('reroll / adopt without an open nest → 404 pets.no_open_nest', async () => {
    const { svc } = setup();
    await expectError(svc.reroll('u1'), 404, 'pets.no_open_nest');
    await expectError(
      svc.adopt('u1', { key: 'capivara.base' }),
      404,
      'pets.no_open_nest',
    );
    expect(await svc.current('u1')).toBeNull();
  });

  it('adopt with a blocked name → 400 pets.name_not_allowed, nothing stored', async () => {
    const { db, svc } = setup({ wallets: [{ userId: 'u1', invites: 1 }] });
    const nest = await svc.open('u1', {});
    const pick = nest.candidates[0].key;
    for (const bad of ['m3rd4', 'ｓｈｉｔ', 'x'.repeat(21)]) {
      await expectError(
        svc.adopt('u1', { key: pick, nickname: bad }),
        400,
        'pets.name_not_allowed',
      );
    }
    expect(db.instances).toHaveLength(0);
    expect(db.nests[0].status).not.toBe('RESOLVED');
    expect(db.users.get('u1')?.activePetId ?? null).toBeNull();
    const pet = await svc.adopt('u1', { key: pick, nickname: 'Zoë' });
    expect(pet.nickname).toBe('Zoë');
  });

  it('adopt only a candidate; resolves nest; sets active when none', async () => {
    const { db, svc } = setup({ wallets: [{ userId: 'u1', invites: 2 }] });
    const nest = await svc.open('u1', {});
    const notCandidate = NEST_KEYS.find(
      (k) => !nest.candidates.some((c) => c.key === k),
    ) as string;
    await expectError(
      svc.adopt('u1', { key: notCandidate }),
      400,
      'pets.not_a_candidate',
    );

    const pick = nest.candidates[1].key;
    const pet = await svc.adopt('u1', { key: pick, nickname: '  Bolt  ' });
    expect(pet).toMatchObject({
      key: pick,
      nickname: 'Bolt',
      source: 'NEST',
      stage: 'baby',
      xp: 0,
      art: petEntry(pick)?.art,
      rarity: rarityOf(pick),
      accessoryItemId: null,
    });
    expect(db.nests[0]).toMatchObject({ status: 'RESOLVED', chosenKey: pick });
    expect(db.nests[0].resolvedAt).toBeInstanceOf(Date);
    expect(db.instances).toHaveLength(1);
    expect(db.users.get('u1')?.activePetId).toBe(db.instances[0].id);
    expect(await svc.current('u1')).toBeNull();

    // A second adoption does not replace the active pet.
    const nest2 = await svc.open('u1', {});
    await svc.adopt('u1', { key: nest2.candidates[0].key });
    expect(db.instances).toHaveLength(2);
    expect(db.users.get('u1')?.activePetId).toBe(db.instances[0].id);
  });

  it('adopt locks User then PetWallet (the lesson-completion lock order)', async () => {
    const { db, svc } = setup({ wallets: [{ userId: 'u1', invites: 1 }] });
    const nest = await svc.open('u1', {});
    db.lockCalls.length = 0;
    await svc.adopt('u1', { key: nest.candidates[0].key });
    expect(db.lockCalls.map((c) => c.sql)).toEqual([
      expect.stringMatching(/FROM "User".*FOR UPDATE/s),
      expect.stringMatching(/FROM "PetWallet".*FOR UPDATE/s),
    ]);
  });

  // The PetNest insert takes a KEY SHARE lock on User (FK): locking the
  // wallet first could deadlock against a lesson tx (User → wallet).
  it('open locks User then PetWallet (the lesson-completion lock order)', async () => {
    const { db, svc } = setup({ wallets: [{ userId: 'u1', invites: 1 }] });
    await svc.open('u1', {});
    expect(db.lockCalls.map((c) => c.sql)).toEqual([
      expect.stringMatching(/FROM "User".*FOR UPDATE/s),
      expect.stringMatching(/FROM "PetWallet".*FOR UPDATE/s),
    ]);
  });

  it('reroll locks User then PetWallet (the lesson-completion lock order)', async () => {
    const { db, svc } = setup({ wallets: [{ userId: 'u1', invites: 1 }] });
    await svc.open('u1', {});
    db.lockCalls.length = 0;
    await svc.reroll('u1');
    expect(db.lockCalls.map((c) => c.sql)).toEqual([
      expect.stringMatching(/FROM "User".*FOR UPDATE/s),
      expect.stringMatching(/FROM "PetWallet".*FOR UPDATE/s),
    ]);
  });

  it('completing a family grants pet-family badge once', async () => {
    const jungle = catalogRowsFromCode().filter((r) => r.family === 'jungle');
    const last = jungle.find((r) => r.availability === 'NEST')?.key ?? '';
    const { db, svc, badges } = setup({
      catalog: jungle,
      wallets: [{ userId: 'u1', invites: 1 }],
    });
    // Everything else of the family, event entries included, is owned.
    own(
      db,
      jungle.map((r) => r.key).filter((k) => k !== last),
    );
    const nest = await svc.open('u1', {});
    expect(nest.candidates.map((c) => c.key)).toEqual([last]);
    const pet = await svc.adopt('u1', { key: last });
    expect(pet.key).toBe(last);
    expect(pet.badgesUnlocked).toEqual([
      expect.objectContaining({ slug: 'pet-family-jungle' }),
    ]);
    expect(badges.unlockBySlug).toHaveBeenCalledTimes(1);
  });

  it('pet notices granted inside the adoption (a badge reward crossing a level) are sent after commit', async () => {
    const jungle = catalogRowsFromCode().filter((r) => r.family === 'jungle');
    const last = jungle.find((r) => r.availability === 'NEST')?.key ?? '';
    const { db, svc, badges, grants, notify } = setup({
      catalog: jungle,
      wallets: [{ userId: 'u1', invites: 1 }],
    });
    own(
      db,
      jungle.map((r) => r.key).filter((k) => k !== last),
    );
    // The badge's reward crosses level 5 inside the adoption's transaction.
    badges.unlockBySlug.mockImplementationOnce(
      async (tx: object, userId: string, slug: string) => {
        await grants.grant(tx as never, userId, { invites: 1 }, 'level5:5');
        expect(notify).not.toHaveBeenCalled(); // not before commit
        return {
          id: `badge-${slug}`,
          slug,
          name: slug,
          icon: 'paw',
          reward: { xp: 120, coins: 0 },
        };
      },
    );
    await svc.open('u1', {});
    const pet = await svc.adopt('u1', { key: last });
    expect(pet.badgesUnlocked).toEqual([
      expect.objectContaining({ reward: { xp: 120, coins: 0 } }),
    ]);
    expect(db.wallet().invites).toBe(1);
    expect(notify).toHaveBeenCalledTimes(1);
  });

  it('an adoption that leaves the family incomplete unlocks nothing', async () => {
    const { svc, badges } = setup({ wallets: [{ userId: 'u1', invites: 1 }] });
    const nest = await svc.open('u1', {});
    const pet = await svc.adopt('u1', { key: nest.candidates[0].key });
    expect(pet.badgesUnlocked).toEqual([]);
    expect(badges.unlockBySlug).not.toHaveBeenCalled();
  });

  it('adopt updates pity: +1 without a RARE+ candidate, reset with one', async () => {
    const { db, svc } = setup({
      wallets: [{ userId: 'u1', invites: 2, nestsSinceRarePlus: 3 }],
      config: { 'pets.odds.invite': COMMON_ONLY },
    });
    const n1 = await svc.open('u1', {});
    await svc.adopt('u1', { key: n1.candidates[0].key });
    expect(db.wallet().nestsSinceRarePlus).toBe(4);

    db.wallet().nestsSinceRarePlus = 8; // next open is forced RARE+
    const n2 = await svc.open('u1', {});
    const common = n2.candidates.find((c) => c.rarity === 'COMMON') as {
      key: string;
    };
    await svc.adopt('u1', { key: common.key });
    expect(db.wallet().nestsSinceRarePlus).toBe(0);
  });

  it('adopting an entry retired after the roll still works', async () => {
    const { db, svc } = setup({ wallets: [{ userId: 'u1', invites: 1 }] });
    const nest = await svc.open('u1', {});
    const key = nest.candidates[0].key;
    (
      db.catalog.get(key) as { availabilityOverride: string | null }
    ).availabilityOverride = 'RETIRED';
    const pet = await svc.adopt('u1', { key });
    expect(pet.key).toBe(key);
    expect(db.nests[0].status).toBe('RESOLVED');
  });

  it('starter nest: eligible after first lesson, once, COMMON/UNCOMMON only, free', async () => {
    const none = setup();
    await expectError(
      none.svc.openStarter('u1'),
      400,
      'pets.starter_ineligible',
    );

    const { db, svc } = setup({
      lessons: { u1: 1 },
      // Pity must not leak into the starter nest; odds lean RARE+ but the
      // starter uses its own odds over a COMMON/UNCOMMON pool.
      wallets: [{ userId: 'u1', nestsSinceRarePlus: 99 }],
    });
    const view = await svc.openStarter('u1');
    expect(view.kind).toBe('starter');
    expect(view.candidates).toHaveLength(3);
    for (const c of view.candidates)
      expect(['COMMON', 'UNCOMMON']).toContain(c.rarity);
    expect(view.odds).toEqual({
      COMMON: 0.75,
      UNCOMMON: 0.25,
      RARE: 0,
      LEGENDARY: 0,
    });
    expect(db.wallet()).toMatchObject({
      invites: 0,
      treats: 0,
      starterNestUsed: true,
    });

    const pet = await svc.adopt('u1', { key: view.candidates[0].key });
    expect(pet.source).toBe('STARTER_NEST');
    // The starter nest does not count toward pity.
    expect(db.wallet().nestsSinceRarePlus).toBe(99);
    await expectError(svc.openStarter('u1'), 409, 'pets.starter_used');
  });

  it('starter nest COMMON/UNCOMMON pool holds across many seeds', async () => {
    for (let i = 0; i < 25; i++) {
      const { svc } = setup({ lessons: { u1: 1 } });
      const view = await svc.openStarter('u1');
      for (const c of view.candidates)
        expect(['COMMON', 'UNCOMMON']).toContain(c.rarity);
    }
  });
});
