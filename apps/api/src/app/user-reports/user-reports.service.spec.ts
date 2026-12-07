import { PET_CATALOG } from '@codify/domain';
import { AdminPetsService } from '../pets/admin-pets.service.js';
import type { NotifyContentInput } from '../notifications/notification.service.js';
import { makeFakeReportsDb } from './testing/fake-reports-db.js';
import { UserReportsService } from './user-reports.service.js';

const ADMIN = { userId: 'admin1', role: 'ADMIN' } as never;
const SUPPORT = { userId: 'sup1', role: 'SUPPORT' } as never;
const NOW = new Date('2026-12-02T12:00:00Z');
const HOUR = 3_600_000;

const COMMON = PET_CATALOG.find((e) => e.rarity === 'COMMON')!.key;
const RARE = PET_CATALOG.find(
  (e) => e.rarity === 'RARE' && e.art.material !== 'none',
)!;

function setup(init: Parameters<typeof makeFakeReportsDb>[0] = {}) {
  const db = makeFakeReportsDb({
    users: [
      { id: 'ana', displayName: 'Ana' },
      { id: 'bia', displayName: 'Bia', locale: 'pt-BR' },
      {
        id: 'troll',
        displayName: 'BadName',
        activeKey: COMMON,
        locale: 'pt-BR',
      },
      { id: 'gone', displayName: 'Gone', deletedAt: new Date() },
    ],
    pets: [{ userId: 'troll', entryKey: COMMON, nickname: 'Rude' }],
    ...init,
  });
  const sent: {
    userId: string;
    title: string;
    body: string;
    kind: string;
    opts: unknown;
  }[] = [];
  const notifications = {
    notify: jest.fn(
      async (userId: string, content: NotifyContentInput, opts: unknown) => {
        const u = db.users.find((x) => x.id === userId)!;
        const c =
          typeof content === 'function'
            ? content({ locale: u.locale, displayName: u.displayName })
            : content;
        sent.push({ userId, title: c.title, body: c.body, kind: c.kind, opts });
        return { status: 'ok' };
      },
    ),
  };
  const audit = { record: jest.fn(async () => undefined) };
  const adminPets = new AdminPetsService(
    db.prisma as never,
    db.configService as never,
    null as never,
    null as never,
    null as never,
    audit as never,
    notifications as never,
  );
  const svc = new UserReportsService(
    db.prisma as never,
    notifications as never,
    audit as never,
    adminPets,
    db.configService as never,
  );
  return { db, svc, adminPets, audit, sent, notifications };
}

async function expectError(p: Promise<unknown>, status: number, code: string) {
  await expect(p).rejects.toMatchObject({ status, response: { code } });
}

const audited = (audit: { record: jest.Mock }, action: string) =>
  audit.record.mock.calls.filter(
    (c) => (c as unknown as [unknown, { action: string }])[1].action === action,
  ) as unknown as [unknown, Record<string, unknown>][];

describe('UserReportsService.report (POST /users/:id/report)', () => {
  it('one open report per reporter/target/reason under 2 concurrent posts', async () => {
    const { db, svc } = setup();
    const results = await Promise.all([
      svc.report('ana', 'troll', 'PET_NICKNAME', NOW),
      svc.report('ana', 'troll', 'PET_NICKNAME', NOW),
    ]);
    expect(results).toEqual([{ ok: true }, { ok: true }]);
    expect(db.reports.filter((r) => r.status === 'OPEN')).toHaveLength(1);

    // A sequential repeat is a no-op too; another reason is its own report.
    await expect(
      svc.report('ana', 'troll', 'PET_NICKNAME', NOW),
    ).resolves.toEqual({ ok: true });
    await svc.report('ana', 'troll', 'DISPLAY_NAME', NOW);
    expect(db.reports).toHaveLength(2);
  });

  it('a closed report does not block a new one', async () => {
    const { db, svc } = setup({
      reports: [
        {
          reporterId: 'ana',
          targetId: 'troll',
          reason: 'OTHER',
          status: 'DISMISSED',
        },
      ],
    });
    await svc.report('ana', 'troll', 'OTHER', NOW);
    expect(db.reports.filter((r) => r.status === 'OPEN')).toHaveLength(1);
  });

  it('self-report 400; rate limit 429 after 10 in 24h, before target lookup', async () => {
    const { db, svc } = setup({
      users: [
        { id: 'ana', displayName: 'Ana' },
        ...Array.from({ length: 12 }, (_, i) => ({
          id: `t${i}`,
          displayName: `T${i}`,
        })),
      ],
    });
    await expectError(
      svc.report('ana', 'ana', 'OTHER', NOW),
      400,
      'reports.self',
    );

    for (let i = 0; i < 10; i++)
      await svc.report('ana', `t${i}`, 'OTHER', new Date(NOW.getTime() + i));
    // The 11th: 429, the same for a real user and for an unknown id.
    await expectError(
      svc.report('ana', 't10', 'OTHER', NOW),
      429,
      'reports.rate_limited',
    );
    await expectError(
      svc.report('ana', 'nobody', 'OTHER', NOW),
      429,
      'reports.rate_limited',
    );
    expect(db.reports).toHaveLength(10);

    // Rolling window: 24 h after those, the reporter can report again.
    await svc.report(
      'ana',
      't10',
      'OTHER',
      new Date(NOW.getTime() + 25 * HOUR),
    );
    expect(db.reports).toHaveLength(11);
  });

  it('12 concurrent posts at distinct targets: exactly 10 rows and two 429s', async () => {
    const { db, svc } = setup({
      users: [
        { id: 'ana', displayName: 'Ana' },
        ...Array.from({ length: 12 }, (_, i) => ({
          id: `t${i}`,
          displayName: `T${i}`,
        })),
      ],
    });
    const results = await Promise.allSettled(
      Array.from({ length: 12 }, (_, i) =>
        svc.report('ana', `t${i}`, 'OTHER', NOW),
      ),
    );
    expect(db.reports).toHaveLength(10);
    const rejected = results.filter(
      (r): r is PromiseRejectedResult => r.status === 'rejected',
    );
    expect(rejected).toHaveLength(2);
    for (const r of rejected)
      expect(r.reason).toMatchObject({
        status: 429,
        response: { code: 'reports.rate_limited' },
      });
  });

  it('an unknown or deleted target is a silent ok: nothing stored, but it counts toward the limit', async () => {
    const { db, svc } = setup({
      users: [
        { id: 'ana', displayName: 'Ana' },
        { id: 'gone', displayName: 'Gone', deletedAt: new Date() },
        { id: 'real', displayName: 'Real' },
      ],
    });
    await expect(
      svc.report('ana', 'gone', 'DISPLAY_NAME', NOW),
    ).resolves.toEqual({ ok: true });
    await expect(
      svc.report('ana', 'nobody', 'DISPLAY_NAME', NOW),
    ).resolves.toEqual({ ok: true });
    expect(db.reports).toHaveLength(0);
    // Same answer as a real target; misses use up the daily allowance.
    for (let i = 2; i < 10; i++)
      await svc.report('ana', `nobody${i}`, 'OTHER', NOW);
    expect(db.reports).toHaveLength(0);
    await expectError(
      svc.report('ana', 'real', 'OTHER', NOW),
      429,
      'reports.rate_limited',
    );
    await expectError(
      svc.report('ana', 'nobody', 'OTHER', NOW),
      429,
      'reports.rate_limited',
    );
    // The misses age out with the rolling window.
    await svc.report(
      'ana',
      'real',
      'OTHER',
      new Date(NOW.getTime() + 25 * HOUR),
    );
    expect(db.reports).toHaveLength(1);
  });

  it('serialises a reporter with a per-reporter advisory lock, never FOR UPDATE on User', async () => {
    const { db, svc } = setup();
    // Two users reporting each other at once: no User row lock is taken,
    // so the FK's KEY SHARE on the target can't deadlock against it.
    await Promise.all([
      svc.report('ana', 'troll', 'OTHER', NOW),
      svc.report('troll', 'ana', 'OTHER', NOW),
    ]);
    expect(db.reports).toHaveLength(2);
    expect(db.rawSql.some((q) => /FOR UPDATE/.test(q))).toBe(false);
    expect(db.rawSql).toEqual([
      expect.stringContaining('pg_advisory_xact_lock(hashtext('),
      expect.stringContaining('pg_advisory_xact_lock(hashtext('),
    ]);
  });

  it('snapshot stores display name, pet key and nickname', async () => {
    const { db, svc } = setup();
    await svc.report('ana', 'troll', 'DISPLAY_NAME', NOW);
    await svc.report('troll', 'ana', 'OTHER', NOW);
    expect(db.reports[0]).toMatchObject({
      reporterId: 'ana',
      targetId: 'troll',
      reason: 'DISPLAY_NAME',
      status: 'OPEN',
      displayNameSnapshot: 'BadName',
      petKeySnapshot: COMMON,
      nicknameSnapshot: 'Rude',
    });
    expect(db.reports[1]).toMatchObject({
      displayNameSnapshot: 'Ana',
      petKeySnapshot: null,
      nicknameSnapshot: null,
    });
  });

  it("does not change the reported user's data or hide anything", async () => {
    const { db, svc, sent } = setup();
    for (const r of ['ana', 'bia'])
      await svc.report(r, 'troll', 'PET_NICKNAME', NOW);
    expect(db.users.find((u) => u.id === 'troll')!.displayName).toBe('BadName');
    expect(db.pets[0].nickname).toBe('Rude');
    expect(sent).toHaveLength(0);
  });
});

describe('UserReportsService admin queue', () => {
  it('lists open reports with reporter, target identity (owner-view art), current nickname and snapshot', async () => {
    const { svc } = setup({
      users: [
        { id: 'ana', displayName: 'Ana' },
        { id: 'troll', displayName: 'BadName', activeKey: RARE.key },
      ],
      pets: [{ userId: 'troll', entryKey: RARE.key, nickname: 'Rude' }],
      config: { 'identity.publicBaseMaterial': true },
    });
    await svc.report('ana', 'troll', 'PET_NICKNAME', NOW);
    const page = await svc.list({});
    expect(page.nextCursor).toBeNull();
    expect(page.items).toHaveLength(1);
    const item = page.items[0];
    expect(item).toMatchObject({
      reason: 'PET_NICKNAME',
      status: 'OPEN',
      reporter: { id: 'ana', displayName: 'Ana' },
      target: {
        id: 'troll',
        displayName: 'BadName',
        currentNickname: 'Rude',
        petKey: RARE.key,
        rarity: 'RARE',
      },
      snapshot: { displayName: 'BadName', nickname: 'Rude', petKey: RARE.key },
    });
    expect(typeof item.createdAt).toBe('string');
    // Staff see the real art even when the public flag strips materials.
    expect(item.target.identity.pet?.art.material).toBe(RARE.art.material);
    expect(item.target.identity.displayName).toBe('BadName');
  });

  it('targetId narrows the queue to one user', async () => {
    const { svc } = setup({
      users: [
        { id: 'ana', displayName: 'Ana' },
        { id: 'troll', displayName: 'Troll' },
        { id: 'other', displayName: 'Other' },
      ],
    });
    await svc.report('ana', 'troll', 'DISPLAY_NAME', NOW);
    await svc.report('ana', 'other', 'DISPLAY_NAME', NOW);
    expect((await svc.list({})).items).toHaveLength(2);
    const only = await svc.list({ targetId: 'troll' });
    expect(only.items.map((i) => i.target.id)).toEqual(['troll']);
  });

  it('pages with a cursor and filters by status', async () => {
    const { svc } = setup({
      users: Array.from({ length: 4 }, (_, i) => ({
        id: `u${i}`,
        displayName: `U${i}`,
      })),
      reports: Array.from({ length: 55 }, (_, i) => ({
        reporterId: `u${i % 2}`,
        targetId: 'u3',
        reason: 'OTHER',
        status: i === 0 ? 'DISMISSED' : 'OPEN',
        createdAt: new Date(NOW.getTime() + i * 1000),
      })),
    });
    const first = await svc.list({ status: 'OPEN' });
    expect(first.items).toHaveLength(50);
    expect(first.nextCursor).toBe(first.items[49].id);
    const second = await svc.list({
      status: 'OPEN',
      cursor: first.nextCursor!,
    });
    expect(second.items).toHaveLength(4);
    expect(second.nextCursor).toBeNull();
    const dismissed = await svc.list({ status: 'DISMISSED' });
    expect(dismissed.items).toHaveLength(1);
  });
});

describe('UserReportsService.resolve', () => {
  async function threeReports() {
    const ctx = setup({
      users: [
        { id: 'ana', displayName: 'Ana' },
        { id: 'bia', displayName: 'Bia', locale: 'pt-BR' },
        { id: 'cris', displayName: 'Cris' },
        {
          id: 'troll',
          displayName: 'BadName',
          activeKey: COMMON,
          locale: 'pt-BR',
        },
      ],
    });
    await ctx.svc.report('ana', 'troll', 'PET_NICKNAME', NOW);
    await ctx.svc.report('bia', 'troll', 'PET_NICKNAME', NOW);
    // Same target, other reason: stays open.
    await ctx.svc.report('cris', 'troll', 'DISPLAY_NAME', NOW);
    return ctx;
  }

  it('resolve clear_nickname clears, audits, notifies reporter and target, resolves siblings', async () => {
    const { db, svc, audit, sent } = await threeReports();
    const res = await svc.resolve(ADMIN, db.reports[0].id, 'clear_nickname', {
      now: NOW,
    });
    expect(res).toEqual({ ok: true, resolved: 2, applied: 'clear_nickname' });

    expect(db.pets[0].nickname).toBeNull();
    const [nick, other] = [
      db.reports.filter((r) => r.reason === 'PET_NICKNAME'),
      db.reports.filter((r) => r.reason === 'DISPLAY_NAME'),
    ];
    for (const r of nick)
      expect(r).toMatchObject({
        status: 'RESOLVED',
        resolution: 'nickname_cleared',
        resolverId: 'admin1',
        resolvedAt: NOW,
      });
    expect(other[0].status).toBe('OPEN');

    const resolved = audited(audit, 'user.report_resolved');
    expect(resolved).toHaveLength(1);
    expect(resolved[0][1]).toMatchObject({
      entity: 'UserReport',
      entityId: db.reports[0].id,
      diff: expect.objectContaining({
        action: 'clear_nickname',
        targetId: 'troll',
        reason: 'PET_NICKNAME',
        resolved: 2,
      }),
    });
    expect(audited(audit, 'user.pet_name_cleared')).toHaveLength(1);

    // Every reporter whose report closed hears back, in their own locale;
    // the third reporter (still open) does not. The target is told too.
    const to = (id: string) => sent.filter((s) => s.userId === id);
    expect(to('ana')).toHaveLength(1);
    expect(to('ana')[0]).toMatchObject({
      kind: 'SYSTEM',
      body: 'Thanks. Our team took a look.',
      opts: { channels: { push: false, email: false } },
    });
    expect(to('bia')[0].body).toBe('Obrigado. Nossa equipe deu uma olhada.');
    expect(to('cris')).toHaveLength(0);
    expect(to('troll')).toHaveLength(1);
    expect(to('troll')[0].body).toMatch(/^O nome do seu pet foi redefinido\./);
    // Never says who reported.
    for (const s of to('troll')) {
      expect(s.body).not.toMatch(/Ana|Bia/);
      expect(s.title).not.toMatch(/Ana|Bia/);
    }
  });

  it('resolve reset_display_name sets Learner, audits, notifies', async () => {
    const { db, svc, audit, sent } = await threeReports();
    await svc.resolve(SUPPORT, db.reports[2].id, 'reset_display_name', {
      now: NOW,
    });
    expect(db.users.find((u) => u.id === 'troll')!.displayName).toBe('Learner');
    expect(db.reports[2]).toMatchObject({
      status: 'RESOLVED',
      resolution: 'display_name_reset',
    });
    expect(db.reports[0].status).toBe('OPEN');
    expect(audited(audit, 'user.display_name_reset')).toHaveLength(1);
    expect(sent.map((s) => s.userId).sort()).toEqual(['cris', 'troll']);
  });

  it('dismiss changes nothing on the target', async () => {
    const { db, svc, audit, sent } = await threeReports();
    const res = await svc.resolve(ADMIN, db.reports[1].id, 'dismiss', {
      now: NOW,
    });
    expect(res).toEqual({ ok: true, resolved: 2, applied: 'dismiss' });
    expect(db.pets[0].nickname).toBe('Rude');
    expect(db.users.find((u) => u.id === 'troll')!.displayName).toBe('BadName');
    expect(db.reports.slice(0, 2).map((r) => r.status)).toEqual([
      'DISMISSED',
      'DISMISSED',
    ]);
    expect(db.reports[0].resolution).toBe('dismissed');
    expect(audited(audit, 'user.report_resolved')).toHaveLength(1);
    expect(audited(audit, 'user.pet_name_cleared')).toHaveLength(0);
    expect(sent.map((s) => s.userId).sort()).toEqual(['ana', 'bia']);
  });

  it('clear_nickname clears the reported pet even after the active pet changed', async () => {
    const OTHER_KEY = PET_CATALOG.filter((e) => e.rarity === 'COMMON')[1].key;
    const { db, svc, sent } = setup({
      users: [
        { id: 'ana', displayName: 'Ana' },
        { id: 'troll', displayName: 'BadName', activeKey: COMMON },
      ],
      pets: [
        { userId: 'troll', entryKey: COMMON, nickname: 'Rude' },
        { userId: 'troll', entryKey: OTHER_KEY, nickname: 'Fine' },
      ],
    });
    await svc.report('ana', 'troll', 'PET_NICKNAME', NOW);
    db.users.find((u) => u.id === 'troll')!.activeKey = OTHER_KEY;

    const res = await svc.resolve(ADMIN, db.reports[0].id, 'clear_nickname', {
      now: NOW,
    });
    expect(res.applied).toBe('clear_nickname');
    expect(db.pets.find((p) => p.entryKey === COMMON)!.nickname).toBeNull();
    expect(db.pets.find((p) => p.entryKey === OTHER_KEY)!.nickname).toBe(
      'Fine',
    );
    expect(sent.map((x) => x.userId).sort()).toEqual(['ana', 'troll']);
  });

  it('clear_nickname takes an explicit petKey over the snapshot', async () => {
    const OTHER_KEY = PET_CATALOG.filter((e) => e.rarity === 'COMMON')[1].key;
    const { db, svc } = setup({
      users: [
        { id: 'ana', displayName: 'Ana' },
        { id: 'troll', displayName: 'BadName', activeKey: COMMON },
      ],
      pets: [
        { userId: 'troll', entryKey: COMMON, nickname: 'Rude' },
        { userId: 'troll', entryKey: OTHER_KEY, nickname: 'AlsoRude' },
      ],
    });
    await svc.report('ana', 'troll', 'PET_NICKNAME', NOW);
    await svc.resolve(ADMIN, db.reports[0].id, 'clear_nickname', {
      petKey: OTHER_KEY,
      now: NOW,
    });
    expect(db.pets.map((p) => p.nickname)).toEqual(['Rude', null]);
  });

  it('nothing to clear is recorded as dismissed, never nickname_cleared', async () => {
    const { db, svc, audit, sent } = setup({
      users: [
        { id: 'ana', displayName: 'Ana' },
        { id: 'troll', displayName: 'BadName', activeKey: COMMON },
      ],
      pets: [{ userId: 'troll', entryKey: COMMON, nickname: 'Rude' }],
    });
    await svc.report('ana', 'troll', 'PET_NICKNAME', NOW);
    db.pets[0].nickname = null; // the owner renamed it away meanwhile
    const res = await svc.resolve(ADMIN, db.reports[0].id, 'clear_nickname', {
      now: NOW,
    });
    expect(res).toEqual({ ok: true, resolved: 1, applied: 'dismiss' });
    expect(db.reports[0]).toMatchObject({
      status: 'DISMISSED',
      resolution: 'dismissed',
    });
    expect(audited(audit, 'user.pet_name_cleared')).toHaveLength(0);
    expect(audited(audit, 'user.report_resolved')[0][1]).toMatchObject({
      diff: expect.objectContaining({
        action: 'clear_nickname',
        applied: 'dismiss',
      }),
    });
    expect(sent.map((x) => x.userId)).toEqual(['ana']);
  });

  it('a deleted target: left out of the queue, and resolve acts as a dismiss', async () => {
    const { db, svc, audit, sent } = await threeReports();
    const troll = db.users.find((u) => u.id === 'troll')!;
    troll.deletedAt = new Date();
    expect((await svc.list({})).items).toHaveLength(0);

    const res = await svc.resolve(
      ADMIN,
      db.reports[2].id,
      'reset_display_name',
      { now: NOW },
    );
    expect(res).toEqual({ ok: true, resolved: 1, applied: 'dismiss' });
    expect(troll.displayName).toBe('BadName');
    expect(db.reports[2]).toMatchObject({
      status: 'DISMISSED',
      resolution: 'dismissed',
    });
    expect(audited(audit, 'user.display_name_reset')).toHaveLength(0);
    expect(sent.map((x) => x.userId)).toEqual(['cris']);
  });

  it('a notice failing for one reporter does not stop the others', async () => {
    const { db, svc, sent, notifications } = await threeReports();
    const real = notifications.notify.getMockImplementation()!;
    notifications.notify.mockImplementation(async (userId, ...rest) => {
      if (userId === 'ana') throw new Error('inbox down');
      return real(userId, ...rest);
    });
    const res = await svc.resolve(ADMIN, db.reports[0].id, 'clear_nickname', {
      now: NOW,
    });
    expect(res.resolved).toBe(2);
    expect(db.pets[0].nickname).toBeNull();
    expect(sent.map((x) => x.userId).sort()).toEqual(['bia', 'troll']);
  });

  it('a closed or unknown report cannot be resolved again; two staff at once close it once', async () => {
    const { db, svc, sent } = await threeReports();
    const id = db.reports[0].id;
    const both = await Promise.allSettled([
      svc.resolve(ADMIN, id, 'dismiss', { now: NOW }),
      svc.resolve(SUPPORT, id, 'dismiss', { now: NOW }),
    ]);
    expect(both.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(sent.filter((s) => s.userId === 'ana')).toHaveLength(1);
    await expectError(
      svc.resolve(ADMIN, id, 'dismiss', { now: NOW }),
      409,
      'reports.closed',
    );
    await expectError(
      svc.resolve(ADMIN, 'missing', 'dismiss', { now: NOW }),
      404,
      'reports.not_found',
    );
  });
});

describe('Staff moderation routes', () => {
  it('PUT display-name/reset sets Learner, audits user.display_name_reset, notifies in pt-BR', async () => {
    const { db, svc, audit, sent } = setup();
    const res = await svc.resetDisplayName(SUPPORT, 'troll');
    expect(res).toEqual({ ok: true, displayName: 'Learner' });
    expect(db.users.find((u) => u.id === 'troll')!.displayName).toBe('Learner');
    const rows = audited(audit, 'user.display_name_reset');
    expect(rows).toHaveLength(1);
    expect(rows[0][1]).toMatchObject({
      entity: 'User',
      entityId: 'troll',
      before: { displayName: 'BadName' },
      after: { displayName: 'Learner' },
    });
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({
      userId: 'troll',
      kind: 'SYSTEM',
      opts: { channels: { push: false, email: false } },
    });
    expect(sent[0].body).toMatch(/^Seu nome de exibição foi redefinido\./);
    await expectError(
      svc.resetDisplayName(ADMIN, 'gone'),
      404,
      'users.not_found',
    );
  });

  it('en-US user gets en-US display-name copy', async () => {
    const { svc, sent } = setup();
    await svc.resetDisplayName(ADMIN, 'ana');
    expect(sent[0].body).toMatch(/^Your display name was reset\./);
  });

  it('DELETE pets/:key/name clears, audits user.pet_name_cleared, notifies the owner', async () => {
    const { db, adminPets, audit, sent } = setup();
    const res = await adminPets.clearPetName(SUPPORT, 'troll', COMMON);
    expect(res).toEqual({ ok: true, cleared: true });
    expect(db.pets[0].nickname).toBeNull();
    const rows = audited(audit, 'user.pet_name_cleared');
    expect(rows).toHaveLength(1);
    expect(rows[0][1]).toMatchObject({
      entity: 'User',
      entityId: 'troll',
      before: { entryKey: COMMON, nickname: 'Rude' },
      after: { entryKey: COMMON, nickname: null },
    });
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({
      userId: 'troll',
      kind: 'SYSTEM',
      opts: { channels: { push: false, email: false } },
    });
    expect(sent[0].body).toMatch(/^O nome do seu pet foi redefinido\./);

    // Already clear: nothing to audit or announce.
    await expect(
      adminPets.clearPetName(ADMIN, 'troll', COMMON),
    ).resolves.toEqual({ ok: true, cleared: false });
    expect(audited(audit, 'user.pet_name_cleared')).toHaveLength(1);
    expect(sent).toHaveLength(1);
    await expectError(
      adminPets.clearPetName(ADMIN, 'troll', 'nope.base'),
      404,
      'pets.not_owned',
    );
  });

  it('en-US owner gets en-US pet-name copy', async () => {
    const { adminPets, sent } = setup({
      users: [{ id: 'ana', displayName: 'Ana', activeKey: COMMON }],
      pets: [{ userId: 'ana', entryKey: COMMON, nickname: 'Rude' }],
    });
    await adminPets.clearPetName(ADMIN, 'ana', COMMON);
    expect(sent[0].body).toMatch(/^Your pet's name was reset\./);
  });
});
