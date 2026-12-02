/**
 * In-memory stand-in for the slice of Prisma the pets services touch, used by
 * unit tests. Like `gamification/testing/fake-ledger-db.ts`, every call yields
 * to the event loop so concurrent transactions genuinely interleave, and the
 * wallet `$queryRaw … FOR UPDATE` is modelled as a per-user mutex held until
 * the transaction callback settles. The partial unique index
 * `PetNest_one_open` and `PetInstance @@unique([userId, entryKey])` are
 * modelled as P2002 errors.
 */
import { Prisma } from '@prisma/client';
import { GAMIFICATION_CONFIG_DEFAULTS } from '../../gamification/gamification-config.service.js';
import { PET_CATALOG } from '@codify/domain';

export interface FakeCatalogRow {
  key: string;
  no: number;
  rarity: string;
  availability: string;
  family: string;
  eventKey: string | null;
  codexOrder: number;
  availabilityOverride: string | null;
  codexOrderOverride: number | null;
  releasedAt: Date;
}

export interface FakeWallet {
  userId: string;
  invites: number;
  treats: number;
  nestsSinceRarePlus: number;
  promotedTiers: string[];
  coursesCompleted: number;
  starterNestUsed: boolean;
}

export interface FakeNest {
  id: string;
  userId: string;
  kind: string;
  candidates: string[];
  rerollUsed: boolean;
  status: 'OPEN' | 'RESOLVED';
  seed: string;
  rerollSeed: string | null;
  dropTableVersion: number;
  chosenKey: string | null;
  createdAt: Date;
  resolvedAt: Date | null;
}

export interface FakeInstance {
  id: string;
  userId: string;
  entryKey: string;
  nickname: string | null;
  adoptedAt: Date;
  source: string;
  xp: number;
  accessoryItemId: string | null;
}

export interface FakeItem {
  id: string;
  slot: string;
  spriteAssetId: string;
  deletedAt: Date | null;
}

export interface FakeUserItem {
  userId: string;
  itemId: string;
}

/** `include: { accessoryItem }` on a PetInstance query. */
type InstanceInclude = { accessoryItem?: unknown };

export interface FakePetEvent {
  key: string;
  entryKeys: string[];
  startsAt: Date;
  endsAt: Date;
  goalLessons: number;
  isActive: boolean;
}

export interface FakeEventProgress {
  userId: string;
  eventKey: string;
  year: number;
  lessons: number;
  awardedAt: Date | null;
  awardedEntryKey: string | null;
}

export interface FakeUser {
  id: string;
  timezone: string;
  activePetId: string | null;
  mentoredPetId?: string | null;
}

const tick = () => new Promise<void>((r) => setImmediate(r));

const p2002 = (target: string) =>
  new Prisma.PrismaClientKnownRequestError(
    `Unique constraint failed on ${target}`,
    { code: 'P2002', clientVersion: 'fake', meta: { target } },
  );

type Where = Record<string, unknown>;

function matches(row: object, where: Where | undefined): boolean {
  if (!where) return true;
  const r = row as Record<string, unknown>;
  return Object.entries(where).every(([k, v]) => {
    if (v && typeof v === 'object' && 'in' in (v as object))
      return ((v as { in: unknown[] }).in ?? []).includes(r[k]);
    if (v && typeof v === 'object' && 'gt' in (v as object))
      return (r[k] as number) > (v as { gt: number }).gt;
    return r[k] === v;
  });
}

export function catalogRowsFromCode(): FakeCatalogRow[] {
  return PET_CATALOG.map((e) => ({
    key: e.key,
    no: e.no,
    rarity: e.rarity,
    availability: e.availability,
    family: e.family,
    eventKey: e.event ?? null,
    codexOrder: e.no,
    availabilityOverride: null,
    codexOrderOverride: null,
    releasedAt: new Date('2026-11-01T00:00:00Z'),
  }));
}

export function makeFakePetsDb(
  opts: {
    users?: FakeUser[];
    wallets?: Partial<FakeWallet>[];
    catalog?: FakeCatalogRow[];
    /** userId → completed lesson count */
    lessons?: Record<string, number>;
    /** courseId → published lesson count */
    courses?: Record<string, number>;
    /** userId → Streak.lastActivityDate */
    streaks?: Record<string, Date>;
    config?: Record<string, unknown>;
    events?: Partial<FakePetEvent>[];
    /** Shop items (PET_ACCESSORY ones are worn by pets). */
    items?: FakeItem[];
    /** Owned items. */
    userItems?: FakeUserItem[];
    /** When false, `FOR UPDATE` is a no-op (to show the index guard). */
    locking?: boolean;
  } = {},
) {
  const locking = opts.locking ?? true;
  const users = new Map(
    (opts.users ?? [{ id: 'u1', timezone: 'UTC', activePetId: null }]).map(
      (u) => [u.id, { ...u }],
    ),
  );
  const wallets = new Map<string, FakeWallet>(
    (opts.wallets ?? []).map((w) => [
      w.userId as string,
      {
        invites: 0,
        treats: 0,
        nestsSinceRarePlus: 0,
        promotedTiers: [],
        coursesCompleted: 0,
        starterNestUsed: false,
        ...w,
      } as FakeWallet,
    ]),
  );
  const catalog = new Map(
    (opts.catalog ?? catalogRowsFromCode()).map((r) => [r.key, { ...r }]),
  );
  const nests: FakeNest[] = [];
  const petEvents: FakePetEvent[] = (opts.events ?? []).map(
    (e) =>
      ({
        entryKeys: [],
        goalLessons: 5,
        isActive: true,
        ...e,
      }) as FakePetEvent,
  );
  const eventProgress: FakeEventProgress[] = [];
  type ProgressKey = {
    userId_eventKey_year: { userId: string; eventKey: string; year: number };
  };
  const findProgress = (w: ProgressKey) =>
    eventProgress.find(
      (r) =>
        r.userId === w.userId_eventKey_year.userId &&
        r.eventKey === w.userId_eventKey_year.eventKey &&
        r.year === w.userId_eventKey_year.year,
    );
  const instances: FakeInstance[] = [];
  const items = new Map((opts.items ?? []).map((i) => [i.id, { ...i }]));
  const userItems: FakeUserItem[] = [...(opts.userItems ?? [])];
  /** A copy of the row, with `accessoryItem` when the query includes it. */
  const instanceOut = (r: FakeInstance, include?: InstanceInclude) => {
    if (!include?.accessoryItem) return { ...r };
    const item = r.accessoryItemId ? items.get(r.accessoryItemId) : undefined;
    return {
      ...r,
      accessoryItem: item
        ? { spriteAssetId: item.spriteAssetId, deletedAt: item.deletedAt }
        : null,
    };
  };
  const idempotency = new Map<
    string,
    { key: string; scope: string; userId: string | null }
  >();
  const lessons = opts.lessons ?? {};
  const streaks = opts.streaks ?? {};
  const config = { ...GAMIFICATION_CONFIG_DEFAULTS, ...(opts.config ?? {}) };
  const locks = new Map<string, Promise<void>>();
  const lockCalls: { sql: string; userId: string; inTx: boolean }[] = [];
  let seq = 0;
  const id = () => `id-${++seq}`;

  type IdemRow = { key: string; scope: string; userId: string | null };
  const courses = opts.courses ?? {};
  /** `${userId}:${courseId}` → committed completed-lesson count. */
  const courseProgress = new Map<string, number>();
  /** Statement log (`lock:<user>`, `count:<user>`) to check ordering. */
  const events: string[] = [];
  type Staged = { idem: Map<string, IdemRow>; progress: Map<string, number> };
  /**
   * `staged`: idempotency rows written inside a transaction — visible to it,
   * and to everyone else only once it commits (rolled back on a throw).
   */
  function models(inTx: boolean, stagedTx?: Staged) {
    const staged = stagedTx?.idem;
    return {
      petCatalogEntry: {
        findMany: async (args?: { where?: Where }) => {
          await tick();
          return [...catalog.values()]
            .filter((r) => matches(r, args?.where))
            .map((r) => ({ ...r }));
        },
        findUnique: async ({ where }: { where: { key: string } }) => {
          await tick();
          const r = catalog.get(where.key);
          return r ? { ...r } : null;
        },
        update: async ({
          where,
          data,
        }: {
          where: { key: string };
          data: Partial<FakeCatalogRow>;
        }) => {
          await tick();
          const r = catalog.get(where.key);
          if (!r) throw new Error('catalog entry not found');
          Object.assign(r, data);
          return { ...r };
        },
      },
      petWallet: {
        findUnique: async ({ where }: { where: { userId: string } }) => {
          await tick();
          const w = wallets.get(where.userId);
          return w ? { ...w, promotedTiers: [...w.promotedTiers] } : null;
        },
        createMany: async ({
          data,
        }: {
          data: { userId: string }[];
          skipDuplicates?: boolean;
        }) => {
          await tick();
          let count = 0;
          for (const d of data) {
            if (wallets.has(d.userId)) continue;
            wallets.set(d.userId, {
              userId: d.userId,
              invites: 0,
              treats: 0,
              nestsSinceRarePlus: 0,
              promotedTiers: [],
              coursesCompleted: 0,
              starterNestUsed: false,
            });
            count++;
          }
          return { count };
        },
        update: async ({
          where,
          data,
        }: {
          where: { userId: string };
          data: Partial<FakeWallet>;
        }) => {
          await tick();
          const w = wallets.get(where.userId);
          if (!w) throw new Error('wallet not found');
          Object.assign(w, data);
          return { ...w };
        },
      },
      petNest: {
        findFirst: async ({ where }: { where: Where }) => {
          await tick();
          const n = nests.find((r) => matches(r, where));
          return n ? { ...n, candidates: [...n.candidates] } : null;
        },
        create: async ({ data }: { data: Partial<FakeNest> }) => {
          await tick();
          if (
            nests.some((n) => n.userId === data.userId && n.status === 'OPEN')
          )
            throw p2002('PetNest_one_open');
          const row = {
            id: id(),
            rerollUsed: false,
            rerollSeed: null,
            status: 'OPEN',
            chosenKey: null,
            createdAt: new Date(),
            resolvedAt: null,
            ...data,
          } as FakeNest;
          nests.push(row);
          return { ...row, candidates: [...row.candidates] };
        },
        update: async ({
          where,
          data,
        }: {
          where: { id: string };
          data: Partial<FakeNest>;
        }) => {
          await tick();
          const n = nests.find((r) => r.id === where.id);
          if (!n) throw new Error('nest not found');
          Object.assign(n, data);
          return { ...n, candidates: [...n.candidates] };
        },
      },
      petInstance: {
        findMany: async (args?: {
          where?: Where;
          include?: InstanceInclude;
        }) => {
          await tick();
          return instances
            .filter((r) => matches(r, args?.where))
            .map((r) => instanceOut(r, args?.include));
        },
        findUnique: async ({
          where,
          include,
        }: {
          where: { userId_entryKey: { userId: string; entryKey: string } };
          include?: InstanceInclude;
        }) => {
          await tick();
          const i = instances.find(
            (r) =>
              r.userId === where.userId_entryKey.userId &&
              r.entryKey === where.userId_entryKey.entryKey,
          );
          return i ? instanceOut(i, include) : null;
        },
        create: async ({ data }: { data: Partial<FakeInstance> }) => {
          await tick();
          if (
            instances.some(
              (r) => r.userId === data.userId && r.entryKey === data.entryKey,
            )
          )
            throw p2002('PetInstance_userId_entryKey_key');
          const row = {
            id: id(),
            nickname: null,
            adoptedAt: new Date(),
            xp: 0,
            accessoryItemId: null,
            ...data,
          } as FakeInstance;
          instances.push(row);
          return { ...row };
        },
        update: async ({
          where,
          data,
          include,
        }: {
          where: { id: string };
          data: Partial<FakeInstance>;
          include?: InstanceInclude;
        }) => {
          await tick();
          const i = instances.find((r) => r.id === where.id);
          if (!i) throw new Error('instance not found');
          Object.assign(i, data);
          return instanceOut(i, include);
        },
      },
      userItem: {
        findUnique: async ({
          where,
        }: {
          where: { userId_itemId: { userId: string; itemId: string } };
          include?: { item?: unknown };
        }) => {
          await tick();
          const { userId, itemId } = where.userId_itemId;
          const owned = userItems.find(
            (u) => u.userId === userId && u.itemId === itemId,
          );
          const item = items.get(itemId);
          return owned && item ? { ...owned, item: { ...item } } : null;
        },
      },
      petEvent: {
        findMany: async (args?: { where?: Where }) => {
          await tick();
          return petEvents
            .filter((r) => matches(r, args?.where))
            .map((r) => ({ ...r, entryKeys: [...r.entryKeys] }));
        },
        findUnique: async ({ where }: { where: { key: string } }) => {
          await tick();
          const r = petEvents.find((e) => e.key === where.key);
          return r ? { ...r, entryKeys: [...r.entryKeys] } : null;
        },
        update: async ({
          where,
          data,
        }: {
          where: { key: string };
          data: Partial<FakePetEvent>;
        }) => {
          await tick();
          const r = petEvents.find((e) => e.key === where.key);
          if (!r) throw new Error('event not found');
          Object.assign(r, data);
          return { ...r, entryKeys: [...r.entryKeys] };
        },
      },
      petEventProgress: {
        findMany: async (args?: { where?: Where }) => {
          await tick();
          return eventProgress
            .filter((r) => matches(r, args?.where))
            .map((r) => ({ ...r }));
        },
        upsert: async ({
          where,
          create,
          update,
        }: {
          where: ProgressKey;
          create: Omit<FakeEventProgress, 'awardedAt' | 'awardedEntryKey'>;
          update: { lessons: { increment: number } };
        }) => {
          await tick();
          const row = findProgress(where);
          if (row) {
            row.lessons += update.lessons.increment;
            return { ...row };
          }
          const created = {
            awardedAt: null,
            awardedEntryKey: null,
            ...create,
          };
          eventProgress.push(created);
          return { ...created };
        },
        update: async ({
          where,
          data,
        }: {
          where: ProgressKey;
          data: Partial<FakeEventProgress>;
        }) => {
          await tick();
          const row = findProgress(where);
          if (!row) throw new Error('event progress not found');
          Object.assign(row, data);
          return { ...row };
        },
      },
      idempotencyRecord: {
        createMany: async ({
          data,
        }: {
          data: { key: string; scope: string; userId?: string | null }[];
          skipDuplicates?: boolean;
        }) => {
          await tick();
          let count = 0;
          for (const d of data) {
            if (idempotency.has(d.key) || staged?.has(d.key)) continue;
            (staged ?? idempotency).set(d.key, {
              key: d.key,
              scope: d.scope,
              userId: d.userId ?? null,
            });
            count++;
          }
          return { count };
        },
        findUnique: async ({ where }: { where: { key: string } }) => {
          await tick();
          const r = idempotency.get(where.key) ?? staged?.get(where.key);
          return r ? { ...r } : null;
        },
      },
      user: {
        findUnique: async ({ where }: { where: { id: string } }) => {
          await tick();
          const u = users.get(where.id);
          return u ? { ...u } : null;
        },
        findFirst: async ({ where }: { where: { id: string } }) => {
          await tick();
          const u = users.get(where.id);
          return u ? { ...u } : null;
        },
        update: async ({
          where,
          data,
        }: {
          where: { id: string };
          data: Partial<FakeUser>;
        }) => {
          await tick();
          const u = users.get(where.id);
          if (!u) throw new Error('user not found');
          Object.assign(u, data);
          return { ...u };
        },
        updateMany: async ({
          where,
          data,
        }: {
          where: Where;
          data: Partial<FakeUser>;
        }) => {
          await tick();
          let count = 0;
          for (const u of users.values())
            if (matches(u, where)) {
              Object.assign(u, data);
              count++;
            }
          return { count };
        },
      },
      lesson: {
        count: async ({
          where,
        }: {
          where: { module: { courseId: string } };
        }) => {
          await tick();
          return courses[where.module.courseId] ?? 0;
        },
      },
      progress: {
        /** Fake-only `courseId` on data: which course the lesson is in. */
        create: async ({
          data,
        }: {
          data: { userId: string; courseId: string };
        }) => {
          await tick();
          const k = `${data.userId}:${data.courseId}`;
          const into = stagedTx?.progress ?? courseProgress;
          into.set(k, (into.get(k) ?? 0) + 1);
          return { id: id() };
        },
        count: async ({
          where,
        }: {
          where: { userId: string; lesson?: { module: { courseId: string } } };
        }) => {
          await tick();
          const courseId = where.lesson?.module.courseId;
          if (!courseId) return lessons[where.userId] ?? 0;
          events.push(`count:${where.userId}`);
          const k = `${where.userId}:${courseId}`;
          return (
            (courseProgress.get(k) ?? 0) + (stagedTx?.progress.get(k) ?? 0)
          );
        },
      },
      streak: {
        findUnique: async ({ where }: { where: { userId: string } }) => {
          await tick();
          const d = streaks[where.userId];
          return d ? { userId: where.userId, lastActivityDate: d } : null;
        },
      },
      $queryRaw: async (
        strings: TemplateStringsArray,
        ...values: unknown[]
      ) => {
        const sql = strings.join('?');
        const userId = String(values[0]);
        lockCalls.push({ sql, userId, inTx });
        await tick();
        const w = wallets.get(userId);
        return w
          ? [
              {
                userId,
                invites: w.invites,
                treats: w.treats,
                nestsSinceRarePlus: w.nestsSinceRarePlus,
                starterNestUsed: w.starterNestUsed,
                promotedTiers: [...w.promotedTiers],
                coursesCompleted: w.coursesCompleted,
              },
            ]
          : [];
      },
    };
  }

  const root = models(false);

  async function $transaction<T>(
    fn: (tx: ReturnType<typeof models>) => Promise<T>,
  ): Promise<T> {
    let release: (() => void) | null = null;
    const staged: Staged = { idem: new Map(), progress: new Map() };
    const tx = models(true, staged);
    const raw = tx.$queryRaw;
    tx.$queryRaw = async (strings, ...values) => {
      const userId = String(values[0]);
      if (locking && !release && /FOR UPDATE/.test(strings.join('?'))) {
        const prev = locks.get(userId) ?? Promise.resolve();
        let mine!: () => void;
        const held = new Promise<void>((r) => (mine = r));
        locks.set(
          userId,
          prev.then(() => held),
        );
        await prev;
        release = mine;
        events.push(`lock:${userId}`);
      }
      return raw(strings, ...values);
    };
    try {
      const out = await fn(tx);
      for (const [k, r] of staged.idem) idempotency.set(k, r);
      for (const [k, n] of staged.progress)
        courseProgress.set(k, (courseProgress.get(k) ?? 0) + n);
      return out;
    } finally {
      (release as (() => void) | null)?.();
    }
  }

  const prisma = { ...root, $transaction };

  const configService = {
    get: async (key: string) => config[key as keyof typeof config],
    getMany: async (keys: string[]) =>
      Object.fromEntries(
        keys.map((k) => [k, config[k as keyof typeof config]]),
      ),
  };

  return {
    prisma,
    configService,
    users,
    wallets,
    catalog,
    nests,
    instances,
    items,
    userItems,
    petEvents,
    eventProgress,
    idempotency,
    courseProgress,
    events,
    lockCalls,
    wallet: (userId = 'u1') => wallets.get(userId) as FakeWallet,
  };
}
