import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  LESSON_DOC_VERSION,
  extractQuizzes,
  gradeQuiz,
  migrateLessonDoc,
  sanitizeQuizAnswers,
  stripQuizAnswers,
  type LessonDoc,
  type QuizAnswers,
} from '@codify/lesson-schema';
import { localDayStart } from '@codify/domain';
import { levelFromXp } from '@codify/ui-core';
import type { Prisma } from '@prisma/client';
import { AccessService } from '../billing/access.service.js';
import { GamificationConfigService } from '../gamification/gamification-config.service.js';
import { GamificationService } from '../gamification/gamification.service.js';
import type { RewardResult } from '../gamification/gamification.types.js';
import { QuestsService } from '../gamification/quests.service.js';
import { lockUserRow } from '../gamification/user-lock.js';
import { contentTitles } from '../leagues/learner-stats.js';
import { checkTranslatedBody } from '../lessons/lesson-content.js';
import { petGrowth, petXpSnapshot } from '../pets/pet-growth.js';
import { PetGrantsService } from '../pets/pet-grants.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { localizedExplanations } from '../quizzes/quiz-explanations.js';
import { ContentLocalizer } from '../translations/content-localizer.service.js';
import { MasteryService } from './mastery.service.js';
import { LIVE_LESSON, ensureReviewCards } from './review-cards.js';
import {
  REVIEW_QUEUE_DEFAULT,
  REVIEW_QUEUE_MAX,
  type ReviewCardView,
  type ReviewQueue,
  type ReviewResult,
} from './reviews.dto.js';
import { REVIEW_PASS_PCT, isDue, nextReview } from './reviews.logic.js';

const DEFAULT_TZ = 'UTC';

/** What a repeat of the same request needs (IdempotencyRecord.responseHash). */
interface StoredReview {
  answers: QuizAnswers;
  card: ReviewResult['card'];
  reward: RewardResult | null;
}

/**
 * Only the quiz blocks of a doc, as a doc the lesson renderer can show.
 * Without the hints: a review shows the answer right after.
 */
export function quizOnlyDoc(doc: LessonDoc): LessonDoc {
  return {
    type: 'doc',
    version: doc.version ?? LESSON_DOC_VERSION,
    ...(doc.attrs ? { attrs: doc.attrs } : {}),
    content: extractQuizzes(doc).map(({ hint: _, ...attrs }) => ({
      type: 'quiz',
      attrs,
    })),
  };
}

/**
 * Spaced-repetition reviews (docs/10 §7): the due queue and server-side
 * grading of a review. A review re-asks a completed lesson's quiz blocks,
 * graded with the quiz grader against the stored answer key; the result
 * moves the card between Leitner boxes (`reviews.logic.ts`). A pass
 * pays `earning.review` and keeps the streak (docs/07 §2, §6); a miss pays
 * nothing. Reviews are not quiz attempts, so they never change a lesson's
 * best score.
 */
@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly mastery: MasteryService,
    private readonly gamification: GamificationService,
    private readonly quests: QuestsService,
    private readonly config: GamificationConfigService,
    private readonly petGrants: PetGrantsService,
    @Optional() private readonly localizer?: ContentLocalizer,
  ) {}

  /** `GET /me/reviews`: the due cards, oldest first, with their questions. */
  async queue(
    userId: string,
    limit = REVIEW_QUEUE_DEFAULT,
    now = new Date(),
  ): Promise<ReviewQueue> {
    await ensureReviewCards(this.prisma, userId);
    const take = Math.min(Math.max(1, Math.trunc(limit)), REVIEW_QUEUE_MAX);
    const due = { userId, dueAt: { lte: now }, ...LIVE_LESSON };
    const [dueCount, next, rows] = await Promise.all([
      this.prisma.reviewCard.count({ where: due }),
      this.prisma.reviewCard.findFirst({
        where: { userId, dueAt: { gt: now }, ...LIVE_LESSON },
        orderBy: { dueAt: 'asc' },
        select: { dueAt: true },
      }),
      this.prisma.reviewCard.findMany({
        where: due,
        orderBy: [{ dueAt: 'asc' }, { lessonId: 'asc' }],
        take,
        select: {
          lessonId: true,
          box: true,
          dueAt: true,
          reviews: true,
          lapses: true,
          lesson: {
            select: {
              contentJson: true,
              module: {
                select: {
                  course: {
                    select: {
                      id: true,
                      slug: true,
                      sourceLocale: true,
                      categories: {
                        select: {
                          category: {
                            select: { id: true, slug: true, name: true },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      }),
    ]);

    const locale = (await this.localizer?.requestLocale()) ?? null;
    const lessonSource = new Map(
      rows.map((r) => [r.lessonId, r.lesson.module.course.sourceLocale]),
    );
    const courseSource = new Map(
      rows.map((r) => [
        r.lesson.module.course.id,
        r.lesson.module.course.sourceLocale,
      ]),
    );
    const categories = new Map(
      rows.flatMap((r) =>
        r.lesson.module.course.categories.map((c) => [
          c.category.id,
          c.category,
        ]),
      ),
    );
    const [lessonTitles, courseTitles, bodies, tr] = await Promise.all([
      contentTitles(this.prisma, 'LESSON', lessonSource, locale ?? ''),
      contentTitles(this.prisma, 'COURSE', courseSource, locale ?? ''),
      locale
        ? this.prisma.contentTranslation.findMany({
            where: {
              entityType: 'LESSON',
              entityId: { in: [...lessonSource.keys()] },
              locale,
              field: 'contentJson',
              outdated: false,
            },
            select: { entityId: true, value: true },
          })
        : Promise.resolve([]),
      this.localizer?.localize([
        {
          entityType: 'CATEGORY',
          items: [...categories.values()].map((c) => ({
            id: c.id,
            values: { name: c.name },
          })),
        },
      ]),
    ]);
    const bodyOf = new Map(bodies.map((b) => [b.entityId, b.value]));

    const items: ReviewCardView[] = [];
    for (const r of rows) {
      const course = r.lesson.module.course;
      // Same access rule as the lesson itself (a lapsed plan hides it).
      const { access } = await this.access.resolveLessonAccess(
        userId,
        r.lessonId,
      );
      if (!access.granted) continue;
      const source = migrateLessonDoc(
        r.lesson.contentJson as unknown as LessonDoc,
        { validate: null },
      );
      // The caller's locale when an up-to-date, structurally equal
      // translation exists (quiz and option ids are kept), else the source.
      const body = locale !== course.sourceLocale && bodyOf.get(r.lessonId);
      const translated = body ? checkTranslatedBody(source, body) : null;
      const doc = quizOnlyDoc(translated?.ok ? translated.doc : source);
      if (doc.content.length === 0) continue; // the quiz was removed
      items.push({
        lessonId: r.lessonId,
        lessonTitle: lessonTitles.get(r.lessonId) ?? null,
        courseId: course.id,
        courseSlug: course.slug,
        courseTitle: courseTitles.get(course.id) ?? null,
        topics: course.categories.map(({ category: c }) => ({
          categoryId: c.id,
          slug: c.slug,
          name: tr?.text('CATEGORY', c.id, 'name', c.name) ?? c.name,
        })),
        box: r.box,
        dueAt: r.dueAt.toISOString(),
        reviews: r.reviews,
        lapses: r.lapses,
        doc: stripQuizAnswers(doc),
        questionCount: doc.content.length,
      });
    }
    return {
      dueCount,
      nextDueAt: next?.dueAt.toISOString() ?? null,
      items,
    };
  }

  /**
   * `POST /me/reviews/:lessonId`: grade a due card server-side and move it
   * between boxes. 404 `review.not_found` (no card / lesson gone), 409
   * `review.not_due` (not due yet, or a concurrent review won), 402 when
   * the lesson is no longer accessible, 400 `NO_QUIZ` when its quiz was
   * removed. The same `idempotencyKey` again (a lost response, a double
   * send) returns the first answer with its reward.
   */
  async submit(
    userId: string,
    lessonId: string,
    answers: Record<string, unknown>,
    now = new Date(),
    idempotencyKey?: string,
  ): Promise<ReviewResult> {
    await ensureReviewCards(this.prisma, userId);
    const card = await this.prisma.reviewCard.findFirst({
      where: { userId, lessonId, ...LIVE_LESSON },
      select: {
        id: true,
        box: true,
        dueAt: true,
        reviews: true,
        lapses: true,
        lesson: {
          select: {
            contentJson: true,
            module: { select: { courseId: true } },
          },
        },
      },
    });
    if (!card)
      throw new NotFoundException({
        code: 'review.not_found',
        message: 'Nothing to review for this lesson',
      });
    const recordKey = idempotencyKey
      ? `review:${userId}:${lessonId}:${idempotencyKey}`
      : null;
    const seen = await this.seen(recordKey);
    if (seen) return this.view(userId, lessonId, card, seen, now);
    if (!isDue(card.dueAt, now))
      throw new ConflictException({
        code: 'review.not_due',
        message: 'This review is not due yet',
        dueAt: card.dueAt.toISOString(),
      });
    const { access } = await this.access.resolveLessonAccess(userId, lessonId);
    if (!access.granted)
      throw new HttpException(
        {
          statusCode: 402,
          message: 'Subscription required',
          reason: access.reason,
          requiredPlans: access.requiredPlans ?? [],
        },
        402,
      );
    const doc = migrateLessonDoc(
      card.lesson.contentJson as unknown as LessonDoc,
      { validate: null },
    );
    if (extractQuizzes(doc).length === 0)
      throw new BadRequestException({
        code: 'NO_QUIZ',
        message: 'This lesson has no quiz to review',
      });

    const clean = sanitizeQuizAnswers(doc, answers);
    const grade = gradeQuiz(doc, clean, { passThresholdPct: REVIEW_PASS_PCT });
    const next = nextReview(card, grade.scorePct, now);
    const owner: { tx?: Prisma.TransactionClient } = {};
    // The card and its reward together: once the card has moved it is no
    // longer due, so a reward lost in between could never be paid.
    const done = await this.prisma.$transaction(async (tx) => {
      owner.tx = tx;
      // First, so two reviews at once cannot both take the last paid place.
      await lockUserRow(tx, userId);
      // Optimistic: only the review that still sees the card as it was wins.
      const { count } = await tx.reviewCard.updateMany({
        where: { id: card.id, reviews: card.reviews, dueAt: card.dueAt },
        data: {
          box: next.box,
          dueAt: next.dueAt,
          reviews: next.reviews,
          lapses: next.lapses,
          lastResult: next.passed,
          lastReviewedAt: now,
        },
      });
      if (count === 0) return null;
      const stored: StoredReview = {
        answers: clean,
        card: {
          previousBox: card.box,
          box: next.box,
          dueAt: next.dueAt.toISOString(),
          reviews: next.reviews,
          lapses: next.lapses,
        },
        reward: next.passed
          ? await this.pay(
              tx,
              userId,
              lessonId,
              `review:${card.id}:${next.reviews}`,
              now,
            )
          : null,
      };
      if (recordKey)
        await tx.idempotencyRecord.create({
          data: {
            key: recordKey,
            scope: 'review',
            userId,
            responseHash: JSON.stringify(stored),
          },
        });
      return stored;
    });
    if (!done) {
      // The same request sent twice at once: the other one did the work.
      const twin = await this.seen(recordKey);
      if (twin) return this.view(userId, lessonId, card, twin, now);
      throw new ConflictException({
        code: 'review.not_due',
        message: 'This review was just submitted',
      });
    }
    if (owner.tx) await this.petGrants.flush(owner.tx);
    return this.view(userId, lessonId, card, done, now);
  }

  /** The stored outcome of an earlier request with the same key. */
  private async seen(recordKey: string | null): Promise<StoredReview | null> {
    if (!recordKey) return null;
    const row = await this.prisma.idempotencyRecord.findUnique({
      where: { key: recordKey },
      select: { responseHash: true },
    });
    return row?.responseHash
      ? (JSON.parse(row.responseHash) as StoredReview)
      : null;
  }

  /**
   * Pay a passed review (docs/07 §2): flat, up to the day's limit. Past it
   * the grant is 0 XP, and the review still counts as studying today.
   * The caller holds the user's row lock.
   */
  private async pay(
    tx: Prisma.TransactionClient,
    userId: string,
    lessonId: string,
    idempotencyKey: string,
    now: Date,
  ): Promise<RewardResult> {
    const [rule, user, petsBefore] = await Promise.all([
      this.config.get('earning.review', tx),
      tx.user.findUniqueOrThrow({
        where: { id: userId },
        select: { timezone: true },
      }),
      petXpSnapshot(tx, userId),
    ]);
    const paidToday = await tx.xpEvent.count({
      where: {
        userId,
        source: 'REVIEW',
        createdAt: { gte: localDayStart(now, user.timezone || DEFAULT_TZ) },
      },
    });
    const pays = paidToday < rule.dailyCap;
    const reward = await this.gamification.grantReward(
      {
        userId,
        baseXp: pays ? rule.xp : 0,
        baseCoins: pays ? rule.coins : 0,
        xpSource: 'REVIEW',
        coinSource: 'REVIEW',
        refType: 'review',
        refId: lessonId,
        idempotencyKey,
        lessonId,
        countsForStreak: true,
        flat: true,
      },
      tx,
    );
    reward.questsCompleted = await this.quests.onEvent(tx, userId, {
      type: 'review_pass',
      xpEarned: reward.xp,
      streakAdvanced: reward.streak?.extended ?? false,
      repeat: true, // never a lesson for the lesson quests
    });
    if (petsBefore.length > 0) {
      const [after, stageXp] = await Promise.all([
        petXpSnapshot(tx, userId),
        this.config.get('pets.stageXp', tx),
      ]);
      reward.petGrowth = petGrowth(petsBefore, after, stageXp);
    }
    return reward;
  }

  /** The response, from what was stored and how things are now. */
  private async view(
    userId: string,
    lessonId: string,
    card: { lesson: { contentJson: unknown; module: { courseId: string } } },
    done: StoredReview,
    now: Date,
  ): Promise<ReviewResult> {
    const doc = migrateLessonDoc(card.lesson.contentJson as LessonDoc, {
      validate: null,
    });
    const grade = gradeQuiz(doc, done.answers, {
      passThresholdPct: REVIEW_PASS_PCT,
    });
    const [explanations, view, dueCount, user, tr] = await Promise.all([
      localizedExplanations(this.prisma, this.localizer, lessonId),
      this.mastery.forUser(userId, now),
      this.prisma.reviewCard.count({
        where: { userId, dueAt: { lte: now }, ...LIVE_LESSON },
      }),
      done.reward
        ? this.prisma.user.findUniqueOrThrow({
            where: { id: userId },
            select: { totalXp: true, coins: true },
          })
        : null,
      this.localizer?.localize([
        {
          entityType: 'QUEST',
          items: (done.reward?.questsCompleted ?? []).flatMap((q) =>
            q.templateId
              ? [{ id: q.templateId, values: { title: q.title } }]
              : [],
          ),
        },
      ]),
    ]);
    // The quest's own reward came after the review's: the totals of now.
    const reward =
      done.reward && user
        ? {
            ...done.reward,
            totals: { ...user, level: levelFromXp(user.totalXp) },
            questsCompleted: (done.reward.questsCompleted ?? []).map((q) => ({
              ...q,
              title: q.templateId
                ? (tr?.text('QUEST', q.templateId, 'title', q.title) ?? q.title)
                : q.title,
            })),
          }
        : null;
    const courseId = card.lesson.module.courseId;
    return {
      lessonId,
      scorePct: grade.scorePct,
      passed: grade.passed,
      correctCount: grade.correctCount,
      totalCount: grade.totalCount,
      passThresholdPct: REVIEW_PASS_PCT,
      answers: done.answers,
      perQuestion: grade.perQuestion.map((q) => ({
        id: q.id,
        correct: q.correct,
        correctOptionIds: q.correctOptionIds,
        explanation: explanations.get(q.id) ?? q.explanation,
      })),
      card: done.card,
      topics: view.topics
        .filter((t) => t.courses.some((c) => c.courseId === courseId))
        .map((t) => ({
          categoryId: t.categoryId,
          slug: t.slug,
          name: t.name,
          mastery: t.mastery,
        })),
      dueCount,
      reward,
    };
  }
}
