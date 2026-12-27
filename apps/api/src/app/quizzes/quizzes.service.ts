import {
  BadRequestException,
  HttpException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { isUniqueViolation } from '../prisma/prisma-errors.js';
import {
  DEFAULT_QUIZ_PASS_PCT,
  extractQuizzes,
  gradeQuiz,
  migrateLessonDoc,
  sanitizeQuizAnswers,
  type LessonDoc,
  type QuizQuestionResult,
} from '@codify/lesson-schema';
import { PrismaService } from '../prisma/prisma.service.js';
import { ContentLocalizer } from '../translations/content-localizer.service.js';
import { checkTranslatedBody } from '../lessons/lesson-content.js';
import { AccessService } from '../billing/access.service.js';
import {
  ProgressService,
  validateClientTimestamp,
} from '../progress/progress.service.js';
import type { ApiUser } from '../auth/auth.types.js';
import type {
  PassedQuizAttemptResponse,
  QuizAttemptResponse,
  QuizAttemptSummary,
  QuizQuestionFeedback,
  SubmitQuizAttemptDto,
} from './quizzes.dto.js';

/** One graded attempt per lesson per student every few seconds. */
export const QUIZ_ATTEMPT_COOLDOWN_MS = 3000;

/** Feedback of a passed quiz: nothing left to give away. */
function openFeedback(
  q: QuizQuestionResult,
  translated: ReadonlyMap<string, string> | null,
): QuizQuestionFeedback {
  return {
    id: q.id,
    correct: q.correct,
    correctOptionIds: q.correctOptionIds,
    explanation: translated?.get(q.id) ?? q.explanation,
  };
}

/**
 * Server-authoritative quiz grading (docs/06 §quiz, docs/16 §8). The stored
 * lesson doc carries the answer key; students only ever receive a stripped
 * copy. A passing attempt completes the lesson through
 * ProgressService.recordCompletion, so the reward is paid exactly once no
 * matter how many attempts pass or which device syncs first.
 */
@Injectable()
export class QuizzesService {
  private readonly logger = new Logger(QuizzesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly progress: ProgressService,
    @Optional() private readonly localizer?: ContentLocalizer,
  ) {}

  async submit(
    actor: ApiUser,
    lessonId: string,
    body: SubmitQuizAttemptDto,
    idempotencyKey?: string,
  ): Promise<QuizAttemptResponse> {
    // Too old / future times are clamped to now and logged (docs/16 §8).
    const clientTimestamp = validateClientTimestamp(
      body.clientTimestamp,
      Date.now(),
      (msg) =>
        this.logger.warn(`${msg} (user=${actor.userId}, lesson=${lessonId})`),
    );
    const doc = await this.loadGradableDoc(actor, lessonId);

    // A replayed key (offline-queue retry, flaky network) returns the
    // original attempt instead of recording a new one — and skips the
    // cooldown, since it is the same attempt.
    const recordKey = idempotencyKey
      ? `quiz_attempt:${actor.userId}:${lessonId}:${idempotencyKey}`
      : null;
    if (recordKey) {
      const seen = await this.prisma.idempotencyRecord.findUnique({
        where: { key: recordKey },
        select: { responseHash: true },
      });
      if (seen?.responseHash) {
        return this.replay(
          actor,
          lessonId,
          doc,
          seen.responseHash,
          clientTimestamp,
        );
      }
    }

    const recent = await this.prisma.quizAttempt.findFirst({
      where: { userId: actor.userId, lessonId },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });
    if (
      recent &&
      Date.now() - recent.createdAt.getTime() < QUIZ_ATTEMPT_COOLDOWN_MS
    ) {
      throw new HttpException(
        {
          statusCode: 429,
          code: 'QUIZ_ATTEMPT_COOLDOWN',
          message: 'Wait a few seconds between quiz attempts',
        },
        429,
      );
    }

    const answers = sanitizeQuizAnswers(doc, body.answers);
    const grade = gradeQuiz(doc, answers, {
      passThresholdPct: DEFAULT_QUIZ_PASS_PCT,
    });

    let attempt: { id: string };
    try {
      attempt = await this.prisma.$transaction(async (tx) => {
        const created = await tx.quizAttempt.create({
          data: {
            userId: actor.userId,
            lessonId,
            answersJson: answers as Prisma.InputJsonValue,
            scorePct: grade.scorePct,
            passed: grade.passed,
          },
          select: { id: true },
        });
        if (recordKey) {
          // Stored with the attempt so the key only "exists" once the
          // attempt does; responseHash carries the attempt id for replays.
          await tx.idempotencyRecord.create({
            data: {
              key: recordKey,
              scope: 'quiz_attempt',
              userId: actor.userId,
              responseHash: created.id,
            },
          });
        }
        return created;
      });
    } catch (err) {
      // A concurrent request with the same key won the race.
      if (recordKey && isUniqueViolation(err)) {
        const seen = await this.prisma.idempotencyRecord.findUnique({
          where: { key: recordKey },
          select: { responseHash: true },
        });
        if (seen?.responseHash) {
          return this.replay(
            actor,
            lessonId,
            doc,
            seen.responseHash,
            clientTimestamp,
          );
        }
      }
      throw err;
    }

    return this.respond(actor, lessonId, attempt.id, grade, clientTimestamp);
  }

  /** Rebuild the response for an already-recorded attempt (deterministic regrade). */
  private async replay(
    actor: ApiUser,
    lessonId: string,
    doc: LessonDoc,
    attemptId: string,
    clientTimestamp: string | null,
  ): Promise<QuizAttemptResponse> {
    const attempt = await this.prisma.quizAttempt.findUnique({
      where: { id: attemptId },
      select: { answersJson: true, userId: true },
    });
    if (!attempt || attempt.userId !== actor.userId) {
      throw new NotFoundException('Quiz attempt not found');
    }
    const grade = gradeQuiz(
      doc,
      sanitizeQuizAnswers(doc, attempt.answersJson as Record<string, unknown>),
      { passThresholdPct: DEFAULT_QUIZ_PASS_PCT },
    );
    // recordCompletion is idempotent: a replay reports alreadyCompleted, and
    // completes the lesson now if the original request died before it did.
    return this.respond(actor, lessonId, attemptId, grade, clientTimestamp);
  }

  private async respond(
    actor: ApiUser,
    lessonId: string,
    attemptId: string,
    grade: ReturnType<typeof gradeQuiz>,
    clientTimestamp: string | null,
  ): Promise<QuizAttemptResponse> {
    // Grading runs on the source body; the explanations a passed attempt
    // reveals should read in the learner's language, like the lesson did. A
    // failed attempt explains only what was answered right: the missed
    // questions stay open, so their explanation would give the answer away.
    const translated = grade.perQuestion.some((q) => grade.passed || q.correct)
      ? await this.localizedExplanations(lessonId)
      : null;
    const response: QuizAttemptResponse = {
      attemptId,
      scorePct: grade.scorePct,
      passed: grade.passed,
      correctCount: grade.correctCount,
      totalCount: grade.totalCount,
      passThresholdPct: DEFAULT_QUIZ_PASS_PCT,
      perQuestion: grade.perQuestion.map((q) =>
        grade.passed
          ? openFeedback(q, translated)
          : {
              id: q.id,
              correct: q.correct,
              ...(q.correct
                ? { explanation: translated?.get(q.id) ?? q.explanation }
                : {}),
            },
      ),
    };

    if (grade.passed) {
      // The completion pays the QUIZ base as LESSON_COMPLETE; a perfect
      // first attempt (+10/+5) and the per-question bonus are their own ledger rows
      // (QUIZ_PERFECT / quiz_questions), see ProgressService.
      response.completion = await this.progress.recordCompletion({
        userId: actor.userId,
        lessonId,
        xpSource: 'LESSON_COMPLETE',
        coinSource: 'LESSON_COMPLETE',
        refType: 'quiz',
        refId: attemptId,
        questEvent: 'quiz_pass',
        clientTimestamp,
        quiz: {
          scorePct: grade.scorePct,
          correctCount: grade.correctCount,
          totalCount: grade.totalCount,
          firstAttempt: await this.isFirstAttempt(actor, lessonId, attemptId),
        },
      });
    }
    return response;
  }

  /**
   * Whether this is the learner's earliest attempt at the lesson. Asked of
   * the stored rows, so a replayed first attempt still counts as the first.
   */
  private async isFirstAttempt(
    actor: ApiUser,
    lessonId: string,
    attemptId: string,
  ): Promise<boolean> {
    const first = await this.prisma.quizAttempt.findFirst({
      where: { userId: actor.userId, lessonId },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: { id: true },
    });
    return first?.id === attemptId;
  }

  /**
   * The latest passed attempt, explained. Only a pass may be read back with
   * the answer key: a failed one would give it away. The stored answers are
   * graded against today's lesson, because an author may have edited it: a
   * question added since is unanswered, a removed one is left out. The score
   * stays the one the learner got.
   */
  async latestPassed(
    actor: ApiUser,
    lessonId: string,
  ): Promise<PassedQuizAttemptResponse | null> {
    const attempt = await this.prisma.quizAttempt.findFirst({
      where: { userId: actor.userId, lessonId, passed: true },
      orderBy: { createdAt: 'desc' },
      select: { id: true, answersJson: true, scorePct: true },
    });
    if (!attempt) return null;
    const doc = await this.loadGradableDoc(actor, lessonId);
    const answers = sanitizeQuizAnswers(
      doc,
      attempt.answersJson as Record<string, unknown>,
    );
    const grade = gradeQuiz(doc, answers, {
      passThresholdPct: DEFAULT_QUIZ_PASS_PCT,
    });
    const translated = await this.localizedExplanations(lessonId);
    return {
      attemptId: attempt.id,
      scorePct: attempt.scorePct,
      passed: true,
      correctCount: grade.correctCount,
      totalCount: grade.totalCount,
      passThresholdPct: DEFAULT_QUIZ_PASS_PCT,
      perQuestion: grade.perQuestion.map((q) => openFeedback(q, translated)),
      answers,
    };
  }

  async listMine(
    actor: ApiUser,
    lessonId: string,
  ): Promise<QuizAttemptSummary[]> {
    const rows = await this.prisma.quizAttempt.findMany({
      where: { userId: actor.userId, lessonId },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: { id: true, scorePct: true, passed: true, createdAt: true },
    });
    return rows.map((r) => ({
      attemptId: r.id,
      scorePct: r.scorePct,
      passed: r.passed,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  /** Published, accessible lesson whose doc contains at least one quiz block. */
  /**
   * Quiz explanations from the lesson's translation in the request locale,
   * by question id. Empty when the locale is the course's source, or the
   * translation is missing, outdated or no longer matches the source's
   * structure (the same rule `GET /lessons/:id` applies). Never throws:
   * the source explanation is the fallback.
   */
  private async localizedExplanations(
    lessonId: string,
  ): Promise<Map<string, string>> {
    const out = new Map<string, string>();
    if (!this.localizer) return out;
    try {
      const locale = await this.localizer.requestLocale();
      const lesson = await this.prisma.lesson.findFirst({
        where: { id: lessonId, deletedAt: null },
        select: {
          contentJson: true,
          module: { select: { course: { select: { sourceLocale: true } } } },
        },
      });
      if (!lesson || lesson.module.course.sourceLocale === locale) return out;
      const row = await this.prisma.contentTranslation.findFirst({
        where: {
          entityType: 'LESSON',
          entityId: lessonId,
          locale,
          field: 'contentJson',
          outdated: false,
        },
        select: { value: true },
      });
      if (!row?.value) return out;
      const checked = checkTranslatedBody(lesson.contentJson, row.value);
      if (!checked.ok) return out;
      for (const q of extractQuizzes(checked.doc)) {
        if (q.explanation) out.set(q.id, q.explanation);
      }
    } catch (err) {
      this.logger.warn(
        `Quiz explanations fell back to the source (lesson=${lessonId}): ${String(err)}`,
      );
    }
    return out;
  }

  private async loadGradableDoc(
    actor: ApiUser,
    lessonId: string,
  ): Promise<LessonDoc> {
    const lesson = await this.prisma.lesson.findFirst({
      where: { id: lessonId, deletedAt: null },
      select: {
        contentJson: true,
        module: {
          select: { course: { select: { status: true, deletedAt: true } } },
        },
      },
    });
    if (
      !lesson ||
      lesson.module.course.deletedAt ||
      lesson.module.course.status !== 'PUBLISHED'
    ) {
      throw new NotFoundException('Lesson not found');
    }
    // Same rule as reading and completing the lesson: free, enrolled, or plan.
    const { access } = await this.access.resolveLessonAccess(
      actor.userId,
      lessonId,
    );
    if (!access.granted) {
      throw new HttpException(
        {
          statusCode: 402,
          message: 'Subscription required',
          reason: access.reason,
          requiredPlans: access.requiredPlans ?? [],
        },
        402,
      );
    }
    const doc = migrateLessonDoc(lesson.contentJson as unknown as LessonDoc, {
      validate: null,
    });
    if (extractQuizzes(doc).length === 0) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'NO_QUIZ',
        message: 'This lesson has no quiz to grade',
      });
    }
    return doc;
  }
}
