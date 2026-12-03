import { PET_CATALOG, PET_CATALOG_VERSION, petEntry } from '@codify/domain';
import { NestsService } from './nests.service.js';
import { PetFamilyBadgesService } from './pet-family-badges.service.js';
import { PetGrantsService } from './pet-grants.service.js';
import { PetWalletService } from './pet-wallet.service.js';
import { petStage } from './pet-views.js';
import { PetsService } from './pets.service.js';
import { makeFakePetsDb } from './testing/fake-pets-db.js';

function setup(opts: Parameters<typeof makeFakePetsDb>[0] = {}) {
  const db = makeFakePetsDb(opts);
  const wallets = new PetWalletService(
    db.prisma as never,
    db.configService as never,
  );
  const nests = new NestsService(
    db.prisma as never,
    db.configService as never,
    wallets,
    new PetFamilyBadgesService({
      unlockBySlug: async () => null,
    } as never),
    new PetGrantsService(db.configService as never, wallets, {
      notify: async () => undefined,
    } as never),
  );
  const svc = new PetsService(
    db.prisma as never,
    db.configService as never,
    wallets,
    nests,
  );
  return { db, svc, nests };
}

async function expectError(p: Promise<unknown>, status: number, code: string) {
  await expect(p).rejects.toMatchObject({ status, response: { code } });
}

function adoptDirect(
  db: ReturnType<typeof makeFakePetsDb>,
  key: string,
  over: Partial<{ xp: number; nickname: string | null }> = {},
) {
  const row = {
    id: `pet-${key}`,
    userId: 'u1',
    entryKey: key,
    nickname: null,
    adoptedAt: new Date('2026-11-01T00:00:00Z'),
    source: 'NEST',
    xp: 0,
    accessoryItemId: null,
    ...over,
  };
  db.instances.push(row);
  return row;
}

describe('petStage', () => {
  it('baby < teen ≤ teen < adult ≤ adult', () => {
    const s = { teen: 500, adult: 2000 };
    expect(petStage(0, s)).toBe('baby');
    expect(petStage(499, s)).toBe('baby');
    expect(petStage(500, s)).toBe('teen');
    expect(petStage(1999, s)).toBe('teen');
    expect(petStage(2000, s)).toBe('adult');
  });
});

describe('PetsService', () => {
  it('name normalises whitespace and blank clears; max 20, never trimmed', async () => {
    const { db, svc } = setup();
    adoptDirect(db, 'capivara.base');
    const twenty = await svc.rename(
      'u1',
      'capivara.base',
      `  ${'a'.repeat(20)}  `,
    );
    expect(twenty.nickname).toBe('a'.repeat(20));
    expect(db.instances[0].nickname).toBe('a'.repeat(20));

    await expectError(
      svc.rename('u1', 'capivara.base', 'a'.repeat(21)),
      400,
      'pets.name_not_allowed',
    );
    expect(db.instances[0].nickname).toBe('a'.repeat(20));

    const spaced = await svc.rename('u1', 'capivara.base', '  Dona   Capi ');
    expect(spaced.nickname).toBe('Dona Capi');

    const cleared = await svc.rename('u1', 'capivara.base', '   ');
    expect(cleared.nickname).toBeNull();
    expect((await svc.rename('u1', 'capivara.base', null)).nickname).toBeNull();

    await expectError(
      svc.rename('u1', 'gato.base', 'x'),
      404,
      'pets.not_owned',
    );
  });

  it('PUT /pets/:key/name with a blocked name → 400 pets.name_not_allowed, nothing stored', async () => {
    const { db, svc } = setup();
    adoptDirect(db, 'capivara.base', { nickname: 'Capi' });
    for (const bad of [
      'sh\u200Dit',
      'p0rr4',
      'p\u043Erra',
      'Bolt 🐶',
      'Bolt 12345',
    ]) {
      await expectError(
        svc.rename('u1', 'capivara.base', bad),
        400,
        'pets.name_not_allowed',
      );
    }
    expect(db.instances[0].nickname).toBe('Capi');
    // Real names in any script pass.
    for (const ok of ['José', 'さくら', "O'Brien", 'Cassandra']) {
      expect((await svc.rename('u1', 'capivara.base', ok)).nickname).toBe(ok);
    }
  });

  it('setActive switches the active pet; 404 when not owned', async () => {
    const { db, svc } = setup();
    const a = adoptDirect(db, 'capivara.base');
    const res = await svc.setActive('u1', 'capivara.base');
    expect(res.active.key).toBe('capivara.base');
    expect(db.users.get('u1')?.activePetId).toBe(a.id);
    await expectError(svc.setActive('u1', 'gato.base'), 404, 'pets.not_owned');
  });

  it('overview: active, owned, wallet, codex, starter, open nest, stage', async () => {
    const { db, svc, nests } = setup({
      wallets: [{ userId: 'u1', invites: 2, treats: 1 }],
      lessons: { u1: 3 },
    });
    const a = adoptDirect(db, 'capivara.base', { xp: 600 });
    adoptDirect(db, 'gato.base', { xp: 2500 });
    (db.users.get('u1') as { activePetId: string | null }).activePetId = a.id;

    const o = await svc.overview('u1', new Date('2026-12-01T12:00:00Z'));
    expect(o.active).toMatchObject({ key: 'capivara.base', stage: 'teen' });
    expect(o.owned.map((p) => p.key).sort()).toEqual([
      'capivara.base',
      'gato.base',
    ]);
    expect(o.owned.find((p) => p.key === 'gato.base')?.stage).toBe('adult');
    expect(o.wallet).toEqual({
      invites: 2,
      treats: 1,
      maxInvites: 3,
      maxTreats: 3,
    });
    expect(o.codex.total).toBe(PET_CATALOG.length);
    expect(o.codex.owned).toBe(2);
    const fam = o.codex.families.find(
      (f) => f.family === petEntry('capivara.base')?.family,
    );
    expect(fam?.owned).toBeGreaterThanOrEqual(1);
    expect(o.codex.families.reduce((s, f) => s + f.total, 0)).toBe(
      PET_CATALOG.length,
    );
    expect(o.starter).toEqual({ eligible: true, used: false });
    expect(o.openNest).toBeNull();

    await nests.open('u1', {});
    const o2 = await svc.overview('u1');
    expect(o2.openNest?.candidates).toHaveLength(3);
  });

  it('choosing a pet not owned or already adult is rejected', async () => {
    const { db, svc } = setup();
    adoptDirect(db, 'capivara.base', { xp: 10 });
    adoptDirect(db, 'gato.base', { xp: 2500 });
    await expectError(
      svc.setMentored('u1', 'cachorro.base'),
      404,
      'pets.not_owned',
    );
    await expectError(
      svc.setMentored('u1', 'gato.base'),
      400,
      'pets.mentor_adult',
    );
    expect(
      (db.users.get('u1') as { mentoredPetId?: string | null }).mentoredPetId ??
        null,
    ).toBeNull();
  });

  it('choosing a non-adult pet stores it, null clears; the active non-adult pet is accepted', async () => {
    const { db, svc } = setup();
    const a = adoptDirect(db, 'capivara.base', { xp: 10 });
    const b = adoptDirect(db, 'gato.base', { xp: 20 });
    (db.users.get('u1') as { activePetId: string | null }).activePetId = a.id;
    const stored = () =>
      (db.users.get('u1') as { mentoredPetId?: string | null }).mentoredPetId;

    const o = await svc.setMentored('u1', 'gato.base');
    expect(stored()).toBe(b.id);
    expect(o.mentoredKey).toBe('gato.base');
    expect(o.growingKey).toBe('capivara.base'); // active is still below adult

    const same = await svc.setMentored('u1', 'capivara.base');
    expect(stored()).toBe(a.id);
    expect(same.mentoredKey).toBe('capivara.base');

    const cleared = await svc.setMentored('u1', null);
    expect(stored()).toBeNull();
    expect(cleared.mentoredKey).toBeNull();
  });

  it('overview growingKey: adult active → chosen pet, else most XP; all adult → null', async () => {
    const { db, svc } = setup();
    const a = adoptDirect(db, 'capivara.base', { xp: 2500 });
    const b = adoptDirect(db, 'gato.base', { xp: 50 });
    adoptDirect(db, 'cachorro.base', { xp: 900 });
    const u = db.users.get('u1') as {
      activePetId: string | null;
      mentoredPetId?: string | null;
    };
    u.activePetId = a.id;
    expect((await svc.overview('u1')).growingKey).toBe('cachorro.base');
    u.mentoredPetId = b.id;
    const o = await svc.overview('u1');
    expect(o.growingKey).toBe('gato.base');
    expect(o.mentoredKey).toBe('gato.base');
    db.instances.forEach((i) => (i.xp = 2500));
    expect((await svc.overview('u1')).growingKey).toBeNull();
  });

  it('overview mentoredKey is null once the mentored pet is adult', async () => {
    const { db, svc } = setup();
    const b = adoptDirect(db, 'gato.base', { xp: 50 });
    (db.users.get('u1') as { mentoredPetId?: string | null }).mentoredPetId =
      b.id;
    expect((await svc.overview('u1')).mentoredKey).toBe('gato.base');
    db.instances.forEach((i) => (i.xp = 1999));
    expect((await svc.overview('u1')).mentoredKey).toBe('gato.base');
    db.instances.forEach((i) => (i.xp = 2000));
    expect((await svc.overview('u1')).mentoredKey).toBeNull();
  });

  it('overview without a wallet or lessons: zeros, starter not eligible', async () => {
    const { db, svc } = setup();
    const o = await svc.overview('u1');
    expect(o.active).toBeNull();
    expect(o.owned).toEqual([]);
    expect(o.wallet).toEqual({
      invites: 0,
      treats: 0,
      maxInvites: 3,
      maxTreats: 3,
    });
    expect(o.starter).toEqual({ eligible: false, used: false });
    // The read path does not create a wallet row.
    expect(db.wallets.size).toBe(0);
  });

  it('stage thresholds 500/2000', async () => {
    const { db, svc } = setup();
    for (const [key, xp] of [
      ['capivara.base', 499],
      ['gato.base', 500],
      ['coruja.base', 1999],
      ['sapo.base', 2000],
    ] as const)
      adoptDirect(db, key, { xp });
    const stages = Object.fromEntries(
      (await svc.overview('u1')).owned.map((p) => [p.xp, p.stage]),
    );
    expect(stages).toEqual({
      499: 'baby',
      500: 'teen',
      1999: 'teen',
      2000: 'adult',
    });
    // The thresholds are the admin knob `pets.stageXp`.
    const tuned = setup({
      config: { 'pets.stageXp': { teen: 10, adult: 20 } },
    });
    adoptDirect(tuned.db, 'capivara.base', { xp: 20 });
    expect((await tuned.svc.overview('u1')).owned[0].stage).toBe('adult');
  });

  it('mood happy when studied today in user tz, sleepy otherwise', async () => {
    const now = new Date('2026-12-01T02:00:00Z'); // 2026-11-30 23:00 in São Paulo
    const happy = setup({
      users: [{ id: 'u1', timezone: 'America/Sao_Paulo', activePetId: null }],
      streaks: { u1: new Date('2026-11-30T00:00:00Z') },
    });
    expect((await happy.svc.overview('u1', now)).mood).toBe('happy');

    const sleepy = setup({
      users: [{ id: 'u1', timezone: 'UTC', activePetId: null }],
      streaks: { u1: new Date('2026-11-30T00:00:00Z') },
    });
    expect((await sleepy.svc.overview('u1', now)).mood).toBe('sleepy');

    const never = setup();
    expect((await never.svc.overview('u1', now)).mood).toBe('sleepy');
  });

  it('catalog: every non-retired entry with art + names + owned flag, effective overrides', async () => {
    const { db, svc } = setup();
    adoptDirect(db, 'capivara.base');
    const retiredOwned = 'gato.base';
    adoptDirect(db, retiredOwned);
    const row = (key: string) => {
      const r = db.catalog.get(key);
      if (!r) throw new Error(`no catalog row ${key}`);
      return r;
    };
    row('morcego.event.bruxa').codexOrderOverride = 0;
    row(retiredOwned).availabilityOverride = 'RETIRED';
    const retiredUnowned = PET_CATALOG.filter(
      (e) => e.key !== retiredOwned && e.key !== 'capivara.base',
    )[0].key;
    row(retiredUnowned).availabilityOverride = 'RETIRED';
    row('capivara.base').releasedAt = new Date('2026-11-28T12:00:00Z');

    const c = await svc.catalog('u1');
    expect(c.version).toBe(PET_CATALOG_VERSION);
    expect(c.entries).toHaveLength(PET_CATALOG.length - 1);
    expect(c.entries.some((e) => e.key === retiredUnowned)).toBe(false);
    expect(c.entries[0]).toMatchObject({
      key: 'morcego.event.bruxa',
      codexOrder: 0,
      event: 'bruxa',
      availability: 'EVENT',
      owned: false,
    });
    const owned = c.entries.find((e) => e.key === retiredOwned);
    expect(owned).toMatchObject({ availability: 'RETIRED', owned: true });
    const capi = c.entries.find((e) => e.key === 'capivara.base');
    expect(capi).toMatchObject({
      owned: true,
      art: petEntry('capivara.base')?.art,
      names: petEntry('capivara.base')?.names,
      // The codex "Novo" badge reads the release date.
      releasedAt: '2026-11-28T12:00:00.000Z',
    });
  });

  it('overview carries the stage thresholds for the XP bar', async () => {
    const { svc } = setup({
      config: { 'pets.stageXp': { teen: 10, adult: 20 } },
    });
    expect((await svc.overview('u1')).stageXp).toEqual({ teen: 10, adult: 20 });
  });

  it('overview carries the invite and treat odds and the pity threshold', async () => {
    const { svc } = setup();
    const o = await svc.overview('u1');
    expect(o.odds).toEqual({
      invite: { COMMON: 0.65, UNCOMMON: 0.28, RARE: 0.07, LEGENDARY: 0 },
      treat: { COMMON: 0.35, UNCOMMON: 0.4, RARE: 0.2, LEGENDARY: 0.05 },
    });
    expect(o.pityThreshold).toBe(8);
  });
});

function must<T>(v: T | undefined): T {
  if (v === undefined) throw new Error('fixture missing');
  return v;
}

describe('PetsService pet accessories', () => {
  const plain = must(
    PET_CATALOG.find(
      (e) => e.art.accessory === 'none' && e.availability === 'NEST',
    ),
  );
  const plain2 = must(
    PET_CATALOG.find(
      (e) =>
        e.art.accessory === 'none' &&
        e.availability === 'NEST' &&
        e.key !== plain.key,
    ),
  );
  const withBuiltIn = must(PET_CATALOG.find((e) => e.art.accessory !== 'none'));
  const items = [
    {
      id: 'bow',
      slot: 'PET_ACCESSORY',
      spriteAssetId: 'petacc:laco',
      deletedAt: null,
    },
    {
      id: 'crown',
      slot: 'PET_ACCESSORY',
      spriteAssetId: 'petacc:coroa',
      deletedAt: null,
    },
    {
      id: 'hat',
      slot: 'HAT',
      spriteAssetId: 'part:hat.wizard',
      deletedAt: null,
    },
  ];
  const owning = (...ids: string[]) =>
    setup({
      items,
      userItems: ids.map((itemId) => ({ userId: 'u1', itemId })),
    });

  it('equip accessory on pet without built-in accessory; 400 on pet with one', async () => {
    const { db, svc } = owning('bow');
    adoptDirect(db, plain.key);
    adoptDirect(db, withBuiltIn.key);

    const worn = await svc.setAccessory('u1', plain.key, 'bow');
    expect(worn.accessoryItemId).toBe('bow');
    expect(worn.art).toEqual({ ...plain.art, accessory: 'laco' });
    expect(db.instances[0].accessoryItemId).toBe('bow');
    // the overview shows the same look
    const o = await svc.overview('u1');
    expect(o.owned.find((p) => p.key === plain.key)?.art.accessory).toBe(
      'laco',
    );

    await expectError(
      svc.setAccessory('u1', withBuiltIn.key, 'bow'),
      400,
      'pets.accessory_slot_taken',
    );
    expect(db.instances[1].accessoryItemId).toBeNull();

    const removed = await svc.setAccessory('u1', plain.key, null);
    expect(removed.accessoryItemId).toBeNull();
    expect(removed.art).toEqual(plain.art);
  });

  it('only an owned PET_ACCESSORY item can be worn', async () => {
    const { db, svc } = setup({
      items,
      userItems: [{ userId: 'u1', itemId: 'hat' }],
    });
    adoptDirect(db, plain.key);
    await expectError(
      svc.setAccessory('u1', plain.key, 'crown'),
      403,
      'pets.accessory_not_owned',
    );
    await expectError(
      svc.setAccessory('u1', plain.key, 'hat'),
      400,
      'pets.not_an_accessory',
    );
    await expectError(
      svc.setAccessory('u1', 'gato.base', 'crown'),
      404,
      'pets.not_owned',
    );
  });

  it('a deleted accessory item is not drawn', async () => {
    const { db, svc } = owning('bow');
    adoptDirect(db, plain.key);
    await svc.setAccessory('u1', plain.key, 'bow');
    must(db.items.get('bow')).deletedAt = new Date();
    const o = await svc.overview('u1');
    expect(o.owned[0].art).toEqual(plain.art);
  });

  it('switching active pet switches the look', async () => {
    const { db, svc } = owning('bow', 'crown');
    adoptDirect(db, plain.key);
    adoptDirect(db, plain2.key);
    await svc.setAccessory('u1', plain.key, 'bow');
    await svc.setAccessory('u1', plain2.key, 'crown');

    const a = await svc.setActive('u1', plain.key);
    expect(a.active.art.accessory).toBe('laco');
    const b = await svc.setActive('u1', plain2.key);
    expect(b.active.art.accessory).toBe('coroa');
    expect((await svc.overview('u1')).active?.art.accessory).toBe('coroa');
  });
});
