import { petEntry } from '@codify/domain';
import { PetEventsService, eventWindowAt } from './pet-events.service.js';
import { PetFamilyBadgesService } from './pet-family-badges.service.js';
import { PetGrantsService } from './pet-grants.service.js';
import { PetWalletService } from './pet-wallet.service.js';
import { makeFakePetsDb, type FakePetEvent } from './testing/fake-pets-db.js';

const GORRO: Partial<FakePetEvent> = {
  key: 'gorro',
  entryKeys: ['gato.event.gorro', 'monstro.fimi'],
  startsAt: new Date('2026-12-18T00:00:00Z'),
  endsAt: new Date('2026-12-27T00:00:00Z'),
};
const CARNAVAL: Partial<FakePetEvent> = {
  key: 'carnaval',
  entryKeys: ['sapo.event.carnaval', 'monstro.xubo'],
  startsAt: new Date('2027-02-05T00:00:00Z'),
  endsAt: new Date('2027-02-12T00:00:00Z'),
};

/** BadgesService stand-in: owns each slug once (its own spec covers the rest). */
function fakeBadges() {
  const owned = new Set<string>();
  return {
    owned,
    unlockBySlug: jest.fn(async (_tx: object, userId: string, slug: string) => {
      const k = `${userId}:${slug}`;
      if (owned.has(k)) return null;
      owned.add(k);
      return { id: `badge-${slug}`, slug, name: slug, icon: 'paw' };
    }),
  };
}

function setup(opts: Parameters<typeof makeFakePetsDb>[0] = {}) {
  const db = makeFakePetsDb({ events: [GORRO, CARNAVAL], ...opts });
  const wallets = new PetWalletService(
    db.prisma as never,
    db.configService as never,
  );
  const notices: { userId: string; content: Record<string, unknown> }[] = [];
  const notifications = {
    notify: jest.fn(
      async (
        userId: string,
        build: (ctx: { locale: string }) => Record<string, unknown>,
      ) => {
        notices.push({ userId, content: build({ locale: 'pt-BR' }) });
      },
    ),
  };
  const grants = new PetGrantsService(
    db.configService as never,
    wallets,
    notifications as never,
  );
  const badges = fakeBadges();
  const family = new PetFamilyBadgesService(badges as never);
  const svc = new PetEventsService(db.prisma as never, wallets, grants, family);
  /** One lesson completion: its own transaction, then the after-commit flush. */
  const complete = async (at: string, userId = 'u1') => {
    let txRef: object | null = null;
    const out = await db.prisma.$transaction(async (tx) => {
      txRef = tx;
      return svc.onLessonComplete(tx as never, userId, new Date(at));
    });
    if (txRef) await grants.flush(txRef as never);
    return out;
  };
  return { db, svc, complete, notices, badges };
}

function own(
  db: ReturnType<typeof makeFakePetsDb>,
  key: string,
  over: Partial<{ source: string; adoptedAt: Date }> = {},
) {
  db.instances.push({
    id: `pet-${key}`,
    userId: 'u1',
    entryKey: key,
    nickname: null,
    adoptedAt: new Date('2026-11-01T00:00:00Z'),
    source: 'NEST',
    xp: 0,
    accessoryItemId: null,
    ...over,
  });
}

describe('eventWindowAt', () => {
  const ev = {
    startsAt: new Date('2026-12-30T00:00:00Z'),
    endsAt: new Date('2027-01-07T00:00:00Z'),
  };
  it('is half-open and recurs yearly from the seeded window (never before it)', () => {
    expect(eventWindowAt(ev, new Date('2026-12-30T00:00:00Z'))).toEqual({
      startsAt: new Date('2026-12-30T00:00:00Z'),
      endsAt: new Date('2027-01-07T00:00:00Z'),
      year: 2026,
    });
    expect(eventWindowAt(ev, new Date('2027-01-06T23:59:59Z'))?.year).toBe(
      2026,
    );
    expect(eventWindowAt(ev, new Date('2027-01-07T00:00:00Z'))).toBeNull();
    // Next year's occurrence, across the new year: still keyed by its start.
    expect(eventWindowAt(ev, new Date('2028-01-03T00:00:00Z'))).toEqual({
      startsAt: new Date('2027-12-30T00:00:00Z'),
      endsAt: new Date('2028-01-07T00:00:00Z'),
      year: 2027,
    });
    expect(eventWindowAt(ev, new Date('2025-12-31T00:00:00Z'))).toBeNull();
  });
});

describe('PetEventsService.onLessonComplete', () => {
  it('5 lessons inside the window award the event pet once', async () => {
    const { db, complete, notices } = setup();
    for (let i = 0; i < 4; i++) await complete('2026-12-20T12:00:00Z');
    expect(db.instances).toHaveLength(0);
    expect(notices).toHaveLength(0);

    const fifth = await complete('2026-12-21T12:00:00Z');
    expect(fifth.awarded).toEqual(['gato.event.gorro']);
    expect(db.instances).toEqual([
      expect.objectContaining({
        userId: 'u1',
        entryKey: 'gato.event.gorro',
        source: 'EVENT',
      }),
    ]);
    // First pet → it becomes the active one.
    expect(db.users.get('u1')?.activePetId).toBe(db.instances[0].id);
    expect(db.eventProgress).toEqual([
      {
        userId: 'u1',
        eventKey: 'gorro',
        year: 2026,
        lessons: 5,
        awardedAt: expect.any(Date),
        awardedEntryKey: 'gato.event.gorro',
      },
    ]);
    // One PET_REWARD after commit, naming the pet and the event.
    expect(notices).toHaveLength(1);
    expect(notices[0].content).toMatchObject({
      kind: 'PET_REWARD',
      deepLink: '/pets',
      data: { entryKey: 'gato.event.gorro', eventKey: 'gorro' },
    });
    expect(String(notices[0].content.title)).toContain(
      petEntry('gato.event.gorro')?.names['pt-BR'],
    );

    // More lessons in the same window: progress only, no second award.
    for (let i = 0; i < 5; i++) await complete('2026-12-22T12:00:00Z');
    expect(db.instances).toHaveLength(1);
    expect(db.eventProgress[0].lessons).toBe(10);
    expect(notices).toHaveLength(1);

    // [startsAt, endsAt): a lesson at endsAt is outside the window.
    await complete('2026-12-27T00:00:00Z');
    expect(db.eventProgress[0].lessons).toBe(10);
  });

  it('locks User before PetWallet (the app-wide lock order)', async () => {
    const { db, complete } = setup();
    await complete('2026-12-20T12:00:00Z');
    expect(db.lockCalls.map((c) => c.sql)[0]).toMatch(
      /FROM "User".*FOR UPDATE/s,
    );
    expect(db.lockCalls.map((c) => c.sql)[1]).toMatch(
      /FROM "PetWallet".*FOR UPDATE/s,
    );
  });

  it('lesson completed (client time) inside window but replayed after it still counts', async () => {
    const { db, complete } = setup();
    for (let i = 0; i < 4; i++) await complete('2026-12-25T12:00:00Z');
    // The offline-queued 5th lesson was completed on the 26th (client
    // time, already clamped by the replay rules) and reaches the server on
    // the 27th, after the window closed. Its completedAt is what counts.
    jest.useFakeTimers({
      now: new Date('2026-12-27T09:00:00Z'),
      doNotFake: ['setImmediate', 'nextTick', 'queueMicrotask'],
    });
    try {
      const out = await complete('2026-12-26T23:30:00Z');
      expect(out.awarded).toEqual(['gato.event.gorro']);
    } finally {
      jest.useRealTimers();
    }
    expect(db.eventProgress[0]).toMatchObject({ year: 2026, lessons: 5 });
  });

  it('owning the event species entry → awards the monster entry; owning both → no award', async () => {
    const a = setup();
    own(a.db, 'gato.event.gorro', { source: 'EVENT' });
    for (let i = 0; i < 5; i++) await a.complete('2026-12-20T12:00:00Z');
    expect(a.db.instances.map((i) => i.entryKey)).toEqual([
      'gato.event.gorro',
      'monstro.fimi',
    ]);

    const b = setup();
    own(b.db, 'gato.event.gorro', { source: 'EVENT' });
    own(b.db, 'monstro.fimi', { source: 'EVENT' });
    for (let i = 0; i < 5; i++) await b.complete('2026-12-20T12:00:00Z');
    expect(b.db.instances).toHaveLength(2);
    expect(b.notices).toHaveLength(0);
    // Progress is still recorded, but nothing was awarded.
    expect(b.db.eventProgress[0]).toMatchObject({
      lessons: 5,
      awardedAt: null,
    });
  });

  it('recurs yearly: next year’s window counts separately and awards the next entry', async () => {
    const { db, complete } = setup();
    for (let i = 0; i < 5; i++) await complete('2026-12-20T12:00:00Z');
    for (let i = 0; i < 4; i++) await complete('2027-12-20T12:00:00Z');
    expect(db.instances).toHaveLength(1);
    await complete('2027-12-26T12:00:00Z');
    expect(db.instances.map((i) => i.entryKey)).toEqual([
      'gato.event.gorro',
      'monstro.fimi',
    ]);
    expect(
      db.eventProgress.map((p) => [p.year, p.lessons, !!p.awardedAt]),
    ).toEqual([
      [2026, 5, true],
      [2027, 5, true],
    ]);
  });

  it('inactive events and lessons outside every window record nothing', async () => {
    const { db, complete } = setup({
      events: [{ ...GORRO, isActive: false }],
    });
    await complete('2026-12-20T12:00:00Z');
    await complete('2026-12-10T12:00:00Z');
    expect(db.eventProgress).toEqual([]);
  });

  it('cartola: a lesson on Jan 3 counts for the occurrence that started the previous Dec 30', async () => {
    const CARTOLA: Partial<FakePetEvent> = {
      key: 'cartola',
      entryKeys: ['polvo.event.cartola', 'monstro.taback'],
      startsAt: new Date('2026-12-30T00:00:00Z'),
      endsAt: new Date('2027-01-07T00:00:00Z'),
    };
    const { db, complete } = setup({ events: [CARTOLA] });
    for (let i = 0; i < 3; i++) await complete('2026-12-31T12:00:00Z');
    for (let i = 0; i < 2; i++) await complete('2027-01-03T12:00:00Z');
    expect(db.eventProgress).toEqual([
      expect.objectContaining({
        eventKey: 'cartola',
        year: 2026,
        lessons: 5,
        awardedEntryKey: 'polvo.event.cartola',
      }),
    ]);
    // A year later, Jan 3 2028 belongs to the Dec 30 2027 occurrence.
    for (let i = 0; i < 5; i++) await complete('2028-01-03T12:00:00Z');
    expect(
      db.eventProgress.map((p) => [p.year, p.lessons, p.awardedEntryKey]),
    ).toEqual([
      [2026, 5, 'polvo.event.cartola'],
      [2027, 5, 'monstro.taback'],
    ]);
  });

  it('skips a RETIRED event entry when awarding (effective availability)', async () => {
    const { db, complete } = setup();
    const species = db.catalog.get('gato.event.gorro');
    if (species) species.availabilityOverride = 'RETIRED';
    for (let i = 0; i < 5; i++) await complete('2026-12-20T12:00:00Z');
    expect(db.instances.map((i) => i.entryKey)).toEqual(['monstro.fimi']);
    expect(db.eventProgress[0].awardedEntryKey).toBe('monstro.fimi');

    // Monster owned and the species retired: nothing left to award.
    for (let i = 0; i < 5; i++) await complete('2027-12-20T12:00:00Z');
    expect(db.instances).toHaveLength(1);
    expect(db.eventProgress[1]).toMatchObject({
      lessons: 5,
      awardedAt: null,
      awardedEntryKey: null,
    });
  });

  it('completing a family grants pet-family badge once', async () => {
    // The `events` family is the six event monsters.
    const { db, complete, badges } = setup();
    const monsters = [
      'monstro.taback',
      'monstro.xubo',
      'monstro.mene',
      'monstro.paba',
      'monstro.loka',
    ];
    for (const k of monsters) own(db, k, { source: 'EVENT' });
    own(db, 'gato.event.gorro', { source: 'EVENT' });
    let out = { awarded: [] as string[], badgesUnlocked: [] as unknown[] };
    for (let i = 0; i < 5; i++) out = await complete('2026-12-20T12:00:00Z');
    expect(out.awarded).toEqual(['monstro.fimi']);
    expect(out.badgesUnlocked).toEqual([
      expect.objectContaining({ slug: 'pet-family-events' }),
    ]);
    expect(badges.unlockBySlug).toHaveBeenCalledTimes(1);
    expect([...badges.owned]).toEqual(['u1:pet-family-events']);
  });
});

describe('PetEventsService.list (GET /pets/events)', () => {
  it('active and upcoming events within 30 days, with progress, awarded and the entry to earn', async () => {
    const { db, svc, complete } = setup({
      events: [
        GORRO,
        CARNAVAL,
        {
          key: 'bruxa',
          entryKeys: ['morcego.event.bruxa', 'monstro.loka'],
          startsAt: new Date('2025-10-25T00:00:00Z'),
          endsAt: new Date('2025-11-02T00:00:00Z'),
        },
      ],
    });
    for (let i = 0; i < 2; i++) await complete('2026-12-19T12:00:00Z');

    // Dec 1: gorro starts in 17 days; carnaval (66 days) and bruxa (rolled
    // forward to Oct 2027) are beyond the 30-day horizon.
    const dec1 = await svc.list('u1', new Date('2026-12-01T12:00:00Z'));
    expect(dec1).toEqual([
      {
        key: 'gorro',
        names: { 'en-US': expect.any(String), 'pt-BR': expect.any(String) },
        entry: {
          key: 'gato.event.gorro',
          art: petEntry('gato.event.gorro')?.art,
          names: petEntry('gato.event.gorro')?.names,
        },
        startsAt: '2026-12-18T00:00:00.000Z',
        endsAt: '2026-12-27T00:00:00.000Z',
        goalLessons: 5,
        progress: 2,
        awarded: false,
        allOwned: false,
      },
    ]);

    // After the award, the entry shown is the one earned this year.
    for (let i = 0; i < 3; i++) await complete('2026-12-20T12:00:00Z');
    const dec20 = await svc.list('u1', new Date('2026-12-20T13:00:00Z'));
    expect(dec20[0]).toMatchObject({
      key: 'gorro',
      entry: { key: 'gato.event.gorro' },
      progress: 5,
      awarded: true,
      allOwned: false,
    });

    // Once the window closed it rolls forward a year: fresh progress, and
    // the next entry to earn is the monster.
    const nextYear = await svc.list('u1', new Date('2027-11-25T00:00:00Z'));
    expect(nextYear.map((e) => [e.key, e.startsAt])).toEqual([
      ['gorro', '2027-12-18T00:00:00.000Z'],
    ]);
    expect(nextYear[0]).toMatchObject({
      entry: { key: 'monstro.fimi' },
      progress: 0,
      awarded: false,
      allOwned: false,
    });
    expect(db.instances).toHaveLength(1);
  });

  it('an awarded row without awardedEntryKey (pre-column) still lists the event', async () => {
    const { db, svc } = setup();
    own(db, 'gato.event.gorro', { source: 'EVENT' });
    db.eventProgress.push({
      userId: 'u1',
      eventKey: 'gorro',
      year: 2026,
      lessons: 5,
      awardedAt: new Date('2026-12-20T00:00:00Z'),
      awardedEntryKey: null,
    });
    const [gorro] = await svc.list('u1', new Date('2026-12-21T00:00:00Z'));
    expect(gorro).toMatchObject({
      key: 'gorro',
      awarded: true,
      allOwned: false,
      entry: { key: 'monstro.fimi' },
    });
  });

  it('shows the awarded entry from awardedEntryKey, and allOwned when nothing is left to award', async () => {
    const { db, svc, complete } = setup();
    // The species is owned with a later adoptedAt than the monster this
    // occurrence awards: the view reads awardedEntryKey, not adoption dates.
    own(db, 'gato.event.gorro', {
      source: 'EVENT',
      adoptedAt: new Date('2030-01-01T00:00:00Z'),
    });
    for (let i = 0; i < 5; i++) await complete('2026-12-20T12:00:00Z');
    const during = await svc.list('u1', new Date('2026-12-21T00:00:00Z'));
    expect(during[0]).toMatchObject({
      entry: { key: 'monstro.fimi' },
      awarded: true,
      allOwned: true,
    });

    // Next year: both owned → allOwned; entry is the last-awarded one.
    const next = await svc.list('u1', new Date('2027-12-01T00:00:00Z'));
    expect(next[0]).toMatchObject({
      entry: { key: 'monstro.fimi' },
      progress: 0,
      awarded: false,
      allOwned: true,
    });
  });
});
