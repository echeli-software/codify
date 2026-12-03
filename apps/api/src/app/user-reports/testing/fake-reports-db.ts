/**
 * In-memory stand-in for the slice of Prisma the user-reports and pet-name
 * moderation code touches. Every call yields to the event loop so concurrent
 * requests genuinely interleave, and the partial unique index
 * `UserReport_open_unique` (one OPEN row per reporter, target, reason) is
 * modelled as a P2002 error, like the real database raises it.
 */
import { Prisma } from '@prisma/client';
import { GAMIFICATION_CONFIG_DEFAULTS } from '../../gamification/gamification-config.service.js';

export interface FakeUser {
  id: string;
  displayName: string;
  identityColor?: string | null;
  deletedAt?: Date | null;
  locale?: string;
  /** Entry key of the active pet (must be in `pets`). */
  activeKey?: string | null;
}

export interface FakePet {
  userId: string;
  entryKey: string;
  nickname: string | null;
  xp?: number;
}

export interface FakeReport {
  id: string;
  reporterId: string;
  targetId: string;
  reason: string;
  displayNameSnapshot: string;
  petKeySnapshot: string | null;
  nicknameSnapshot: string | null;
  status: string;
  resolution: string | null;
  resolverId: string | null;
  createdAt: Date;
  resolvedAt: Date | null;
}

type Row = Record<string, unknown>;

const tick = () => new Promise<void>((r) => setImmediate(r));

function matches(row: Row, where: Row | undefined): boolean {
  if (!where) return true;
  return Object.entries(where).every(([k, c]) => {
    if (k === 'OR') return (c as Row[]).some((w) => matches(row, w));
    const v = row[k];
    if (c && typeof c === 'object' && !(c instanceof Date)) {
      const cond = c as { in?: unknown[]; gte?: Date; gt?: Date };
      if (cond.in) return cond.in.includes(v);
      if (cond.gte) return v instanceof Date && v >= cond.gte;
      if (cond.gt) return v instanceof Date && v > cond.gt;
    }
    if (c === null) return v == null;
    return v === c;
  });
}

export function makeFakeReportsDb(
  init: {
    users?: FakeUser[];
    pets?: FakePet[];
    reports?: Partial<FakeReport>[];
    config?: Partial<
      Record<keyof typeof GAMIFICATION_CONFIG_DEFAULTS, unknown>
    >;
  } = {},
) {
  const users = (init.users ?? []).map((u) => ({
    identityColor: null,
    deletedAt: null,
    locale: 'en-US',
    activeKey: null,
    ...u,
  }));
  const pets = (init.pets ?? []).map((p) => ({ xp: 0, ...p }));
  let seq = 0;
  const nextId = () => `r${String(++seq).padStart(4, '0')}`;
  const reports: FakeReport[] = (init.reports ?? []).map((r) => ({
    id: r.id ?? nextId(),
    reporterId: 'x',
    targetId: 'y',
    reason: 'DISPLAY_NAME',
    displayNameSnapshot: '',
    petKeySnapshot: null,
    nicknameSnapshot: null,
    status: 'OPEN',
    resolution: null,
    resolverId: null,
    createdAt: new Date(),
    resolvedAt: null,
    ...r,
  }));
  const cfg: Record<string, unknown> = {
    ...GAMIFICATION_CONFIG_DEFAULTS,
    ...(init.config ?? {}),
  };

  const activePet = (u: (typeof users)[number]) => {
    const p = u.activeKey
      ? pets.find((x) => x.userId === u.id && x.entryKey === u.activeKey)
      : undefined;
    return p
      ? {
          entryKey: p.entryKey,
          nickname: p.nickname,
          xp: p.xp,
          accessoryItemId: null,
          accessoryItem: null,
        }
      : null;
  };
  const userView = (u: (typeof users)[number]) => ({
    ...u,
    activePet: activePet(u),
  });

  const locks = new Map<string, Promise<void>>();
  const rawSql: string[] = [];
  const prisma = {
    user: {
      findFirst: async ({ where }: { where: Row }) => {
        await tick();
        const u = users.find((x) => matches(x, where));
        return u ? userView(u) : null;
      },
      findUnique: async ({ where }: { where: { id: string } }) => {
        await tick();
        const u = users.find((x) => x.id === where.id);
        return u ? userView(u) : null;
      },
      findMany: async ({ where }: { where: Row }) => {
        await tick();
        return users.filter((x) => matches(x, where)).map(userView);
      },
      update: async ({ where, data }: { where: { id: string }; data: Row }) => {
        await tick();
        const u = users.find((x) => x.id === where.id);
        if (!u) throw new Error('user not found');
        Object.assign(u, data);
        return userView(u);
      },
    },
    equippedItem: { findMany: async () => [] },
    asset: { findMany: async () => [] },
    petInstance: {
      findUnique: async ({
        where,
      }: {
        where: { userId_entryKey: { userId: string; entryKey: string } };
      }) => {
        await tick();
        const { userId, entryKey } = where.userId_entryKey;
        return (
          pets.find((p) => p.userId === userId && p.entryKey === entryKey) ??
          null
        );
      },
      update: async ({
        where,
        data,
      }: {
        where: { userId_entryKey: { userId: string; entryKey: string } };
        data: Row;
      }) => {
        await tick();
        const { userId, entryKey } = where.userId_entryKey;
        const p = pets.find(
          (x) => x.userId === userId && x.entryKey === entryKey,
        );
        if (!p) throw new Error('pet not found');
        Object.assign(p, data);
        return p;
      },
    },
    userReport: {
      count: async ({ where }: { where: Row }) => {
        await tick();
        return reports.filter((r) => matches(r as never, where)).length;
      },
      create: async ({ data }: { data: Row }) => {
        await tick();
        const row = {
          id: nextId(),
          status: 'OPEN',
          resolution: null,
          resolverId: null,
          createdAt: new Date(),
          resolvedAt: null,
          petKeySnapshot: null,
          nicknameSnapshot: null,
          ...data,
        } as FakeReport;
        const dupe = reports.some(
          (r) =>
            r.status === 'OPEN' &&
            row.status === 'OPEN' &&
            r.reporterId === row.reporterId &&
            r.targetId === row.targetId &&
            r.reason === row.reason,
        );
        if (dupe)
          throw new Prisma.PrismaClientKnownRequestError(
            'Unique constraint failed on the constraint: `UserReport_open_unique`',
            {
              code: 'P2002',
              clientVersion: 'fake',
              meta: { target: 'UserReport_open_unique' },
            },
          );
        reports.push(row);
        return row;
      },
      findUnique: async ({ where }: { where: { id: string } }) => {
        await tick();
        return reports.find((r) => r.id === where.id) ?? null;
      },
      findMany: async (args: {
        where?: Row;
        orderBy?: { createdAt?: 'asc' | 'desc'; id?: 'asc' | 'desc' }[];
        take?: number;
        cursor?: { id: string };
        skip?: number;
        select?: Row;
      }) => {
        await tick();
        const { target: targetWhere, ...where } = (args.where ?? {}) as Row;
        let rows = reports.filter((r) => matches(r as never, where));
        if (targetWhere)
          rows = rows.filter((r) => {
            const t = users.find((u) => u.id === r.targetId);
            return !!t && matches(t as never, targetWhere as Row);
          });
        const dir = args.orderBy?.[0]?.createdAt ?? 'asc';
        rows = [...rows].sort((a, b) => {
          const d = a.createdAt.getTime() - b.createdAt.getTime();
          const o = d !== 0 ? d : a.id.localeCompare(b.id);
          return dir === 'asc' ? o : -o;
        });
        if (args.cursor) {
          const i = rows.findIndex((r) => r.id === args.cursor!.id);
          rows = rows.slice(i + (args.skip ?? 0));
        }
        if (args.take !== undefined) rows = rows.slice(0, args.take);
        return rows.map((r) => {
          const reporter = users.find((u) => u.id === r.reporterId);
          const target = users.find((u) => u.id === r.targetId);
          return {
            ...r,
            reporter: reporter
              ? { id: reporter.id, displayName: reporter.displayName }
              : null,
            target: target ? userView(target) : null,
          };
        });
      },
      updateMany: async ({ where, data }: { where: Row; data: Row }) => {
        await tick();
        const rows = reports.filter((r) => matches(r as never, where));
        for (const r of rows) Object.assign(r, data);
        return { count: rows.length };
      },
    },
    // No isolation or rollback: the services only write in a transaction
    // once every guard has passed, so there is nothing to undo here.
    // `lockUserRow` (`SELECT … FOR UPDATE` on User, `$queryRaw`) and
    // `pg_advisory_xact_lock` (`$executeRaw`) are mutexes, keyed by the
    // user id or the advisory key, held until the transaction callback
    // settles. Every raw statement is logged in `rawSql`.
    $transaction: async <T>(fn: (tx: unknown) => Promise<T>): Promise<T> => {
      const held: (() => void)[] = [];
      const tx = Object.create(prisma) as Record<string, unknown>;
      const acquire = async (key: string) => {
        const prev = locks.get(key) ?? Promise.resolve();
        let release!: () => void;
        const mine = new Promise<void>((r) => (release = r));
        const chained = prev.then(() => mine);
        locks.set(key, chained);
        await prev;
        held.push(() => {
          release();
          if (locks.get(key) === chained) locks.delete(key);
        });
      };
      tx['$queryRaw'] = async (sql: TemplateStringsArray, userId: string) => {
        rawSql.push(sql.join('?'));
        await acquire(`user:${userId}`);
        return [{ id: userId }];
      };
      tx['$executeRaw'] = async (sql: TemplateStringsArray, key: string) => {
        rawSql.push(sql.join('?'));
        await acquire(`advisory:${key}`);
        return 1;
      };
      try {
        return await fn(tx);
      } finally {
        for (const r of held) r();
      }
    },
  };

  const configService = {
    getMany: async (keys: readonly string[]) =>
      Object.fromEntries(keys.map((k) => [k, cfg[k]])),
  };

  return { prisma, configService, users, pets, reports, rawSql };
}
