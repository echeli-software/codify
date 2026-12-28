import {
  AccountPurgeService,
  MAX_GUARDIAN_CONSENT_RETENTION_DAYS,
  PURGED_DISPLAY_NAME,
  guardianConsentRetentionDays,
  purgedEmail,
} from './account-purge.service.js';

const DAY = 86_400_000;
const now = new Date('2026-11-07T03:17:00Z');

type Row = Record<string, unknown>;

/** In-memory tables with just the Prisma calls the purge makes. */
function fakeDb() {
  const t: Record<string, Row[]> = {
    user: [],
    deviceToken: [],
    webPushSubscription: [],
    notification: [],
    notificationPreference: [],
    friendNudge: [],
    friendRequest: [],
    friendship: [],
    analyticsEvent: [],
    certificate: [],
    guardianConsent: [],
    submission: [],
    aiSubmission: [],
    xpEvent: [],
    coinTransaction: [],
    payment: [],
    auditLog: [],
    petInstance: [],
    userReport: [],
    idempotencyRecord: [],
  };
  const match = (row: Row, where: Row): boolean =>
    Object.entries(where).every(([k, c]) => {
      if (k === 'OR') return (c as Row[]).some((w) => match(row, w));
      // Relation filter: `{ user: { … } }` on a row with `userId`.
      if (k === 'user') {
        const owner = t['user'].find((u) => u['id'] === row['userId']);
        return !!owner && match(owner, c as Row);
      }
      const v = row[k];
      if (c && typeof c === 'object' && !(c instanceof Date)) {
        const cond = c as {
          lt?: Date;
          lte?: Date;
          not?: unknown;
          notIn?: unknown[];
        };
        if (cond.lt) return v instanceof Date && v < cond.lt;
        if (cond.lte) return v instanceof Date && v <= cond.lte;
        if ('not' in cond) return v !== cond.not;
        if (cond.notIn) return !cond.notIn.includes(v);
      }
      if (c === null) return v == null;
      return v === c;
    });
  const table = (name: string) => ({
    findMany: async ({ where, take }: { where: Row; take?: number }) =>
      t[name].filter((r) => match(r, where)).slice(0, take ?? Infinity),
    updateMany: async ({ where, data }: { where: Row; data: Row }) => {
      const rows = t[name].filter((r) => match(r, where));
      for (const r of rows) Object.assign(r, data);
      return { count: rows.length };
    },
    deleteMany: async ({ where }: { where: Row }) => {
      const keep = t[name].filter((r) => !match(r, where));
      const count = t[name].length - keep.length;
      t[name] = keep;
      return { count };
    },
    create: async ({ data }: { data: Row }) => {
      t[name].push(data);
      return data;
    },
  });
  const prisma: Record<string, unknown> = {
    $transaction: async (fn: (tx: unknown) => unknown) => {
      const snapshot = structuredClone(t);
      try {
        return await fn(prisma);
      } catch (err) {
        Object.assign(t, snapshot);
        throw err;
      }
    },
  };
  for (const name of Object.keys(t)) prisma[name] = table(name);
  return { t, prisma };
}

function seed() {
  const db = fakeDb();
  const old = new Date(now.getTime() - 31 * DAY);
  const recent = new Date(now.getTime() - 5 * DAY);
  db.t['user'].push(
    {
      id: 'gone',
      email: 'ana@example.com',
      clerkId: 'user_ana',
      displayName: 'Ana',
      identityColor: 'c03',
      mentoredPetId: 'pet-ana',
      referralCode: 'ANA1',
      quietHoursStart: 1320,
      birthDate: new Date('2012-03-04T00:00:00Z'),
      deletedAt: old,
      deletionRequestedAt: old,
      purgedAt: null,
    },
    { id: 'grace', email: 'bo@example.com', deletedAt: recent, purgedAt: null },
    { id: 'live', email: 'cy@example.com', deletedAt: null, purgedAt: null },
  );
  for (const id of ['gone', 'grace', 'live']) {
    db.t['deviceToken'].push({ userId: id });
    db.t['webPushSubscription'].push({ userId: id });
    db.t['notification'].push({ userId: id });
    db.t['notificationPreference'].push({ userId: id });
    db.t['analyticsEvent'].push({ userId: id });
    db.t['certificate'].push({ userId: id, recipientName: id });
    db.t['guardianConsent'].push({
      userId: id,
      guardianEmail: `p-${id}@x.io`,
      ip: '10.0.0.7',
      userAgent: 'UA',
    });
    db.t['submission'].push({ userId: id, code: 'print(1)', output: 'x' });
    db.t['aiSubmission'].push({
      userId: id,
      response: 'answer',
      breakdownJson: [{}],
    });
    db.t['xpEvent'].push({ userId: id, amount: 10 });
    db.t['coinTransaction'].push({ userId: id, delta: 5 });
    db.t['payment'].push({ userId: id, amountCents: 1990 });
    db.t['idempotencyRecord'].push(
      { userId: id, scope: 'review', responseHash: '{"answers":{}}' },
      { userId: id, scope: 'retake' },
    );
  }
  db.t['friendship'].push(
    { userAId: 'gone', userBId: 'live' },
    { userAId: 'grace', userBId: 'live' },
  );
  db.t['friendRequest'].push({ senderId: 'live', receiverId: 'gone' });
  db.t['friendNudge'].push({ senderId: 'gone', receiverId: 'live' });
  db.t['auditLog'].push(
    {
      actorId: 'gone',
      action: 'user.deleted',
      ip: '10.0.0.1',
      userAgent: 'UA',
    },
    {
      actorId: 'admin',
      action: 'user.suspended',
      ip: '10.0.0.9',
      userAgent: 'UA',
    },
    {
      actorId: 'live',
      action: 'user.update_self',
      ip: '10.0.0.3',
      userAgent: 'UA',
    },
  );
  return db;
}

describe('AccountPurgeService', () => {
  it('deletes the stored review answers of the purged learner only', async () => {
    const db = seed();
    await new AccountPurgeService(db.prisma as never).purgeDue(now);
    const reviews = db.t['idempotencyRecord'].filter(
      (r) => r['scope'] === 'review',
    );
    expect(reviews.map((r) => r['userId'])).toEqual(['grace', 'live']);
    expect(db.t['idempotencyRecord']).toHaveLength(5);
  });

  it('anonymises accounts deleted > 30 days ago and keeps accounting rows', async () => {
    const db = seed();
    const svc = new AccountPurgeService(db.prisma as never);
    expect(await svc.purgeDue(now)).toEqual({
      purged: 1,
      failed: 0,
      guardianConsentsDeleted: 0,
    });

    const gone = db.t['user'].find((u) => u['id'] === 'gone')!;
    expect(gone).toMatchObject({
      email: purgedEmail('gone'),
      clerkId: 'purged:gone',
      displayName: PURGED_DISPLAY_NAME,
      referralCode: null,
      quietHoursStart: null,
      birthDate: null,
      purgedAt: now,
    });
    const of = (table: string, id: string) =>
      db.t[table].filter((r) => r['userId'] === id);
    for (const table of [
      'deviceToken',
      'webPushSubscription',
      'notification',
      'notificationPreference',
      'analyticsEvent',
      'certificate',
      'guardianConsent',
    ]) {
      expect(of(table, 'gone')).toHaveLength(0);
      expect(of(table, 'grace')).toHaveLength(1);
      expect(of(table, 'live')).toHaveLength(1);
    }
    expect(db.t['friendship']).toEqual([{ userAId: 'grace', userBId: 'live' }]);
    expect(db.t['friendRequest']).toHaveLength(0);
    expect(db.t['friendNudge']).toHaveLength(0);
    expect(of('submission', 'gone')[0]).toMatchObject({
      code: '',
      output: null,
    });
    expect(of('submission', 'live')[0]).toMatchObject({ code: 'print(1)' });
    expect(of('aiSubmission', 'gone')[0]).toMatchObject({
      response: '',
      breakdownJson: [],
    });
    // Ledger + payments are retained (anonymised via the user row).
    expect(of('xpEvent', 'gone')).toHaveLength(1);
    expect(of('coinTransaction', 'gone')).toHaveLength(1);
    expect(of('payment', 'gone')).toHaveLength(1);
    expect(db.t['auditLog']).toEqual([
      // The user's own rows lose IP + user agent; staff rows are kept.
      expect.objectContaining({ actorId: 'gone', ip: null, userAgent: null }),
      expect.objectContaining({ actorId: 'admin', ip: '10.0.0.9' }),
      expect.objectContaining({ actorId: 'live', ip: '10.0.0.3' }),
      expect.objectContaining({ action: 'user.purged', entityId: 'gone' }),
    ]);
    // Grace-period and live accounts untouched.
    expect(db.t['user'].find((u) => u['id'] === 'grace')).toMatchObject({
      email: 'bo@example.com',
      purgedAt: null,
    });
  });

  it('is idempotent', async () => {
    const db = seed();
    const svc = new AccountPurgeService(db.prisma as never);
    await svc.purgeDue(now);
    const snapshot = JSON.stringify(db.t);
    expect(await svc.purgeDue(now)).toEqual({
      purged: 0,
      failed: 0,
      guardianConsentsDeleted: 0,
    });
    expect(await svc.purgeUser('gone', now)).toBe(false);
    expect(await svc.purgeUser('live', now)).toBe(false);
    expect(JSON.stringify(db.t)).toBe(snapshot);
  });

  it('a failing user rolls back and does not block the others', async () => {
    const db = seed();
    const old = new Date(now.getTime() - 40 * DAY);
    db.t['user'].push({
      id: 'gone2',
      email: 'd@x.y',
      deletedAt: old,
      purgedAt: null,
    });
    const certs = db.prisma['certificate'] as {
      deleteMany: (a: unknown) => unknown;
    };
    const real = certs.deleteMany;
    certs.deleteMany = async (a: unknown) => {
      if ((a as { where: { userId: string } }).where.userId === 'gone2')
        throw new Error('boom');
      return real(a);
    };
    const svc = new AccountPurgeService(db.prisma as never);
    expect(await svc.purgeDue(now)).toEqual({
      purged: 1,
      failed: 1,
      guardianConsentsDeleted: 0,
    });
    expect(db.t['user'].find((u) => u['id'] === 'gone2')).toMatchObject({
      email: 'd@x.y',
      purgedAt: null,
    });
  });

  it('purge nulls identityColor, mentoredPetId, nicknames', async () => {
    const db = seed();
    db.t['petInstance'].push(
      { userId: 'gone', entryKey: 'capivara.base', nickname: 'Bolota' },
      { userId: 'live', entryKey: 'gato.base', nickname: 'Kept' },
    );
    db.t['user'].find((u) => u['id'] === 'live')!['identityColor'] = 'c09';
    await new AccountPurgeService(db.prisma as never).purgeDue(now);
    const gone = db.t['user'].find((u) => u['id'] === 'gone')!;
    expect(gone).toMatchObject({
      identityColor: null,
      mentoredPetId: null,
      savingsGoalItemId: null,
    });
    expect(gone).not.toHaveProperty('avatarConfig');
    expect(db.t['user'].find((u) => u['id'] === 'live')).toMatchObject({
      identityColor: 'c09',
    });
    expect(
      db.t['petInstance'].map((p) => [p['userId'], p['nickname']]),
    ).toEqual([
      ['gone', null],
      ['live', 'Kept'],
    ]);
  });

  it('purge deletes reports by and about the user and nulls nicknames', async () => {
    const db = seed();
    db.t['petInstance'].push(
      { userId: 'gone', entryKey: 'capivara.base', nickname: 'Bolota' },
      { userId: 'gone', entryKey: 'gato.base', nickname: 'Miau' },
      { userId: 'live', entryKey: 'capivara.base', nickname: 'Kept' },
    );
    db.t['userReport'].push(
      { id: 'by', reporterId: 'gone', targetId: 'live' },
      { id: 'about', reporterId: 'live', targetId: 'gone' },
      { id: 'other', reporterId: 'live', targetId: 'grace' },
    );
    await new AccountPurgeService(db.prisma as never).purgeDue(now);
    expect(
      db.t['petInstance'].map((p) => [p['userId'], p['nickname']]),
    ).toEqual([
      ['gone', null],
      ['gone', null],
      ['live', 'Kept'],
    ]);
    expect(db.t['userReport'].map((r) => r['id'])).toEqual(['other']);
  });

  describe('guardian confirmation retention', () => {
    const consents = (db: ReturnType<typeof seed>, id: string) =>
      db.t['guardianConsent'].filter((r) => r['userId'] === id);

    afterEach(() => {
      delete process.env['GUARDIAN_CONSENT_RETENTION_DAYS'];
    });

    it('keeps the record without IP / user agent, then deletes it after the window', async () => {
      process.env['GUARDIAN_CONSENT_RETENTION_DAYS'] = '90';
      const db = seed();
      const svc = new AccountPurgeService(db.prisma as never);
      await svc.purgeDue(now);
      expect(consents(db, 'gone')).toEqual([
        {
          userId: 'gone',
          guardianEmail: 'p-gone@x.io',
          ip: null,
          userAgent: null,
        },
      ]);

      const day89 = new Date(now.getTime() + 89 * DAY);
      expect((await svc.purgeDue(day89)).guardianConsentsDeleted).toBe(0);
      expect(consents(db, 'gone')).toHaveLength(1);

      const day90 = new Date(now.getTime() + 90 * DAY);
      expect((await svc.purgeDue(day90)).guardianConsentsDeleted).toBe(1);
      expect(consents(db, 'gone')).toHaveLength(0);
      // Accounts that were never purged keep theirs.
      expect(consents(db, 'live')).toHaveLength(1);
    });

    it('setting the window back to 0 removes records kept earlier', async () => {
      process.env['GUARDIAN_CONSENT_RETENTION_DAYS'] = '365';
      const db = seed();
      const svc = new AccountPurgeService(db.prisma as never);
      await svc.purgeDue(now);
      expect(consents(db, 'gone')).toHaveLength(1);

      delete process.env['GUARDIAN_CONSENT_RETENTION_DAYS'];
      const next = new Date(now.getTime() + DAY);
      expect((await svc.purgeDue(next)).guardianConsentsDeleted).toBe(1);
      expect(consents(db, 'gone')).toHaveLength(0);
    });

    it('an explicit 0 (under-12 removal) deletes at once, whatever the setting', async () => {
      process.env['GUARDIAN_CONSENT_RETENTION_DAYS'] = '365';
      const db = seed();
      const svc = new AccountPurgeService(db.prisma as never);
      await svc.purgeUser('gone', now, { guardianConsentRetentionDays: 0 });
      expect(consents(db, 'gone')).toHaveLength(0);
    });

    it('reads the setting conservatively', () => {
      expect(guardianConsentRetentionDays({})).toBe(0);
      for (const bad of ['', ' ', '-5', '1.5', 'forever'])
        expect(
          guardianConsentRetentionDays({
            GUARDIAN_CONSENT_RETENTION_DAYS: bad,
          }),
        ).toBe(0);
      expect(
        guardianConsentRetentionDays({
          GUARDIAN_CONSENT_RETENTION_DAYS: '180',
        }),
      ).toBe(180);
      expect(
        guardianConsentRetentionDays({
          GUARDIAN_CONSENT_RETENTION_DAYS: '999999',
        }),
      ).toBe(MAX_GUARDIAN_CONSENT_RETENTION_DAYS);
    });
  });
});
