import {
  BadRequestException,
  ConflictException,
  HttpException,
  NotFoundException,
} from '@nestjs/common';
import { ReviewsService, quizOnlyDoc } from './reviews.service.js';

const DAY = 24 * 60 * 60 * 1000;
const now = new Date('2026-11-08T12:00:00Z');

const quiz = (id: string, correct: string) => ({
  type: 'quiz',
  attrs: {
    id,
    question: `Question ${id}?`,
    kind: 'single',
    options: [
      { id: 'a', text: 'A' },
      { id: 'b', text: 'B' },
    ],
    correctOptionIds: [correct],
    explanation: `Because ${correct}`,
  },
});
const lessonDoc = {
  type: 'doc',
  version: 1,
  content: [
    { type: 'paragraph', content: [{ type: 'text', text: 'Intro' }] },
    quiz('q1', 'a'),
    quiz('q2', 'b'),
  ],
};

const course = {
  id: 'c1',
  slug: 'js',
  sourceLocale: 'pt-BR',
  categories: [{ category: { id: 'cat1', slug: 'web', name: 'Web' } }],
};

function setup(
  opts: {
    card?: unknown;
    granted?: boolean;
    locale?: string;
    translation?: unknown;
    paidToday?: number;
  } = {},
) {
  const card =
    opts.card === undefined
      ? {
          id: 'card1',
          lessonId: 'l1',
          box: 2,
          dueAt: new Date(now.getTime() - DAY),
          reviews: 1,
          lapses: 0,
          lesson: {
            contentJson: lessonDoc,
            module: { courseId: 'c1', course },
          },
        }
      : opts.card;
  const records = new Map<string, string>();
  const prisma = {
    $queryRaw: jest.fn(async () => []),
    reviewCard: {
      createMany: jest.fn(),
      count: jest.fn(async () => 3),
      findFirst: jest.fn(async (args: { where: { dueAt?: unknown } }) =>
        args.where.dueAt ? { dueAt: new Date(now.getTime() + DAY) } : card,
      ),
      findMany: jest.fn(async () => (card ? [card] : [])),
      updateMany: jest.fn(async () => ({ count: 1 })),
    },
    user: {
      findUniqueOrThrow: jest.fn(async () => ({
        timezone: 'America/Sao_Paulo',
        totalXp: 105,
        coins: 20,
      })),
    },
    xpEvent: { count: jest.fn(async () => opts.paidToday ?? 0) },
    petInstance: { findMany: jest.fn(async () => []) },
    idempotencyRecord: {
      findUnique: jest.fn(async ({ where }: { where: { key: string } }) =>
        records.has(where.key)
          ? { responseHash: records.get(where.key) }
          : null,
      ),
      create: jest.fn(
        async ({ data }: { data: { key: string; responseHash: string } }) => {
          records.set(data.key, data.responseHash);
        },
      ),
    },
    $transaction: jest.fn(async (run: (tx: unknown) => unknown) => run(prisma)),
    lesson: {
      findFirst: jest.fn(async () => ({
        contentJson: lessonDoc,
        module: { course },
      })),
    },
    contentTranslation: {
      findFirst: jest.fn(async () =>
        opts.translation ? { value: JSON.stringify(opts.translation) } : null,
      ),
      findMany: jest.fn(async (args: { where: { field: unknown } }) =>
        args.where.field === 'contentJson'
          ? opts.translation
            ? [{ entityId: 'l1', value: JSON.stringify(opts.translation) }]
            : []
          : [
              { entityId: 'l1', locale: 'pt-BR', value: 'Lição' },
              { entityId: 'c1', locale: 'pt-BR', value: 'Curso' },
            ],
      ),
    },
  };
  const access = {
    resolveLessonAccess: jest.fn(async () => ({
      access: { granted: opts.granted ?? true, reason: 'plan_required' },
      courseId: 'c1',
    })),
  };
  const mastery = {
    forUser: jest.fn(async () => ({
      topics: [
        {
          categoryId: 'cat1',
          slug: 'web',
          name: 'Web',
          mastery: 'SILVER',
          courses: [{ courseId: 'c1' }],
        },
        {
          categoryId: 'cat2',
          slug: 'data',
          name: 'Data',
          mastery: 'GOLD',
          courses: [{ courseId: 'c9' }],
        },
      ],
      totals: {},
      reviewsDue: 2,
    })),
  };
  const localizer = {
    requestLocale: jest.fn(async () => opts.locale ?? 'pt-BR'),
    localize: jest.fn(async () => ({
      text: (_t: string, _id: string, _f: string, fallback: string) =>
        `${fallback}*`,
    })),
  };
  const gamification = {
    grantReward: jest.fn(async (p: { baseXp: number; baseCoins: number }) => ({
      xp: p.baseXp,
      coins: p.baseCoins,
      totals: { totalXp: 0, coins: 0, level: 1 },
      streak: { currentDays: 1, extended: true },
    })),
  };
  const quests = { onEvent: jest.fn(async () => []) };
  const config = {
    get: jest.fn(async () => ({ xp: 5, coins: 0, dailyCap: 5 })),
  };
  const petGrants = { flush: jest.fn(async () => undefined) };
  const svc = new ReviewsService(
    prisma as never,
    access as never,
    mastery as never,
    gamification as never,
    quests as never,
    config as never,
    petGrants as never,
    localizer as never,
  );
  return { svc, prisma, access, mastery, gamification, quests, petGrants };
}

describe('quizOnlyDoc', () => {
  it('keeps only the quiz blocks', () => {
    const doc = quizOnlyDoc(lessonDoc as never);
    expect(doc.content.map((b) => b.type)).toEqual(['quiz', 'quiz']);
    expect(doc.version).toBe(1);
  });

  it('drops the hints: the answer is shown right after', () => {
    const quiz = lessonDoc.content.find((b) => b.type === 'quiz') as {
      attrs: Record<string, unknown>;
    };
    const doc = quizOnlyDoc({
      type: 'doc',
      version: 1,
      content: [{ type: 'quiz', attrs: { ...quiz.attrs, hint: 'Think.' } }],
    } as never);
    expect(JSON.stringify(doc)).not.toContain('Think.');
  });
});

describe('ReviewsService.queue (docs/10 §7)', () => {
  it('returns due cards with stripped questions and titles', async () => {
    const { svc, prisma } = setup();
    const q = await svc.queue('u1', 5, now);
    expect(prisma.$queryRaw).toHaveBeenCalled(); // lazy card creation
    expect(prisma.reviewCard.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          userId: 'u1',
          dueAt: { lte: now },
        }),
        orderBy: [{ dueAt: 'asc' }, { lessonId: 'asc' }],
        take: 5,
      }),
    );
    expect(q.dueCount).toBe(3);
    expect(q.nextDueAt).toBe(new Date(now.getTime() + DAY).toISOString());
    expect(q.items).toHaveLength(1);
    const item = q.items[0];
    expect(item).toEqual(
      expect.objectContaining({
        lessonId: 'l1',
        lessonTitle: 'Lição',
        courseTitle: 'Curso',
        courseSlug: 'js',
        box: 2,
        questionCount: 2,
        topics: [{ categoryId: 'cat1', slug: 'web', name: 'Web*' }],
      }),
    );
    // The answer key never leaves the server.
    expect(JSON.stringify(item.doc)).not.toContain('correctOptionIds');
    expect(JSON.stringify(item.doc)).not.toContain('Because');
    expect(item.doc.content).toHaveLength(2);
  });

  it('serves an up-to-date translation of the questions', async () => {
    const translated = JSON.parse(JSON.stringify(lessonDoc));
    translated.content[1].attrs.question = 'Pergunta traduzida?';
    const { svc } = setup({ locale: 'en-US', translation: translated });
    const q = await svc.queue('u1', 10, now);
    expect(JSON.stringify(q.items[0].doc)).toContain('Pergunta traduzida?');
  });

  it('skips cards the learner can no longer open, or without a quiz', async () => {
    expect((await setup({ granted: false }).svc.queue('u1')).items).toEqual([]);
    const noQuiz = setup({
      card: {
        id: 'card1',
        lessonId: 'l1',
        box: 1,
        dueAt: now,
        reviews: 0,
        lapses: 0,
        lesson: {
          contentJson: { type: 'doc', version: 1, content: [] },
          module: { courseId: 'c1', course },
        },
      },
    });
    expect((await noQuiz.svc.queue('u1', 10, now)).items).toEqual([]);
  });

  it('clamps the page size', async () => {
    const { svc, prisma } = setup();
    await svc.queue('u1', 500, now);
    expect(prisma.reviewCard.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 20 }),
    );
  });
});

describe('ReviewsService.submit', () => {
  it('grades server-side; a pass moves the card up a box', async () => {
    const { svc, prisma } = setup();
    const res = await svc.submit('u1', 'l1', { q1: ['a'], q2: ['b'] }, now);
    expect(prisma.reviewCard.updateMany).toHaveBeenCalledWith({
      where: { id: 'card1', reviews: 1, dueAt: new Date(now.getTime() - DAY) },
      data: {
        box: 3,
        dueAt: new Date(now.getTime() + 7 * DAY),
        reviews: 2,
        lapses: 0,
        lastResult: true,
        lastReviewedAt: now,
      },
    });
    expect(res).toEqual(
      expect.objectContaining({
        lessonId: 'l1',
        scorePct: 100,
        passed: true,
        passThresholdPct: 70,
        dueCount: 3,
        card: {
          previousBox: 2,
          box: 3,
          dueAt: new Date(now.getTime() + 7 * DAY).toISOString(),
          reviews: 2,
          lapses: 0,
        },
        // Only the topics of this lesson's course.
        topics: [
          { categoryId: 'cat1', slug: 'web', name: 'Web', mastery: 'SILVER' },
        ],
      }),
    );
    expect(res.perQuestion[0]).toEqual({
      id: 'q1',
      correct: true,
      correctOptionIds: ['a'],
      explanation: 'Because a',
    });
  });

  it('a miss drops the card to box 1 for tomorrow and counts a lapse', async () => {
    const { svc, prisma } = setup();
    const res = await svc.submit('u1', 'l1', { q1: ['a'], q2: ['a'] }, now);
    expect(res.passed).toBe(false);
    expect(res.scorePct).toBe(50);
    expect(res.card).toEqual(
      expect.objectContaining({ box: 1, lapses: 1, previousBox: 2 }),
    );
    expect(prisma.reviewCard.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          box: 1,
          dueAt: new Date(now.getTime() + DAY),
          lastResult: false,
        }),
      }),
    );
  });

  it('refuses a card that does not exist or is not due', async () => {
    await expect(
      setup({ card: null }).svc.submit('u1', 'l1', {}, now),
    ).rejects.toBeInstanceOf(NotFoundException);
    const early = setup({
      card: {
        id: 'card1',
        box: 1,
        dueAt: new Date(now.getTime() + DAY),
        reviews: 0,
        lapses: 0,
        lesson: { contentJson: lessonDoc, module: { courseId: 'c1' } },
      },
    });
    const err = await early.svc.submit('u1', 'l1', {}, now).catch((e) => e);
    expect(err).toBeInstanceOf(ConflictException);
    expect((err as ConflictException).getResponse()).toEqual(
      expect.objectContaining({ code: 'review.not_due' }),
    );
    expect(early.prisma.reviewCard.updateMany).not.toHaveBeenCalled();
  });

  it('loses a race to a concurrent review with 409', async () => {
    const { svc, prisma, mastery } = setup();
    prisma.reviewCard.updateMany.mockResolvedValueOnce({ count: 0 });
    await expect(
      svc.submit('u1', 'l1', { q1: ['a'] }, now),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(mastery.forUser).not.toHaveBeenCalled();
  });

  it('402s without access and 400s when the quiz is gone', async () => {
    const err = await setup({ granted: false })
      .svc.submit('u1', 'l1', {}, now)
      .catch((e) => e);
    expect(err).toBeInstanceOf(HttpException);
    expect((err as HttpException).getStatus()).toBe(402);
    const noQuiz = setup({
      card: {
        id: 'card1',
        box: 1,
        dueAt: now,
        reviews: 0,
        lapses: 0,
        lesson: {
          contentJson: { type: 'doc', version: 1, content: [] },
          module: { courseId: 'c1' },
        },
      },
    });
    await expect(noQuiz.svc.submit('u1', 'l1', {}, now)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});

describe('ReviewsService.submit — the reward (docs/07 §2)', () => {
  const right = { q1: ['a'], q2: ['b'] };

  it('a pass pays flat XP, keeps the streak and never counts as a lesson', async () => {
    const { svc, prisma, gamification, quests, petGrants } = setup();
    const res = await svc.submit('u1', 'l1', right, now);
    expect(gamification.grantReward).toHaveBeenCalledWith(
      expect.objectContaining({
        baseXp: 5,
        baseCoins: 0,
        xpSource: 'REVIEW',
        coinSource: 'REVIEW',
        idempotencyKey: 'review:card1:2',
        countsForStreak: true,
        flat: true,
      }),
      prisma,
    );
    expect(quests.onEvent).toHaveBeenCalledWith(prisma, 'u1', {
      type: 'review_pass',
      xpEarned: 5,
      streakAdvanced: true,
      repeat: true,
    });
    // The learner's own day: midnight in São Paulo.
    expect(prisma.xpEvent.count).toHaveBeenCalledWith({
      where: {
        userId: 'u1',
        source: 'REVIEW',
        createdAt: { gte: new Date('2026-11-08T03:00:00Z') },
      },
    });
    expect(petGrants.flush).toHaveBeenCalledWith(prisma);
    expect(res.reward).toEqual(
      expect.objectContaining({
        xp: 5,
        totals: expect.objectContaining({ totalXp: 105, coins: 20 }),
      }),
    );
  });

  it('past the daily limit it pays 0 and still counts as studying', async () => {
    const { svc, gamification } = setup({ paidToday: 5 });
    const res = await svc.submit('u1', 'l1', right, now);
    expect(gamification.grantReward).toHaveBeenCalledWith(
      expect.objectContaining({ baseXp: 0, countsForStreak: true }),
      expect.anything(),
    );
    expect(res.passed).toBe(true);
    expect(res.reward?.xp).toBe(0);
  });

  it('explains the answers in the language of the learner', async () => {
    const translated = JSON.parse(JSON.stringify(lessonDoc));
    translated.content[1].attrs.explanation = 'Because it is A';
    const { svc } = setup({ locale: 'en-US', translation: translated });
    const res = await svc.submit('u1', 'l1', right, now);
    expect(res.perQuestion[0].explanation).toBe('Because it is A');
  });

  it('a miss pays nothing and moves no quest', async () => {
    const { svc, gamification, quests } = setup();
    const res = await svc.submit('u1', 'l1', { q1: ['a'], q2: ['a'] }, now);
    expect(res.reward).toBeNull();
    expect(gamification.grantReward).not.toHaveBeenCalled();
    expect(quests.onEvent).not.toHaveBeenCalled();
  });

  it('the same key again gets the first answer; another key gets 409', async () => {
    const { svc, prisma, gamification } = setup();
    const first = await svc.submit('u1', 'l1', right, now, 'key-12345');
    // The card has moved on, and the learner changed an answer meanwhile.
    prisma.reviewCard.updateMany.mockResolvedValue({ count: 0 });
    const again = await svc.submit(
      'u1',
      'l1',
      { q1: ['b'], q2: ['b'] },
      now,
      'key-12345',
    );
    expect(again).toEqual(first);
    expect(gamification.grantReward).toHaveBeenCalledTimes(1);
    await expect(
      svc.submit('u1', 'l1', right, now, 'key-67890'),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('sent twice at once: the loser returns the answer of the winner', async () => {
    const { svc, prisma, gamification } = setup();
    const first = await svc.submit('u1', 'l1', right, now, 'key-12345');
    prisma.idempotencyRecord.findUnique.mockResolvedValueOnce(null);
    prisma.reviewCard.updateMany.mockResolvedValueOnce({ count: 0 });
    const twin = await svc.submit('u1', 'l1', right, now, 'key-12345');
    expect(twin).toEqual(first);
    expect(gamification.grantReward).toHaveBeenCalledTimes(1);
  });
});
