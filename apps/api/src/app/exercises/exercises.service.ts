import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Exercise, Prisma } from '@prisma/client';
import {
  isBrowserExerciseLanguage,
  isExerciseLanguage,
  validateBrowserTests,
  scoreFromResults,
  verdictFromResults,
  type TestCase,
  type TestResult,
} from '@codify/domain';
import { PrismaService } from '../prisma/prisma.service.js';
import { AccessService } from '../billing/access.service.js';
import type { ApiUser } from '../auth/auth.types.js';
import {
  assertCanManageAttached,
  lessonForAuthor,
} from '../courses/course-ownership.js';
import { CODE_EXECUTOR } from './code-execution.provider.js';
import {
  ExecutorUnavailableError,
  type CodeExecutor,
  type RunResponse,
} from './executor.types.js';
import { toTests, validateTestCases } from './exercise-tests.js';
import { ContentLocalizer } from '../translations/content-localizer.service.js';
import {
  attachedSourceLocale,
  exerciseSourceValues,
  localizeExercise,
  type TranslationMeta,
} from '../translations/runner-localization.js';

export interface ExerciseInput {
  language: string;
  entryFunction: string;
  starterCode: string;
  solutionCode: string;
  visibleTests: TestCase[];
  hiddenTests: TestCase[];
  timeLimitMs?: number;
  memoryLimitKb?: number;
  testHarness?: string;
}

export interface StudentExerciseView {
  id: string;
  lessonId: string;
  language: string;
  entryFunction: string;
  starterCode: string;
  visibleTests: {
    id: string;
    name: string;
    args: unknown[];
    expected: unknown;
  }[];
  alreadyPassed: boolean;
  /**
   * The caller's most recent graded submission (GET /submissions/:id
   * re-shows its stored per-test results), or null.
   */
  lastSubmissionId: string | null;
  /** Locale of `starterCode` + test names (docs/11 §3). */
  _translation?: TranslationMeta;
}

/** "Run" (visible tests only) and the admin reference check. */
export interface RunResult {
  results: TestResult[];
  verdict: string;
  scorePct: number;
  /** Compiler / runtime diagnostics (visible tests only, so safe to show). */
  message?: string;
  /** What the code printed (non-protocol stdout), truncated. */
  stdout?: string;
}

@Injectable()
export class ExercisesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    @Inject(CODE_EXECUTOR) private readonly executor: CodeExecutor,
    @Optional() private readonly localizer?: ContentLocalizer,
  ) {}

  // ─── Admin (ADMIN, or the TEACHER who authors the course) ──────────────

  async createForLesson(
    actor: ApiUser,
    lessonId: string,
    input: ExerciseInput,
  ): Promise<Exercise> {
    const lesson = await lessonForAuthor(this.prisma, actor, lessonId);
    if (lesson.exerciseId)
      throw new BadRequestException('Lesson already has an exercise');
    this.validate(input);

    return this.prisma.$transaction(async (tx) => {
      const exercise = await tx.exercise.create({ data: this.toData(input) });
      await tx.lesson.update({
        where: { id: lessonId },
        data: { exerciseId: exercise.id, type: 'EXERCISE' },
      });
      return exercise;
    });
  }

  async update(
    actor: ApiUser,
    id: string,
    patch: Partial<ExerciseInput>,
  ): Promise<Exercise> {
    const ex = await this.prisma.exercise.findUnique({ where: { id } });
    if (!ex) throw new NotFoundException('Exercise not found');
    await assertCanManageAttached(this.prisma, actor, { exerciseId: id });
    this.validate({
      language: patch.language ?? ex.language,
      visibleTests: patch.visibleTests,
      hiddenTests: patch.hiddenTests,
    });
    const updated = await this.prisma.exercise.update({
      where: { id },
      data: this.toData(patch, true),
    });
    // Source text changed: its translations are now outdated (docs/11 §3).
    const before = exerciseSourceValues(ex);
    const after = exerciseSourceValues(updated);
    const changed = Object.keys(after).filter((f) => after[f] !== before[f]);
    if (changed.length && this.localizer)
      await this.localizer.markSourceChanged(
        'EXERCISE',
        id,
        changed,
        await attachedSourceLocale(this.prisma, { exerciseId: id }),
      );
    return updated;
  }

  /** Full exercise incl. reference solution + hidden tests — owners only. */
  async getAdmin(actor: ApiUser, id: string): Promise<Exercise> {
    const ex = await this.prisma.exercise.findUnique({ where: { id } });
    if (!ex) throw new NotFoundException('Exercise not found');
    await assertCanManageAttached(this.prisma, actor, { exerciseId: id });
    return ex;
  }

  /** The exercise attached to a lesson (admin), or null if none yet. */
  async getAdminByLesson(
    actor: ApiUser,
    lessonId: string,
  ): Promise<Exercise | null> {
    const lesson = await lessonForAuthor(this.prisma, actor, lessonId);
    if (!lesson.exerciseId) return null;
    return this.prisma.exercise.findUnique({
      where: { id: lesson.exerciseId },
    });
  }

  /** Run the reference solution against every test — it must all pass. */
  async verifyReference(
    actor: ApiUser,
    id: string,
  ): Promise<RunResult & { ok: boolean }> {
    const ex = await this.getAdmin(actor, id);
    this.assertRunnable(ex.language);
    const run = await this.execute(ex, ex.solutionCode, [
      ...toTests(ex.visibleTestsJson),
      ...toTests(ex.hiddenTestsJson),
    ]);
    const verdict = verdictFromResults(run.results, run.errorKind);
    return { ...toRunResult(run), ok: verdict === 'PASS' };
  }

  // ─── Student ────────────────────────────────────────────────────────────

  async getForStudent(
    userId: string,
    lessonId: string,
  ): Promise<StudentExerciseView> {
    const lesson = await this.prisma.lesson.findFirst({
      where: { id: lessonId, deletedAt: null },
      include: {
        exercise: true,
        module: {
          include: { course: { select: { status: true, sourceLocale: true } } },
        },
      },
    });
    if (
      !lesson ||
      !lesson.exercise ||
      lesson.module.course.status !== 'PUBLISHED'
    )
      throw new NotFoundException('No exercise for this lesson');
    await this.assertAccess(userId, lessonId);
    const ex = lesson.exercise;
    const [passed, last] = await Promise.all([
      this.prisma.submission.findFirst({
        where: { userId, exerciseId: ex.id, verdict: 'PASS' },
        select: { id: true },
      }),
      this.prisma.submission.findFirst({
        where: {
          userId,
          exerciseId: ex.id,
          scored: true,
          status: { in: ['COMPLETE', 'WORKER_LOST'] },
        },
        orderBy: { createdAt: 'desc' },
        select: { id: true },
      }),
    ]);
    const text = await localizeExercise(
      this.localizer,
      lesson.module.course.sourceLocale,
      ex,
    );
    return {
      id: ex.id,
      lessonId,
      language: ex.language,
      entryFunction: ex.entryFunction,
      starterCode: text.starterCode,
      visibleTests: toTests(ex.visibleTestsJson).map(
        ({ id, name, args, expected }) => ({
          id,
          name: text.testName(id, name),
          args,
          expected,
        }),
      ),
      alreadyPassed: !!passed,
      lastSubmissionId: last?.id ?? null,
      _translation: text.translation ?? undefined,
    };
  }

  /** "Run" — visible tests only, synchronous, no score persisted, no reward. */
  async run(
    userId: string,
    exerciseId: string,
    code: string,
  ): Promise<RunResult> {
    const exercise = await this.prisma.exercise.findUnique({
      where: { id: exerciseId },
      include: { lesson: { select: { id: true } } },
    });
    if (!exercise?.lesson) throw new NotFoundException('Exercise not found');
    await this.assertAccess(userId, exercise.lesson.id);
    this.assertRunnable(exercise.language);
    const result = toRunResult(
      await this.execute(exercise, code, toTests(exercise.visibleTestsJson)),
    );
    // Test names go back to the student in their content locale.
    const text = await this.localized(exercise);
    result.results = result.results.map((r) => ({
      ...r,
      name: text.testName(r.id, r.name),
    }));
    return result;
  }

  private async localized(ex: Exercise) {
    return localizeExercise(
      this.localizer,
      this.localizer
        ? await attachedSourceLocale(this.prisma, { exerciseId: ex.id })
        : null,
      ex,
    );
  }

  // ─── Helpers ────────────────────────────────────────────────────────────

  private async execute(
    ex: Exercise,
    code: string,
    tests: TestCase[],
  ): Promise<RunResponse> {
    try {
      return await this.executor.run({
        language: ex.language,
        code,
        entryFunction: ex.entryFunction,
        tests,
        timeLimitMs: ex.timeLimitMs,
        memoryLimitKb: ex.memoryLimitKb,
        testHarness: ex.testHarness,
      });
    } catch (err) {
      if (err instanceof ExecutorUnavailableError) {
        throw new ServiceUnavailableException({
          code: 'RUNNER_UNAVAILABLE',
          message:
            'The code runner is unavailable right now. Try again in a moment.',
        });
      }
      throw err;
    }
  }

  /** What the active code runner can execute (the editor's language list). */
  runner(): { mode: string; languages: string[] } {
    return {
      mode: this.executor.mode,
      languages: [...this.executor.supportedLanguages],
    };
  }

  private assertRunnable(language: string): void {
    if (!this.executor.supportedLanguages.includes(language)) {
      throw new BadRequestException({
        code: 'LANGUAGE_NOT_SUPPORTED',
        message: `The active code runner (${this.executor.mode}) cannot run ${language}. Supported: ${this.executor.supportedLanguages.join(', ')}.`,
      });
    }
  }

  private validate(
    input: Partial<
      Pick<ExerciseInput, 'language' | 'visibleTests' | 'hiddenTests'>
    >,
  ): void {
    if (input.language !== undefined) {
      if (!isExerciseLanguage(input.language))
        throw new BadRequestException({
          code: 'LANGUAGE_NOT_SUPPORTED',
          message: `Unsupported language "${input.language}"`,
        });
      // Browser exercises run in the student's browser, not the executor.
      if (!isBrowserExerciseLanguage(input.language))
        this.assertRunnable(input.language);
    }
    const errors = [
      ...validateTestCases(input.visibleTests, input.hiddenTests),
      ...(input.language && isBrowserExerciseLanguage(input.language)
        ? validateBrowserTests(input.visibleTests)
        : []),
    ];
    if (errors.length)
      throw new BadRequestException({
        code: 'INVALID_TESTS',
        message: `Invalid tests: ${errors.join('; ')}`,
        errors,
      });
  }

  private toData(
    input: Partial<ExerciseInput>,
    partial = false,
  ): Prisma.ExerciseUncheckedCreateInput {
    const data: Record<string, unknown> = {};
    if (input.language !== undefined) data['language'] = input.language;
    if (input.entryFunction !== undefined)
      data['entryFunction'] = input.entryFunction;
    if (input.starterCode !== undefined)
      data['starterCode'] = input.starterCode;
    if (input.solutionCode !== undefined)
      data['solutionCode'] = input.solutionCode;
    if (input.testHarness !== undefined)
      data['testHarness'] = input.testHarness;
    if (input.timeLimitMs !== undefined)
      data['timeLimitMs'] = input.timeLimitMs;
    if (input.memoryLimitKb !== undefined)
      data['memoryLimitKb'] = input.memoryLimitKb;
    if (input.visibleTests !== undefined)
      data['visibleTestsJson'] =
        input.visibleTests as unknown as Prisma.InputJsonValue;
    if (input.hiddenTests !== undefined)
      data['hiddenTestsJson'] =
        input.hiddenTests as unknown as Prisma.InputJsonValue;
    if (!partial) {
      data['visibleTestsJson'] ??= [];
      data['hiddenTestsJson'] ??= [];
    }
    return data as Prisma.ExerciseUncheckedCreateInput;
  }

  private async assertAccess(userId: string, lessonId: string): Promise<void> {
    const { access } = await this.access.resolveLessonAccess(userId, lessonId);
    if (!access.granted)
      throw new ForbiddenException('Subscription required for this lesson');
  }
}

function toRunResult(run: RunResponse): RunResult {
  const out: RunResult = {
    results: run.results,
    verdict: verdictFromResults(run.results, run.errorKind),
    scorePct: scoreFromResults(run.results),
  };
  if (run.output) out.message = run.output;
  if (run.studentOutput) out.stdout = run.studentOutput;
  return out;
}
