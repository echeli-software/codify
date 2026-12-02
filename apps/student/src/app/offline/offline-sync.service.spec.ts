import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import {
  GamificationClient,
  IdentityClient,
  MeClient,
  ProblemDetailsError,
  ProgressClient,
  QuizzesClient,
  ScenariosClient,
} from '@codify/api-client';
import { AuthService } from '@codify/auth';
import { RewardOrchestrator } from '@codify/gamification-engine';
import { I18nService } from '@codify/i18n';
import { quizAnswerHash } from './quiz-hash';
import { AppToastService } from '../platform/app-toast.service';
import { TelemetryService } from '../telemetry/telemetry.service';
import { DownloadService } from './download.service';
import {
  EVENT_QUEUE_STORE,
  createMemoryQueueStore,
  type EventQueueStore,
  type QueuedEvent,
} from './event-queue';
import { IdentityCacheService } from './identity-cache.service';
import { NetworkStatusService } from './network-status.service';
import {
  OfflineSyncService,
  SYNC_MAX_ATTEMPTS,
  backoffDelay,
  classifySyncFailure,
  estimatePending,
  mergeSlotChanges,
} from './offline-sync.service';

const problem = (
  status: number,
  code?: string,
  data?: Record<string, unknown>,
) => new ProblemDetailsError({ status, code, data });

const okResponse = (lessonId: string) => ({
  progress: {
    lessonId,
    completedAt: '2026-10-07T00:00:00Z',
    xpAwarded: 10,
    coinsAwarded: 2,
  },
  totals: { totalXp: 110, coins: 12 },
});

function ev(
  partial: Partial<QueuedEvent> & { lessonId: string; userId: string },
): QueuedEvent {
  return {
    kind: 'lesson_complete',
    clientEventId: `id-${partial.lessonId}-${partial.userId}`,
    clientTimestamp: Date.now() - 1000,
    attempts: 0,
    ...partial,
  } as QueuedEvent;
}

describe('OfflineSyncService', () => {
  let store: EventQueueStore;
  let online: ReturnType<typeof signal<boolean>>;
  let user: ReturnType<typeof signal<{ id: string } | null>>;
  let progress: { complete: jest.Mock };
  let quizzes: { submit: jest.Mock };
  let toast: { show: jest.Mock };
  let bundle: unknown;
  let scenarios: { complete: jest.Mock };
  let identityClient: { equip: jest.Mock; get: jest.Mock };
  let identityCache: { patch: jest.Mock; applyLook: jest.Mock };
  let me: { update: jest.Mock };
  let telemetry: { track: jest.Mock; trackAt: jest.Mock };

  async function setup(
    initial: QueuedEvent[] = [],
    userId: string | null = 'u1',
  ) {
    store = createMemoryQueueStore(initial);
    online = signal(true);
    user = signal(userId ? { id: userId } : null);
    // Default: the server is down, so boot-time flushes leave events queued.
    progress = { complete: jest.fn().mockRejectedValue(problem(503)) };
    quizzes = { submit: jest.fn() };
    toast = { show: jest.fn() };
    bundle = null;
    scenarios = { complete: jest.fn().mockRejectedValue(problem(503)) };
    identityClient = {
      equip: jest.fn().mockRejectedValue(problem(503)),
      get: jest.fn().mockRejectedValue(problem(503)),
    };
    identityCache = {
      patch: jest.fn().mockResolvedValue(undefined),
      applyLook: jest.fn().mockResolvedValue(undefined),
    };
    me = { update: jest.fn().mockRejectedValue(problem(503)) };
    telemetry = { track: jest.fn(), trackAt: jest.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: EVENT_QUEUE_STORE, useValue: store },
        {
          provide: NetworkStatusService,
          useValue: { online, metered: signal(false) },
        },
        { provide: AuthService, useValue: { user } },
        { provide: ProgressClient, useValue: progress },
        { provide: QuizzesClient, useValue: quizzes },
        { provide: ScenariosClient, useValue: scenarios },
        { provide: IdentityClient, useValue: identityClient },
        { provide: MeClient, useValue: me },
        {
          provide: GamificationClient,
          useValue: {
            summary: jest.fn().mockResolvedValue({
              totalXp: 1,
              coins: 2,
              level: 1,
              streak: { currentDays: 1, longestDays: 1, freezesAvailable: 0 },
            }),
          },
        },
        { provide: RewardOrchestrator, useValue: { reconcile: jest.fn() } },
        {
          provide: DownloadService,
          useValue: { getLessonBundle: jest.fn(async () => bundle) },
        },
        { provide: IdentityCacheService, useValue: identityCache },
        { provide: AppToastService, useValue: toast },
        { provide: TelemetryService, useValue: telemetry },
        { provide: I18nService, useValue: { t: (k: string) => k } },
      ],
    });
    const svc = TestBed.inject(OfflineSyncService);
    TestBed.tick();
    await settle();
    return svc;
  }

  async function settle(): Promise<void> {
    for (let i = 0; i < 20; i += 1) await Promise.resolve();
    await new Promise((r) => setTimeout(r, 0));
    for (let i = 0; i < 20; i += 1) await Promise.resolve();
  }

  afterEach(() => TestBed.resetTestingModule());

  describe('pure helpers', () => {
    it('backs off exponentially with jitter, capped', () => {
      expect(backoffDelay(1, () => 0)).toBe(1000);
      expect(backoffDelay(1, () => 1)).toBe(2000);
      expect(backoffDelay(3, () => 0)).toBe(4000);
      expect(backoffDelay(3, () => 1)).toBe(8000);
      expect(backoffDelay(50, () => 1)).toBe(5 * 60_000);
    });

    it.each([
      [0, undefined, 'retry'],
      [503, undefined, 'retry'],
      [429, 'QUIZ_ATTEMPT_COOLDOWN', 'retry'],
      [401, undefined, 'auth'],
      [402, 'payment_required', 'paywall'],
      [409, 'LESSON_ALREADY_COMPLETED', 'reconcile'],
      [409, 'QUIZ_REQUIRES_GRADING', 'rejected'],
      [400, 'INVALID_CLIENT_TIMESTAMP', 'timestamp'],
      [400, 'CLIENT_TIMESTAMP_TOO_OLD', 'timestamp'], // older API versions
      [400, 'validation.failed', 'rejected'],
      [403, undefined, 'rejected'],
      [404, undefined, 'rejected'],
    ])('classifies %s %s as %s', (status, code, kind) => {
      expect(
        classifySyncFailure(
          problem(status as number, code as string | undefined),
        ),
      ).toBe(kind);
    });
  });

  it('completes online and sends the clientTimestamp + idempotency key', async () => {
    const svc = await setup();
    progress.complete.mockResolvedValue(okResponse('l1'));
    const out = await svc.completeLesson('l1');
    expect(out.status).toBe('synced');
    const [lessonId, key, opts] = progress.complete.mock.calls[0];
    expect(lessonId).toBe('l1');
    expect(typeof key).toBe('string');
    expect(opts.clientTimestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(await store.size()).toBe(0);
    expect(svc.lastReconciled.lessonComplete()?.via).toBe('synced');
  });

  it('queues while offline and syncs exactly once when back online', async () => {
    const svc = await setup();
    online.set(false);
    TestBed.tick();
    const out = await svc.completeLesson('l1');
    expect(out.status).toBe('queued');
    expect(progress.complete).not.toHaveBeenCalled();
    expect(svc.pendingCount()).toBe(1);

    progress.complete.mockResolvedValue(okResponse('l1'));
    online.set(true);
    TestBed.tick();
    await settle();
    expect(progress.complete).toHaveBeenCalledTimes(1);
    expect(svc.pendingCount()).toBe(0);
    // No re-fire loop: further ticks don't call again.
    TestBed.tick();
    await settle();
    expect(progress.complete).toHaveBeenCalledTimes(1);
  });

  it('does not re-fire the flush in a loop on repeated failures', async () => {
    const svc = await setup();
    progress.complete.mockRejectedValue(problem(503));
    await svc.completeLesson('l1');
    TestBed.tick();
    await settle();
    expect(progress.complete).toHaveBeenCalledTimes(1);
    const [stored] = await store.list();
    expect(stored.attempts).toBe(1);
    expect(stored.nextAttemptAt).toBeGreaterThan(Date.now());
  });

  it('marks an event stuck after the max attempts and skips it automatically', async () => {
    // The boot flush fails once more (503) → max attempts reached.
    const svc = await setup([
      ev({ lessonId: 'l1', userId: 'u1', attempts: SYNC_MAX_ATTEMPTS - 1 }),
    ]);
    let [stored] = await store.list();
    expect(stored.stuck).toBe(true);
    progress.complete.mockClear();
    await svc.flush();
    expect(progress.complete).not.toHaveBeenCalled();
    // A manual "Sync now" still retries it.
    progress.complete.mockResolvedValue(okResponse('l1'));
    await svc.flush({ manual: true });
    expect(progress.complete).toHaveBeenCalledTimes(1);
    [stored] = await store.list();
    expect(stored).toBeUndefined();
  });

  it('only flushes the signed-in user’s events', async () => {
    const svc = await setup([], 'u1');
    await store.enqueue(ev({ lessonId: 'l1', userId: 'u1' }));
    await store.enqueue(ev({ lessonId: 'l2', userId: 'u2' }));
    progress.complete.mockImplementation(async (id: string) => okResponse(id));
    const res = await svc.flush();
    expect(res.synced).toBe(1);
    expect(progress.complete).toHaveBeenCalledTimes(1);
    expect(progress.complete.mock.calls[0][0]).toBe('l1');
    expect(await store.size()).toBe(1);
  });

  it('discards a different user’s queue on sign-in with a toast', async () => {
    const svc = await setup([ev({ lessonId: 'l1', userId: 'old-user' })], 'u1');
    expect(await store.size()).toBe(0);
    expect(toast.show).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'studentPlatform.sync.discardedOtherUser',
        params: { count: 1 },
      }),
    );
    expect(svc.pendingCount()).toBe(0);
  });

  it('keeps the queue on a forced sign-out and flushes when the same user returns', async () => {
    const svc = await setup([], 'u1');
    online.set(false);
    TestBed.tick();
    await svc.completeLesson('l1');
    user.set(null); // expired session → interceptor signed out
    TestBed.tick();
    await settle();
    expect(await store.size()).toBe(1);

    online.set(true);
    TestBed.tick();
    await settle();
    expect(progress.complete).not.toHaveBeenCalled(); // nobody signed in

    progress.complete.mockResolvedValue(okResponse('l1'));
    user.set({ id: 'u1' });
    TestBed.tick();
    await settle();
    expect(progress.complete).toHaveBeenCalledTimes(1);
    expect(await store.size()).toBe(0);
    expect(svc.pendingCount()).toBe(0);
  });

  it('blocks flushing on 401 until the same user signs in again', async () => {
    const svc = await setup([ev({ lessonId: 'l1', userId: 'u1' })], null);
    progress.complete.mockRejectedValue(problem(401));
    user.set({ id: 'u1' });
    TestBed.tick();
    await settle();
    expect(svc.authBlocked()).toBe(true);
    expect(await store.size()).toBe(1);
    const [stored] = await store.list();
    expect(stored.attempts).toBe(0);

    progress.complete.mockClear();
    await svc.flush();
    expect(progress.complete).not.toHaveBeenCalled();

    progress.complete.mockResolvedValue(okResponse('l1'));
    user.set(null);
    TestBed.tick();
    await settle();
    user.set({ id: 'u1' });
    TestBed.tick();
    await settle();
    expect(svc.authBlocked()).toBe(false);
    expect(await store.size()).toBe(0);
  });

  it('402 drops the event and returns a paywall outcome', async () => {
    const svc = await setup();
    progress.complete.mockRejectedValue(problem(402, 'payment_required'));
    const out = await svc.completeLesson('l1');
    expect(out.status).toBe('paywall');
    expect(await store.size()).toBe(0);
    expect(svc.paywall()?.lessonId).toBe('l1');
  });

  it.each([400, 403, 404])(
    '%s drops the event with an error toast in the background',
    async (status) => {
      const svc = await setup([ev({ lessonId: 'l1', userId: 'u1' })], null);
      progress.complete.mockRejectedValue(problem(status));
      user.set({ id: 'u1' });
      TestBed.tick();
      await settle();
      expect(await store.size()).toBe(0);
      expect(toast.show).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'studentPlatform.sync.dropped',
          kind: 'error',
        }),
      );
      expect(svc.pendingCount()).toBe(0);
    },
  );

  it('409 reconciles with the server’s original payload', async () => {
    const svc = await setup();
    progress.complete.mockRejectedValue(
      problem(
        409,
        'LESSON_ALREADY_COMPLETED',
        okResponse('l1') as unknown as Record<string, unknown>,
      ),
    );
    const out = await svc.completeLesson('l1');
    expect(out.status).toBe('conflict');
    expect(await store.size()).toBe(0);
    expect(svc.reconciled()?.response.totals.totalXp).toBe(110);
  });

  it('replays without clientTimestamp when the server rejects it as unparseable', async () => {
    // The API clamps old / future times to now (docs/16 §8); only a
    // malformed value is still a 400.
    const svc = await setup();
    progress.complete
      .mockRejectedValueOnce(problem(400, 'INVALID_CLIENT_TIMESTAMP'))
      .mockResolvedValueOnce(okResponse('l1'));
    const out = await svc.completeLesson('l1');
    expect(out.status).toBe('synced');
    expect(progress.complete.mock.calls[1][2]).toEqual({});
  });

  it('does not enqueue a second completion for the same lesson', async () => {
    const svc = await setup();
    online.set(false);
    TestBed.tick();
    await svc.completeLesson('l1');
    await svc.completeLesson('l1');
    expect(await store.size()).toBe(1);
    expect(svc.pendingCount()).toBe(1);
  });

  it('clearForUser drops only that user’s events (explicit sign-out)', async () => {
    const svc = await setup([], 'u1');
    online.set(false);
    TestBed.tick();
    await svc.completeLesson('l1');
    await store.enqueue(ev({ lessonId: 'l9', userId: 'someone' }));
    expect(await svc.clearForUser('u1')).toBe(1);
    expect(await store.size()).toBe(1);
  });

  describe('submitQuiz', () => {
    beforeAll(() => {
      // jsdom has no SubtleCrypto; the hashes need the real WebCrypto.
      const { webcrypto } = require('node:crypto');
      Object.defineProperty(globalThis, 'crypto', {
        value: webcrypto,
        configurable: true,
      });
    });

    it('grades online via QuizzesClient', async () => {
      const svc = await setup();
      quizzes.submit.mockResolvedValue({
        attemptId: 'a',
        scorePct: 100,
        passed: true,
      });
      const out = await svc.submitQuiz('l1', { q1: ['a'] });
      expect(out.status).toBe('graded');
      expect(quizzes.submit.mock.calls[0][2].clientTimestamp).toBeDefined();
    });

    it('throws terminal errors online (e.g. cooldown is retryable, 402 is not)', async () => {
      const svc = await setup();
      quizzes.submit.mockRejectedValue(problem(402));
      await expect(svc.submitQuiz('l1', { q1: ['a'] })).rejects.toBeInstanceOf(
        ProblemDetailsError,
      );
    });

    it('offline: checks locally against the bundle hashes, queues, and grades on sync', async () => {
      const svc = await setup();
      const salt = 'salt-1';
      const hashes = { q1: await quizAnswerHash(salt, 'q1', ['b']) };
      bundle = { quizAnswerHashes: { algorithm: 'sha256', salt, hashes } };
      online.set(false);
      TestBed.tick();

      const wrong = await svc.submitQuiz('l1', { q1: ['a'] });
      expect(wrong).toMatchObject({
        status: 'queued',
        localCheck: { allCorrect: false },
      });
      const right = await svc.submitQuiz('l1', { q1: ['b'] });
      expect(right).toMatchObject({
        status: 'queued',
        localCheck: { allCorrect: true },
      });
      // Best attempt replaces the older row (one per lesson).
      expect(await store.size()).toBe(1);
      const [row] = await store.list();
      expect(row.kind).toBe('quiz_attempt');

      quizzes.submit.mockResolvedValue({
        attemptId: 'x',
        scorePct: 100,
        passed: true,
      });
      online.set(true);
      TestBed.tick();
      await settle();
      expect(quizzes.submit).toHaveBeenCalledWith(
        'l1',
        { q1: ['b'] },
        expect.objectContaining({ clientTimestamp: expect.any(String) }),
      );
      expect(svc.lastReconciled.quizAttempt()?.result.passed).toBe(true);
      expect(await store.size()).toBe(0);
    });
  });

  describe('more queue kinds (docs/16 §7)', () => {
    it('plays a scenario offline, queues it with the local walk, replays it with its key', async () => {
      const svc = await setup();
      online.set(false);
      TestBed.tick();
      const out = await svc.completeScenario('l1', 's1', ['a', 'x'], {
        estimate: { xp: 30, coins: 10 },
        rubricScore: { depth: 2, outcome: 'resolved', completed: true },
      });
      expect(out.status).toBe('queued');
      expect(scenarios.complete).not.toHaveBeenCalled();
      expect(svc.pendingLessonIds().has('l1')).toBe(true);
      expect(svc.pendingEstimate()).toMatchObject({
        xp: 30,
        coins: 10,
        lessons: 1,
      });

      scenarios.complete.mockResolvedValue({
        runId: 'r1',
        completed: true,
        depth: 2,
        path: [],
      });
      online.set(true);
      TestBed.tick();
      await settle();
      expect(scenarios.complete).toHaveBeenCalledWith('s1', ['a', 'x'], {
        idempotencyKey: (out as { clientEventId: string }).clientEventId,
        clientTimestamp: expect.any(String),
      });
      expect(await store.size()).toBe(0);
      expect(svc.lastReconciled.scenarioComplete()?.lessonId).toBe('l1');
    });

    const meIdentity = (over: Record<string, unknown> = {}) => ({
      displayName: 'Ada',
      pet: null,
      equipped: {},
      color: null,
      ...over,
    });

    it('identity_equip replays LWW with tombstones', async () => {
      const svc = await setup();
      online.set(false);
      TestBed.tick();
      const now = jest.spyOn(Date, 'now');
      try {
        now.mockReturnValue(Date.UTC(2026, 11, 2, 10, 0));
        await svc.queueIdentityEquip([{ slot: 'FRAME', itemId: 'f1' }]);
        now.mockReturnValue(Date.UTC(2026, 11, 2, 10, 5));
        // A later pick for the same slot coalesces; an unequip is a tombstone.
        await svc.queueIdentityEquip([
          { slot: 'FRAME', itemId: 'f2' },
          { slot: 'BACKGROUND', itemId: null },
        ]);
      } finally {
        now.mockRestore();
      }
      const queued = await store.list();
      expect(queued).toHaveLength(1);
      expect(queued[0].kind).toBe('identity_equip');

      const canonical = meIdentity({
        equipped: { FRAME: { itemId: 'f2', spriteAssetId: 'frame:gold' } },
        stale: true,
      });
      identityClient.equip.mockResolvedValue(canonical);
      online.set(true);
      TestBed.tick();
      await settle();

      const at = Date.UTC(2026, 11, 2, 10, 5);
      expect(identityClient.equip.mock.calls).toEqual([
        [
          'FRAME',
          'f2',
          {
            clientTimestamp: new Date(at).toISOString(),
            idempotencyKey: `${queued[0].clientEventId}:FRAME:${at}`,
          },
        ],
        [
          'BACKGROUND',
          null,
          {
            clientTimestamp: new Date(at).toISOString(),
            idempotencyKey: `${queued[0].clientEventId}:BACKGROUND:${at}`,
          },
        ],
      ]);
      expect(await store.size()).toBe(0);
      // The canonical look lands in the bundle every own portrait reads.
      expect(identityCache.applyLook).toHaveBeenCalledWith(canonical);
      expect(svc.lastReconciled.identity()).toEqual(canonical);
      // A newer change on another device won: say so, once.
      expect(toast.show).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'studentPlatform.sync.identityNewer',
        }),
      );
    });

    it('replay of an unowned/deleted item drops the change with a toast', async () => {
      const svc = await setup();
      online.set(false);
      TestBed.tick();
      await svc.queueIdentityEquip([
        { slot: 'FRAME', itemId: 'gone' },
        { slot: 'BACKGROUND', itemId: 'not-mine' },
        { slot: 'EMOTE', itemId: 't1' },
      ]);
      const canonical = meIdentity({
        equipped: { EMOTE: { itemId: 't1', spriteAssetId: 'trick:spin' } },
      });
      identityClient.equip.mockImplementation(async (slot: string) => {
        if (slot === 'FRAME') throw problem(404, 'identity.item_gone');
        if (slot === 'BACKGROUND') throw problem(403, 'identity.not_owned');
        return canonical;
      });
      online.set(true);
      TestBed.tick();
      await settle();

      expect(identityClient.equip).toHaveBeenCalledTimes(3);
      // Dropped, not queued for another try.
      expect(await store.size()).toBe(0);
      expect(svc.stuckCount()).toBe(0);
      expect(toast.show).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'studentPlatform.sync.identityItemGone',
        }),
      );
      expect(identityCache.applyLook).toHaveBeenCalledWith(canonical);
      expect(telemetry.track).toHaveBeenCalledWith(
        'sync_event_dropped',
        expect.objectContaining({ kind: 'identity_equip', reason: 'http_404' }),
      );

      // A later flush never sends it again.
      await svc.flush();
      await settle();
      expect(identityClient.equip).toHaveBeenCalledTimes(3);
    });

    it('when every queued change is dropped the bundle look is re-read', async () => {
      const svc = await setup();
      online.set(false);
      TestBed.tick();
      await svc.queueIdentityEquip([{ slot: 'FRAME', itemId: 'gone' }]);
      const canonical = meIdentity();
      identityClient.equip.mockRejectedValue(
        problem(404, 'identity.item_gone'),
      );
      identityClient.get.mockResolvedValue(canonical);
      online.set(true);
      TestBed.tick();
      await settle();
      expect(await store.size()).toBe(0);
      // The offline pick was shown locally: undo it with the server's look.
      expect(identityCache.applyLook).toHaveBeenCalledWith(canonical);
      expect(svc.pendingCount()).toBe(0);
    });

    it('a transient failure keeps the whole identity_equip queued with the same keys', async () => {
      const svc = await setup();
      online.set(false);
      TestBed.tick();
      await svc.queueIdentityEquip([
        { slot: 'FRAME', itemId: 'f1' },
        { slot: 'EMOTE', itemId: 't1' },
      ]);
      identityClient.equip
        .mockResolvedValueOnce(meIdentity())
        .mockRejectedValueOnce(problem(503));
      online.set(true);
      TestBed.tick();
      await settle();
      const [queued] = await store.list();
      expect(queued?.kind).toBe('identity_equip');
      expect(queued?.attempts).toBe(1);
      expect(toast.show).not.toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'studentPlatform.sync.identityItemGone',
        }),
      );
      const keys = identityClient.equip.mock.calls.map(
        (c) => (c[2] as { idempotencyKey: string }).idempotencyKey,
      );
      identityClient.equip.mockResolvedValue(meIdentity());
      await svc.flush({ manual: true });
      await settle();
      expect(await store.size()).toBe(0);
      expect(
        identityClient.equip.mock.calls
          .slice(2)
          .map((c) => (c[2] as { idempotencyKey: string }).idempotencyKey),
      ).toEqual(keys);
      expect(keys).toHaveLength(2);
    });

    it('legacy queued avatar_* events come up clean: never sent, no toast', async () => {
      const base = { userId: 'u1', attempts: 0, clientTimestamp: 1 };
      const svc = await setup([
        {
          ...base,
          kind: 'avatar_equip',
          clientEventId: 'old-1',
          slotChanges: [{ slot: 'HAT', itemId: 'h1' }],
        },
        {
          ...base,
          kind: 'avatar_config_update',
          clientEventId: 'old-2',
          config: { hair: 1 },
        },
      ] as unknown as QueuedEvent[]);
      await svc.flush({ manual: true });
      await settle();
      expect(await store.size()).toBe(0);
      expect(identityClient.equip).not.toHaveBeenCalled();
      expect(toast.show).not.toHaveBeenCalled();
      expect(telemetry.track).toHaveBeenCalledWith('sync_event_dropped', {
        kind: 'avatar_equip',
        reason: 'unknown_kind',
        code: null,
      });
      expect(svc.stuckCount()).toBe(0);
    });

    it('queues preference updates offline (merged) and sends them as PATCH /me', async () => {
      const svc = await setup();
      online.set(false);
      TestBed.tick();
      expect(await svc.updatePreferences({ locale: 'en-US' })).toBe(false);
      await svc.updatePreferences({ timezone: 'Europe/Lisbon' });
      expect(await store.size()).toBe(1);
      me.update.mockResolvedValue({});
      online.set(true);
      TestBed.tick();
      await settle();
      expect(me.update).toHaveBeenCalledWith({
        locale: 'en-US',
        timezone: 'Europe/Lisbon',
      });
      expect(await store.size()).toBe(0);
    });

    it('reports lessons opened offline with their real time', async () => {
      const svc = await setup();
      online.set(false);
      TestBed.tick();
      await svc.markLessonSeen('l1', 'c1');
      await svc.markLessonSeen('l1', 'c1');
      expect(await store.size()).toBe(1);
      online.set(true);
      TestBed.tick();
      await settle();
      expect(telemetry.trackAt).toHaveBeenCalledWith(
        'lesson_progress_seen',
        { lessonId: 'l1', courseId: 'c1' },
        expect.any(Number),
      );
      expect(await store.size()).toBe(0);
    });

    it('a background 409 shows "already completed elsewhere"', async () => {
      const svc = await setup();
      online.set(false);
      TestBed.tick();
      await svc.completeLesson('l1', { title: 'Hooks' });
      progress.complete.mockRejectedValue(
        problem(409, 'LESSON_ALREADY_COMPLETED', okResponse('l1') as never),
      );
      online.set(true);
      TestBed.tick();
      await settle();
      expect(toast.show).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'studentPlatform.sync.completedElsewhereTitled',
          params: { title: 'Hooks' },
        }),
      );
      expect(svc.pendingCount()).toBe(0);
    });

    it('estimates only completions that will count', () => {
      const base = { userId: 'u', attempts: 0, clientTimestamp: 1 };
      expect(
        estimatePending([
          {
            ...base,
            kind: 'lesson_complete',
            clientEventId: 'a',
            lessonId: 'l1',
            estimate: { xp: 10, coins: 5 },
          },
          {
            ...base,
            kind: 'lesson_complete',
            clientEventId: 'b',
            lessonId: 'l1',
            estimate: { xp: 10, coins: 5 },
          },
          {
            ...base,
            kind: 'quiz_attempt',
            clientEventId: 'c',
            lessonId: 'l2',
            answers: {},
            localCheck: { allCorrect: false, correct: 0, total: 1 },
            estimate: { xp: 20, coins: 5 },
          },
          {
            ...base,
            kind: 'quiz_attempt',
            clientEventId: 'd',
            lessonId: 'l3',
            answers: {},
            localCheck: { allCorrect: true, correct: 1, total: 1 },
            estimate: { xp: 20, coins: 7 },
          },
          {
            ...base,
            kind: 'identity_equip',
            clientEventId: 'e',
            slotChanges: [{ slot: 'FRAME', itemId: 'f1' }],
          },
        ] as QueuedEvent[]),
      ).toEqual({ xp: 30, coins: 12, lessons: 2, lessonIds: ['l1', 'l3'] });
      expect(
        mergeSlotChanges(
          [{ slot: 'HAT', itemId: 'a' }],
          [
            { slot: 'HAT', itemId: null },
            { slot: 'GLASSES', itemId: 'p' },
          ],
        ),
      ).toEqual([
        { slot: 'HAT', itemId: null },
        { slot: 'GLASSES', itemId: 'p' },
      ]);
      // `at` stamps only the new changes; untouched slots keep theirs.
      expect(
        mergeSlotChanges(
          [
            { slot: 'HAT', itemId: 'a', at: 1 },
            { slot: 'GLASSES', itemId: 'p', at: 2 },
          ],
          [{ slot: 'HAT', itemId: null }],
          5,
        ),
      ).toEqual([
        { slot: 'HAT', itemId: null, at: 5 },
        { slot: 'GLASSES', itemId: 'p', at: 2 },
      ]);
    });
  });
});
