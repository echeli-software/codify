import { PET_CATALOG } from '@codify/domain';
import { AdminPetsService } from './admin-pets.service.js';
import { NestsService } from './nests.service.js';
import { PetFamilyBadgesService } from './pet-family-badges.service.js';
import { PetGrantsService } from './pet-grants.service.js';
import { PetWalletService } from './pet-wallet.service.js';
import { PetsService } from './pets.service.js';
import { catalogRowsFromCode, makeFakePetsDb } from './testing/fake-pets-db.js';

const ADMIN = { userId: 'admin1', role: 'ADMIN' } as never;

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
    new PetFamilyBadgesService({ unlockBySlug: async () => null } as never),
    new PetGrantsService(db.configService as never, wallets, {
      notify: async () => undefined,
    } as never),
  );
  const pets = new PetsService(
    db.prisma as never,
    db.configService as never,
    wallets,
    nests,
  );
  const notify = jest.fn(async () => ({ status: 'ok' }));
  const grants = new PetGrantsService(db.configService as never, wallets, {
    notify,
  } as never);
  const audit = { record: jest.fn(async () => undefined) };
  const svc = new AdminPetsService(
    db.prisma as never,
    db.configService as never,
    wallets,
    grants,
    pets,
    audit as never,
    { notify } as never,
  );
  return { db, svc, nests, notify, audit };
}

async function expectError(p: Promise<unknown>, status: number, code: string) {
  await expect(p).rejects.toMatchObject({ status, response: { code } });
}

const commons = PET_CATALOG.filter(
  (e) => e.availability === 'NEST' && e.rarity === 'COMMON',
)
  .slice(0, 4)
  .map((e) => e.key);

describe('AdminPetsService catalog', () => {
  it('lists every entry with base, override and effective availability, plus read-only odds', async () => {
    const { svc } = setup();
    const res = await svc.catalog();
    expect(res.entries).toHaveLength(PET_CATALOG.length);
    expect(res.entries[0]).toMatchObject({
      key: PET_CATALOG[0].key,
      availability: PET_CATALOG[0].availability,
      availabilityOverride: null,
      effectiveAvailability: PET_CATALOG[0].availability,
      names: PET_CATALOG[0].names,
      art: PET_CATALOG[0].art,
    });
    expect(res.odds.invite).toEqual({
      COMMON: 0.65,
      UNCOMMON: 0.28,
      RARE: 0.07,
      LEGENDARY: 0,
    });
    expect(res.pityThreshold).toBe(8);
    expect(res.maxInvites).toBe(3);
  });

  it('PATCH override changes effective availability used by rolls', async () => {
    const catalog = catalogRowsFromCode().filter((r) =>
      commons.includes(r.key),
    );
    const { db, svc, nests, audit } = setup({
      catalog,
      wallets: [{ userId: 'u1', invites: 1 }],
    });
    const retired = commons[0];

    const updated = await svc.updateCatalogEntry(ADMIN, retired, {
      availabilityOverride: 'RETIRED',
    });

    expect(updated).toMatchObject({
      availability: 'NEST',
      availabilityOverride: 'RETIRED',
      effectiveAvailability: 'RETIRED',
    });
    const nest = await nests.open('u1', {});
    expect(nest.candidates.map((c) => c.key).sort()).toEqual(
      commons.slice(1).sort(),
    );
    expect(audit.record).toHaveBeenCalledWith(ADMIN, {
      action: 'pets.catalog_override',
      entity: 'PetCatalogEntry',
      entityId: retired,
      before: { availabilityOverride: null, codexOrderOverride: null },
      after: { availabilityOverride: 'RETIRED', codexOrderOverride: null },
    });

    // Null clears it; an omitted field is left alone.
    await svc.updateCatalogEntry(ADMIN, retired, { codexOrderOverride: 7 });
    const cleared = await svc.updateCatalogEntry(ADMIN, retired, {
      availabilityOverride: null,
    });
    expect(cleared).toMatchObject({
      availabilityOverride: null,
      effectiveAvailability: 'NEST',
      codexOrderOverride: 7,
    });
    expect(db.catalog.get(retired)?.availabilityOverride).toBeNull();
  });

  it('rejects EVENT for an entry with no event (no student could get it)', async () => {
    const { db, svc, audit } = setup();
    const key = PET_CATALOG.find((e) => !e.event)?.key ?? '';
    await expectError(
      svc.updateCatalogEntry(ADMIN, key, { availabilityOverride: 'EVENT' }),
      400,
      'pets.invalid_override',
    );
    expect(db.catalog.get(key)?.availabilityOverride).toBeNull();
    expect(audit.record).not.toHaveBeenCalled();
    // An event entry may be set back to EVENT.
    const ev = PET_CATALOG.find((e) => e.event)?.key ?? '';
    await svc.updateCatalogEntry(ADMIN, ev, { availabilityOverride: 'NEST' });
    await expect(
      svc.updateCatalogEntry(ADMIN, ev, { availabilityOverride: 'EVENT' }),
    ).resolves.toMatchObject({ effectiveAvailability: 'EVENT' });
  });

  it('rejects NEST for a LEGENDARY (invite pools exclude it anyway)', async () => {
    const { db, svc } = setup();
    const key = PET_CATALOG.find((e) => e.rarity === 'LEGENDARY')?.key ?? '';
    await expectError(
      svc.updateCatalogEntry(ADMIN, key, { availabilityOverride: 'NEST' }),
      400,
      'pets.invalid_override',
    );
    expect(db.catalog.get(key)?.availabilityOverride).toBeNull();
    await expect(
      svc.updateCatalogEntry(ADMIN, key, { availabilityOverride: 'RETIRED' }),
    ).resolves.toMatchObject({ effectiveAvailability: 'RETIRED' });
  });

  it('an unknown key is a 404', async () => {
    const { svc } = setup();
    await expectError(
      svc.updateCatalogEntry(ADMIN, 'nope.base', {
        availabilityOverride: null,
      }),
      404,
      'pets.entry_not_found',
    );
  });
});

describe('AdminPetsService events', () => {
  const bruxa = {
    key: 'bruxa',
    entryKeys: PET_CATALOG.filter((e) => e.event === 'bruxa').map((e) => e.key),
    startsAt: new Date('2026-10-24T00:00:00Z'),
    endsAt: new Date('2026-11-01T00:00:00Z'),
    goalLessons: 5,
    isActive: true,
  };

  it('lists events with their entries and current/next occurrence', async () => {
    const { svc } = setup({ events: [bruxa] });
    const [ev] = await svc.events(new Date('2026-12-01T00:00:00Z'));
    expect(ev).toMatchObject({
      key: 'bruxa',
      startsAt: '2026-10-24T00:00:00.000Z',
      endsAt: '2026-11-01T00:00:00.000Z',
      next: {
        startsAt: '2027-10-24T00:00:00.000Z',
        endsAt: '2027-11-01T00:00:00.000Z',
      },
      goalLessons: 5,
      isActive: true,
    });
    expect(ev.names['pt-BR']).toBeTruthy();
    expect(ev.entries.map((e) => e.key)).toEqual(bruxa.entryKeys);
  });

  it('events edit validates startsAt < endsAt', async () => {
    const { db, svc, audit } = setup({ events: [bruxa] });
    await expectError(
      svc.updateEvent(ADMIN, 'bruxa', {
        startsAt: '2026-11-01T00:00:00Z',
        endsAt: '2026-11-01T00:00:00Z',
      }),
      400,
      'pets.event_window_invalid',
    );
    // Checked against the stored value when only one end is sent.
    await expectError(
      svc.updateEvent(ADMIN, 'bruxa', { startsAt: '2026-11-02T00:00:00Z' }),
      400,
      'pets.event_window_invalid',
    );
    // A window of a year or more would overlap the next occurrence.
    await expectError(
      svc.updateEvent(ADMIN, 'bruxa', { endsAt: '2027-10-24T00:00:00Z' }),
      400,
      'pets.event_window_invalid',
    );
    expect(db.petEvents[0].startsAt).toEqual(bruxa.startsAt);
    expect(audit.record).not.toHaveBeenCalled();

    const ok = await svc.updateEvent(ADMIN, 'bruxa', {
      startsAt: '2026-10-20T00:00:00Z',
      goalLessons: 3,
      isActive: false,
    });
    expect(ok).toMatchObject({
      startsAt: '2026-10-20T00:00:00.000Z',
      endsAt: '2026-11-01T00:00:00.000Z',
      goalLessons: 3,
      isActive: false,
    });
    expect(audit.record).toHaveBeenCalledWith(ADMIN, {
      action: 'pets.event_update',
      entity: 'PetEvent',
      entityId: 'bruxa',
      before: {
        startsAt: '2026-10-24T00:00:00.000Z',
        endsAt: '2026-11-01T00:00:00.000Z',
        goalLessons: 5,
        isActive: true,
      },
      after: {
        startsAt: '2026-10-20T00:00:00.000Z',
        endsAt: '2026-11-01T00:00:00.000Z',
        goalLessons: 3,
        isActive: false,
      },
    });
  });

  it('an unknown event is a 404', async () => {
    const { svc } = setup();
    await expectError(
      svc.updateEvent(ADMIN, 'nope', { goalLessons: 2 }),
      404,
      'pets.event_not_found',
    );
  });
});

describe('AdminPetsService user pets', () => {
  it("returns the student's pets overview (owned, wallet, open nest)", async () => {
    const { svc, nests } = setup({ wallets: [{ userId: 'u1', invites: 2 }] });
    await nests.open('u1', {});
    const res = await svc.userPets('u1');
    expect(res.wallet).toMatchObject({ invites: 1, treats: 0, maxInvites: 3 });
    expect(res.openNest?.candidates).toHaveLength(3);
    expect(res.owned).toEqual([]);
  });

  it('an unknown user is a 404', async () => {
    const { svc } = setup();
    await expect(svc.userPets('ghost')).rejects.toMatchObject({ status: 404 });
  });

  it('admin wallet grant is audited and capped', async () => {
    const { db, svc, notify, audit } = setup({
      wallets: [{ userId: 'u1', invites: 2, treats: 0 }],
    });

    const res = await svc.grantWallet(ADMIN, 'u1', { invites: 3, treats: 1 });

    expect(res).toEqual({
      requested: { invites: 3, treats: 1 },
      granted: { invites: 1, treats: 1 },
      replayed: false,
      wallet: { invites: 3, treats: 1, maxInvites: 3, maxTreats: 3 },
    });
    expect(db.wallet()).toMatchObject({ invites: 3, treats: 1 });
    expect(audit.record).toHaveBeenCalledTimes(1);
    expect(audit.record).toHaveBeenCalledWith(ADMIN, {
      action: 'user.pet_wallet_granted',
      entity: 'User',
      entityId: 'u1',
      diff: expect.objectContaining({
        grantId: expect.any(String),
        requested: { invites: 3, treats: 1 },
        granted: { invites: 1, treats: 1 },
      }),
      before: { invites: 2, treats: 0 },
      after: { invites: 3, treats: 1 },
    });
    // The student hears about it (after commit), like any pet grant — as a
    // gift from the team, not as a study reward.
    expect(notify).toHaveBeenCalledTimes(1);
    const build = (notify.mock.calls[0] as unknown[])[1] as (ctx: {
      locale: string;
    }) => { title: string; body: string };
    expect(build({ locale: 'pt-BR' })).toMatchObject({
      title: 'Você ganhou um convite de adoção 🪺 e um petisco ✨',
      body: 'Um presente da equipe Codify. Abra um ninho quando quiser.',
    });
    expect(build({ locale: 'en-US' }).body).toBe(
      'A gift from the Codify team. Open a nest whenever you like.',
    );

    // Each admin action is its own reason key: a second grant is not a replay.
    await svc.grantWallet(ADMIN, 'u1', { treats: 1 });
    expect(db.wallet().treats).toBe(2);
    expect(
      [...db.idempotency.keys()].filter((k) =>
        k.startsWith('pet_grant:u1:admin:'),
      ),
    ).toHaveLength(2);
  });

  it('a retried request with the same Idempotency-Key grants once', async () => {
    const { db, svc, notify, audit } = setup();
    const first = await svc.grantWallet(ADMIN, 'u1', { invites: 1 }, 'key-1');
    const retry = await svc.grantWallet(ADMIN, 'u1', { invites: 1 }, 'key-1');
    expect(first.granted).toEqual({ invites: 1, treats: 0 });
    expect(first.replayed).toBe(false);
    expect(retry).toMatchObject({
      replayed: true,
      granted: { invites: 0, treats: 0 },
      wallet: { invites: 1 },
    });
    expect(db.wallet().invites).toBe(1);
    expect(audit.record).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledTimes(1);
    expect(db.idempotency.has('pet_grant:u1:admin:admin1:key-1')).toBe(true);
    // A new key is a new grant.
    await svc.grantWallet(ADMIN, 'u1', { invites: 1 }, 'key-2');
    expect(db.wallet().invites).toBe(2);
  });

  it('concurrent retries with one Idempotency-Key grant and audit once', async () => {
    const { db, svc, audit } = setup();
    await Promise.all([
      svc.grantWallet(ADMIN, 'u1', { treats: 1 }, 'k'),
      svc.grantWallet(ADMIN, 'u1', { treats: 1 }, 'k'),
    ]);
    expect(db.wallet().treats).toBe(1);
    expect(audit.record).toHaveBeenCalledTimes(1);
  });

  it('a full wallet grants nothing (still audited, no notification)', async () => {
    const { svc, notify, audit } = setup({
      wallets: [{ userId: 'u1', invites: 3, treats: 3 }],
    });
    const res = await svc.grantWallet(ADMIN, 'u1', { invites: 1 });
    expect(res.granted).toEqual({ invites: 0, treats: 0 });
    expect(audit.record).toHaveBeenCalledTimes(1);
    expect(notify).not.toHaveBeenCalled();
  });

  it('an empty grant is a 400; an unknown user a 404', async () => {
    const { svc } = setup();
    await expectError(
      svc.grantWallet(ADMIN, 'u1', { invites: 0 }),
      400,
      'pets.grant_empty',
    );
    await expect(
      svc.grantWallet(ADMIN, 'ghost', { invites: 1 }),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('the grant locks User then PetWallet (the app-wide lock order)', async () => {
    const { db, svc } = setup();
    await svc.grantWallet(ADMIN, 'u1', { invites: 1 });
    expect(db.lockCalls.map((c) => c.sql)[0]).toMatch(
      /FROM "User".*FOR UPDATE/s,
    );
    expect(db.lockCalls.map((c) => c.sql)[1]).toMatch(
      /FROM "PetWallet".*FOR UPDATE/s,
    );
  });
});
