import {
  BadRequestException,
  HttpException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { QuizzesService } from './quizzes.service.js';
import type { ApiUser } from '../auth/auth.types.js';

const actor: ApiUser = {
  userId: 'u1',
  clerkId: 'dev-student',
  email: 's@codify.local',
  role: 'STUDENT',
  displayName: 'S',
};

const quiz = (id: string, correct: string[]) => ({
  type: 'quiz',
  attrs: {
    id,
    question: `Q ${id}?`,
    kind: correct.length > 1 ? 'multiple' : 'single',
    options: [
      { id: 'a', text: 'A' },
      { id: 'b', text: 'B' },
      { id: 'c', text: 'C' },
    ],
    correctOptionIds: correct,
    explanation: `because ${id}`,
  },
});

const uniqueViolation = () =>
  new Prisma.PrismaClientKnownRequestError('unique', {
    code: 'P2002',
    clientVersion: 'test',
  });

function docWith(...nodes: unknown[]) {
  return { type: 'doc', version: 1, content: nodes };
}

function setup(
  opts: {
    contentJson?: unknown;
    status?: 'PUBLISHED' | 'DRAFT';
    granted?: boolean;
    recentMsAgo?: number | null;
    /** The learner's earliest stored attempt (default: the one submitted). */
    firstAttemptId?: string;
    /** Idempotency records already stored, key → attempt id. */
    seenKeys?: Record<string, string>;
    /** Stored attempts by id, for replays. */
    attempts?: Record<string, { userId: string; answersJson: unknown }>;
  } = {},
) {
  const keys = new Map(Object.entries(opts.seenKeys ?? {}));
  const prisma = {
    // The transaction client is the mock itself.
    $transaction: jest.fn(
      async (fn: (tx: unknown) => unknown): Promise<unknown> => fn(prisma),
    ),
    idempotencyRecord: {
      findUnique: jest.fn(async ({ where }: { where: { key: string } }) =>
        keys.has(where.key) ? { responseHash: keys.get(where.key) } : null,
      ),
      create: jest.fn(
        async ({ data }: { data: { key: string; responseHash: string } }) => {
          keys.set(data.key, data.responseHash);
          return data;
        },
      ),
    },
    lesson: {
      findFirst: jest.fn(async () => ({
        contentJson:
          opts.contentJson ??
          docWith(quiz('q1', ['a']), quiz('q2', ['b', 'c'])),
        module: {
          course: { status: opts.status ?? 'PUBLISHED', deletedAt: null },
        },
      })),
    },
    quizAttempt: {
      // An array `orderBy` is the earliest-attempt lookup, else the cooldown.
      findFirst: jest.fn(async ({ orderBy }: { orderBy: unknown }) =>
        Array.isArray(orderBy)
          ? { id: opts.firstAttemptId ?? 'att-1' }
          : opts.recentMsAgo == null
            ? null
            : { createdAt: new Date(Date.now() - opts.recentMsAgo) },
      ),
      create: jest.fn(async () => ({ id: 'att-1' })),
      findMany: jest.fn(async () => []),
      findUnique: jest.fn(
        async ({ where }: { where: { id: string } }) =>
          opts.attempts?.[where.id] ?? null,
      ),
    },
  };
  const access = {
    resolveLessonAccess: jest.fn(async () => ({
      access:
        opts.granted === false
          ? { granted: false, reason: 'paywall', requiredPlans: [{ id: 'p' }] }
          : { granted: true, reason: 'subscription' },
      courseId: 'c1',
    })),
  };
  const progress = {
    recordCompletion: jest.fn(async () => ({
      alreadyCompleted: false,
      progress: {
        lessonId: 'l1',
        completedAt: new Date().toISOString(),
        xpAwarded: 10,
        coinsAwarded: 5,
      },
      totals: { totalXp: 10, coins: 5 },
    })),
  };
  const svc = new QuizzesService(
    prisma as never,
    access as never,
    progress as never,
  );
  return { svc, prisma, access, progress };
}

describe('QuizzesService.submit', () => {
  it('a perfect attempt passes, reveals the key, and completes with QUIZ_PERFECT', async () => {
    const { svc, prisma, progress } = setup();
    const res = await svc.submit(actor, 'l1', {
      answers: { q1: ['a'], q2: ['c', 'b'] },
    });
    expect(res).toMatchObject({
      scorePct: 100,
      passed: true,
      correctCount: 2,
      totalCount: 2,
    });
    expect(res.perQuestion[0]).toEqual({
      id: 'q1',
      correct: true,
      correctOptionIds: ['a'],
      explanation: 'because q1',
    });
    expect(prisma.quizAttempt.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ scorePct: 100, passed: true }),
      }),
    );
    expect(progress.recordCompletion).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'u1',
        lessonId: 'l1',
        // Base as LESSON_COMPLETE; the perfect bonus is ProgressService's
        // own QUIZ_PERFECT ledger row, driven by `quiz`.
        xpSource: 'LESSON_COMPLETE',
        coinSource: 'LESSON_COMPLETE',
        refType: 'quiz',
        refId: 'att-1',
        questEvent: 'quiz_pass',
        quiz: {
          scorePct: 100,
          correctCount: 2,
          totalCount: 2,
          firstAttempt: true,
        },
      }),
    );
    expect(res.completion?.alreadyCompleted).toBe(false);
  });

  it('a perfect attempt after an earlier one is not a first attempt', async () => {
    const { svc, progress } = setup({ firstAttemptId: 'att-0' });
    await svc.submit(actor, 'l1', { answers: { q1: ['a'], q2: ['b', 'c'] } });
    expect(progress.recordCompletion).toHaveBeenCalledWith(
      expect.objectContaining({
        quiz: expect.objectContaining({ scorePct: 100, firstAttempt: false }),
      }),
    );
  });

  it('a failed attempt hides the answer key and does not complete the lesson', async () => {
    const { svc, progress } = setup();
    const res = await svc.submit(actor, 'l1', {
      answers: { q1: ['b'], q2: ['b'] },
    });
    expect(res.passed).toBe(false);
    expect(res.scorePct).toBe(0);
    for (const q of res.perQuestion) {
      expect(q).toEqual({ id: q.id, correct: false });
    }
    expect(progress.recordCompletion).not.toHaveBeenCalled();
    expect(res.completion).toBeUndefined();
  });

  it('a non-perfect pass completes with the plain lesson source', async () => {
    const qs = ['q1', 'q2', 'q3', 'q4'].map((id) => quiz(id, ['a']));
    const { svc, progress } = setup({ contentJson: docWith(...qs) });
    const res = await svc.submit(actor, 'l1', {
      answers: { q1: ['a'], q2: ['a'], q3: ['a'], q4: ['b'] },
    });
    expect(res).toMatchObject({ scorePct: 75, passed: true });
    expect(progress.recordCompletion).toHaveBeenCalledWith(
      expect.objectContaining({
        xpSource: 'LESSON_COMPLETE',
        coinSource: 'LESSON_COMPLETE',
      }),
    );
  });

  it('ignores answers for unknown quizzes and options', async () => {
    const { svc, prisma } = setup();
    await svc.submit(actor, 'l1', {
      answers: {
        q1: ['a', 'zzz'],
        nope: ['a'],
        q2: 'b' as unknown as string[],
      },
    });
    const stored = (
      prisma.quizAttempt.create.mock.calls[0] as unknown as [
        { data: { answersJson: Record<string, string[]> } },
      ]
    )[0].data.answersJson;
    expect(Object.keys(stored).sort()).toEqual(['q1', 'q2']);
    expect(stored['q1']).toEqual(['a']);
  });

  it('enforces the per-lesson cooldown with 429', async () => {
    const { svc, prisma } = setup({ recentMsAgo: 500 });
    await expect(
      svc.submit(actor, 'l1', { answers: {} }),
    ).rejects.toMatchObject({
      status: 429,
    });
    expect(prisma.quizAttempt.create).not.toHaveBeenCalled();
  });

  it('paywalls a lesson the student cannot access (402)', async () => {
    const { svc } = setup({ granted: false });
    const err = await svc.submit(actor, 'l1', { answers: {} }).catch((e) => e);
    expect(err).toBeInstanceOf(HttpException);
    expect((err as HttpException).getStatus()).toBe(402);
  });

  it('404s an unpublished lesson and 400s a lesson without quiz blocks', async () => {
    await expect(
      setup({ status: 'DRAFT' }).svc.submit(actor, 'l1', { answers: {} }),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      setup({
        contentJson: docWith({
          type: 'paragraph',
          content: [{ type: 'text', text: 'hi' }],
        }),
      }).svc.submit(actor, 'l1', { answers: {} }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('clamps a future clientTimestamp to now instead of rejecting (docs/16 §8)', async () => {
    const { svc } = setup();
    const future = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    await expect(
      svc.submit(actor, 'l1', { answers: {}, clientTimestamp: future }),
    ).resolves.toMatchObject({ passed: false });
  });

  it('still rejects an unparseable clientTimestamp', async () => {
    const { svc } = setup();
    await expect(
      svc.submit(actor, 'l1', { answers: {}, clientTimestamp: 'soon' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('QuizzesService.submit with an Idempotency-Key', () => {
  const recordKey = 'quiz_attempt:u1:l1:evt-12345678';

  it('stores the key with the new attempt', async () => {
    const { svc, prisma } = setup();
    const res = await svc.submit(
      actor,
      'l1',
      { answers: { q1: ['a'], q2: ['b', 'c'] } },
      'evt-12345678',
    );
    expect(res.attemptId).toBe('att-1');
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.idempotencyRecord.create).toHaveBeenCalledWith({
      data: {
        key: recordKey,
        scope: 'quiz_attempt',
        userId: 'u1',
        responseHash: 'att-1',
      },
    });
  });

  it('a replayed key returns the original attempt, skips the cooldown and records nothing new', async () => {
    const { svc, prisma, progress } = setup({
      recentMsAgo: 100,
      seenKeys: { [recordKey]: 'att-orig' },
      attempts: {
        'att-orig': { userId: 'u1', answersJson: { q1: ['a'], q2: ['b'] } },
      },
    });
    // The replay body differs on purpose: the stored answers win.
    const res = await svc.submit(
      actor,
      'l1',
      { answers: { q1: ['a'], q2: ['b', 'c'] } },
      'evt-12345678',
    );
    expect(res).toMatchObject({
      attemptId: 'att-orig',
      scorePct: 50,
      passed: false,
    });
    expect(prisma.quizAttempt.findFirst).not.toHaveBeenCalled();
    expect(prisma.quizAttempt.create).not.toHaveBeenCalled();
    expect(progress.recordCompletion).not.toHaveBeenCalled();
  });

  it('a replay of a passing attempt re-runs the idempotent completion with the original ref', async () => {
    const { svc, progress } = setup({
      firstAttemptId: 'att-orig',
      seenKeys: { [recordKey]: 'att-orig' },
      attempts: {
        'att-orig': {
          userId: 'u1',
          answersJson: { q1: ['a'], q2: ['b', 'c'] },
        },
      },
    });
    const res = await svc.submit(actor, 'l1', { answers: {} }, 'evt-12345678');
    expect(res.passed).toBe(true);
    expect(progress.recordCompletion).toHaveBeenCalledWith(
      expect.objectContaining({
        refType: 'quiz',
        refId: 'att-orig',
        quiz: expect.objectContaining({ firstAttempt: true }),
      }),
    );
  });

  it("a key pointing at another user's attempt 404s", async () => {
    const { svc } = setup({
      seenKeys: { [recordKey]: 'att-x' },
      attempts: { 'att-x': { userId: 'someone-else', answersJson: {} } },
    });
    await expect(
      svc.submit(actor, 'l1', { answers: {} }, 'evt-12345678'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('losing a concurrent race on the key replays the winner', async () => {
    const { svc, prisma } = setup({
      attempts: {
        'att-winner': {
          userId: 'u1',
          answersJson: { q1: ['a'], q2: ['b', 'c'] },
        },
      },
    });
    // First lookup misses; the insert then hits the unique index because
    // the other request committed in between.
    prisma.$transaction.mockImplementationOnce(async () => {
      await prisma.idempotencyRecord.create({
        data: { key: recordKey, responseHash: 'att-winner' },
      });
      throw uniqueViolation();
    });
    const res = await svc.submit(
      actor,
      'l1',
      { answers: { q1: ['a'], q2: ['b', 'c'] } },
      'evt-12345678',
    );
    expect(res.attemptId).toBe('att-winner');
  });

  it('without a key, a unique violation from the insert propagates', async () => {
    const { svc, prisma } = setup();
    prisma.$transaction.mockImplementationOnce(async () => {
      throw uniqueViolation();
    });
    await expect(svc.submit(actor, 'l1', { answers: {} })).rejects.toThrow(
      'unique',
    );
  });
});

describe('QuizzesService explanations in the request locale', () => {
  it('a failed attempt explains only the questions answered right', async () => {
    const { svc } = localized();
    const res = await svc.submit(actor, 'l1', {
      answers: { q1: ['a'], q2: ['a'] },
    });
    expect(res.passed).toBe(false);
    expect(res.perQuestion).toEqual([
      { id: 'q1', correct: true, explanation: 'porque q1' },
      { id: 'q2', correct: false },
    ]);
  });

  const translatedDoc = () => {
    const doc = docWith(quiz('q1', ['a']), quiz('q2', ['b', 'c']));
    (doc.content[0] as { attrs: { explanation: string } }).attrs.explanation =
      'porque q1';
    return doc;
  };

  function localized(
    opts: { locale?: string; row?: { value: string } | null } = {},
  ) {
    const { prisma, access, progress } = setup();
    const source = docWith(quiz('q1', ['a']), quiz('q2', ['b', 'c']));
    prisma.lesson.findFirst.mockImplementation(async () => ({
      contentJson: source,
      module: {
        course: { status: 'PUBLISHED', deletedAt: null, sourceLocale: 'en-US' },
      },
    }));
    const findFirst = jest.fn(async () =>
      opts.row === undefined
        ? { value: JSON.stringify(translatedDoc()) }
        : opts.row,
    );
    (prisma as unknown as Record<string, unknown>)['contentTranslation'] = {
      findFirst,
    };
    const localizer = {
      requestLocale: jest.fn(async () => opts.locale ?? 'pt-BR'),
    };
    const svc = new QuizzesService(
      prisma as never,
      access as never,
      progress as never,
      localizer as never,
    );
    return { svc, findFirst };
  }

  const perfect = { answers: { q1: ['a'], q2: ['c', 'b'] } };

  it('a passed attempt returns the translated explanation', async () => {
    const { svc, findFirst } = localized();
    const res = await svc.submit(actor, 'l1', perfect);
    expect(res.perQuestion[0]?.explanation).toBe('porque q1');
    // Untranslated question keeps the source text.
    expect(res.perQuestion[1]?.explanation).toBe('because q2');
    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ locale: 'pt-BR', outdated: false }),
      }),
    );
  });

  it('keeps the source text in the source locale, without a lookup', async () => {
    const { svc, findFirst } = localized({ locale: 'en-US' });
    const res = await svc.submit(actor, 'l1', perfect);
    expect(res.perQuestion[0]?.explanation).toBe('because q1');
    expect(findFirst).not.toHaveBeenCalled();
  });

  it('falls back to the source when there is no usable translation', async () => {
    for (const row of [null, { value: 'not json' }]) {
      const { svc } = localized({ row });
      const res = await svc.submit(actor, 'l1', perfect);
      expect(res.perQuestion[0]?.explanation).toBe('because q1');
    }
  });

  it('a failed attempt still reveals nothing', async () => {
    const { svc, findFirst } = localized();
    const res = await svc.submit(actor, 'l1', { answers: { q1: ['b'] } });
    expect(res.passed).toBe(false);
    expect(res.perQuestion[0]).toEqual({ id: 'q1', correct: false });
    expect(findFirst).not.toHaveBeenCalled();
  });
});

describe('QuizzesService.latestPassed', () => {
  const stored = (answersJson: unknown, scorePct = 100) => ({
    id: 'att-9',
    answersJson,
    scorePct,
  });

  it('only reads a passed attempt of the caller, newest first', async () => {
    const { svc, prisma } = setup();
    prisma.quizAttempt.findFirst.mockResolvedValueOnce(null as never);
    await expect(svc.latestPassed(actor, 'l1')).resolves.toBeNull();
    expect(prisma.quizAttempt.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'u1', lessonId: 'l1', passed: true },
        orderBy: { createdAt: 'desc' },
      }),
    );
  });

  it('returns the answers, the right ones and every explanation', async () => {
    const { svc, prisma, progress } = setup();
    prisma.quizAttempt.findFirst.mockResolvedValueOnce(
      stored({ q1: ['a'], q2: ['b'] }, 75) as never,
    );
    const res = await svc.latestPassed(actor, 'l1');
    expect(res).toMatchObject({
      attemptId: 'att-9',
      scorePct: 75,
      passed: true,
      answers: { q1: ['a'], q2: ['b'] },
      perQuestion: [
        { id: 'q1', correct: true, explanation: 'because q1' },
        {
          id: 'q2',
          correct: false,
          correctOptionIds: ['b', 'c'],
          explanation: 'because q2',
        },
      ],
    });
    // Reading it back completes and pays nothing.
    expect(progress.recordCompletion).not.toHaveBeenCalled();
  });

  it('survives an edited lesson: new question open, removed parts dropped', async () => {
    const { svc, prisma } = setup({
      contentJson: docWith(quiz('q1', ['a']), quiz('q9', ['b'])),
    });
    prisma.quizAttempt.findFirst.mockResolvedValueOnce(
      stored({ q1: ['a', 'gone'], q2: ['b', 'c'] }) as never,
    );
    const res = await svc.latestPassed(actor, 'l1');
    expect(res?.answers).toEqual({ q1: ['a'] });
    expect(res?.scorePct).toBe(100);
    expect(res?.perQuestion.map((q) => [q.id, q.correct])).toEqual([
      ['q1', true],
      ['q9', false],
    ]);
  });

  it('needs the same access as the lesson', async () => {
    const { svc, prisma } = setup({ granted: false });
    prisma.quizAttempt.findFirst.mockResolvedValueOnce(
      stored({ q1: ['a'] }) as never,
    );
    await expect(svc.latestPassed(actor, 'l1')).rejects.toMatchObject({
      status: 402,
    });
  });
});
