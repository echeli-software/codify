import { PetReactionService } from '@codify/ui-ionic/pet-reactions';
import { HttpErrorResponse } from '@angular/common/http';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { signal, type WritableSignal } from '@angular/core';
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
} from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { of } from 'rxjs';
import { provideI18n } from '@codify/i18n';
import { AuthService, provideAuth } from '@codify/auth';
import {
  CoursesClient,
  LessonsClient,
  PlansClient,
  ProblemDetailsError,
  ProgressClient,
  QuizzesClient,
  provideApiClient,
  type Lesson,
  type QuizAttemptResult,
} from '@codify/api-client';
import { webcrypto } from 'node:crypto';
import {
  HapticsService,
  RewardOrchestrator,
  SoundService,
} from '@codify/gamification-engine';
import { quizAnswerHash } from '../offline/quiz-hash';
import { OfflineSyncService } from '../offline/offline-sync.service';
import { DownloadService } from '../offline/download.service';
import { NetworkStatusService } from '../offline/network-status.service';
import { TelemetryService } from '../telemetry/telemetry.service';
import { RewardAnchorService } from '../components/reward-anchor.service';
import { LessonPage } from './lesson.page';

const LESSON_ID = 'lesson-1';

const quizLesson: Lesson = {
  id: LESSON_ID,
  moduleId: 'm1',
  courseId: 'c1',
  order: 0,
  type: 'QUIZ',
  isFree: true,
  estimatedMinutes: 3,
  baseXp: 20,
  baseCoins: 5,
  title: 'Quick quiz',
  contentJson: {
    type: 'doc',
    version: 1,
    content: [
      {
        type: 'quiz',
        attrs: {
          id: 'q1',
          question: '2 + 2?',
          kind: 'single',
          options: [
            { id: 'a', text: '3' },
            { id: 'b', text: '4' },
          ],
        },
      },
    ],
  },
  createdAt: '',
  updatedAt: '',
};

const reward = {
  xp: 20,
  coins: 5,
  multiplier: 2,
  xpMultiplier: 2,
  coinMultiplier: 1,
  breakdown: [{ source: 'PREMIUM_DEFAULT', multiplier: 2 }],
  totals: { totalXp: 120, coins: 40, level: 2 },
  levelUp: null,
  streak: { currentDays: 3, longestDays: 5, freezesAvailable: 1 },
};

function attempt(passed: boolean): QuizAttemptResult {
  return {
    attemptId: 'att',
    scorePct: passed ? 100 : 0,
    passed,
    correctCount: passed ? 1 : 0,
    totalCount: 1,
    passThresholdPct: 100,
    perQuestion: [
      {
        id: 'q1',
        correct: passed,
        correctOptionIds: passed ? ['b'] : undefined,
      },
    ],
    completion: passed
      ? {
          progress: {
            lessonId: LESSON_ID,
            completedAt: '',
            xpAwarded: 20,
            coinsAwarded: 5,
          },
          totals: { totalXp: 120, coins: 40 },
          reward,
          alreadyCompleted: false,
        }
      : undefined,
  };
}

const flush = async (fixture: ComponentFixture<LessonPage>) => {
  for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 0));
  fixture.detectChanges();
  await fixture.whenStable();
};

describe('LessonPage state machine', () => {
  let lessons: { detail: jest.Mock };
  let sync: { submitQuiz: jest.Mock; completeLesson: jest.Mock };
  let downloads: { getLessonBundle: jest.Mock };
  let online: ReturnType<typeof signal<boolean>>;
  let grant: jest.Mock;
  let forCourse: jest.Mock;
  let syncedQuiz: WritableSignal<unknown>;
  let quizzes: { passed: jest.Mock; submit: jest.Mock };
  let track: jest.Mock;
  let syncPaywall: ReturnType<
    typeof signal<{ lessonId: string; at: number } | null>
  >;

  async function create(): Promise<{
    fixture: ComponentFixture<LessonPage>;
    page: any;
  }> {
    const fixture = TestBed.createComponent(LessonPage);
    fixture.detectChanges();
    await flush(fixture);
    return { fixture, page: fixture.componentInstance as any };
  }

  beforeEach(async () => {
    lessons = { detail: jest.fn() };
    sync = { submitQuiz: jest.fn(), completeLesson: jest.fn() };
    downloads = { getLessonBundle: jest.fn().mockResolvedValue(null) };
    online = signal(true);
    syncedQuiz = signal<unknown>(null);
    forCourse = jest.fn().mockResolvedValue({ items: [] });
    quizzes = { passed: jest.fn(), submit: jest.fn() };
    grant = jest.fn().mockResolvedValue({});
    track = jest.fn();
    syncPaywall = signal(null);
    await TestBed.configureTestingModule({
      imports: [LessonPage],
      providers: [
        provideRouter([]),
        provideIonicAngular(),
        provideI18n(),
        provideAuth(),
        provideApiClient({ baseUrl: 'http://api.test' }),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ id: LESSON_ID })),
            snapshot: { paramMap: convertToParamMap({ id: LESSON_ID }) },
          },
        },
        { provide: LessonsClient, useValue: lessons },
        {
          provide: CoursesClient,
          useValue: { detail: jest.fn().mockRejectedValue(new Error('skip')) },
        },
        {
          provide: ProgressClient,
          useValue: { forCourse },
        },
        { provide: QuizzesClient, useValue: quizzes },
        {
          provide: PlansClient,
          useValue: {
            list: jest.fn().mockResolvedValue({
              items: [
                {
                  id: 'plan-1',
                  name: 'Pro',
                  isActive: true,
                  isAllAccess: false,
                  prices: [
                    {
                      id: 'price-1',
                      currency: 'BRL',
                      amountCents: 2990,
                      period: 'MONTHLY',
                      maxInstallments: null,
                      isActive: true,
                    },
                  ],
                },
              ],
            }),
          },
        },
        {
          provide: OfflineSyncService,
          useValue: {
            ...sync,
            markLessonSeen: jest.fn().mockResolvedValue(undefined),
            pendingCount: signal(0),
            pendingLessonIds: signal(new Set<string>()),
            paywall: syncPaywall,
            lastReconciled: {
              lessonComplete: signal(null),
              quizAttempt: syncedQuiz,
              scenarioComplete: signal(null),
            },
          },
        },
        {
          provide: DownloadService,
          useValue: {
            ...downloads,
            markRead: jest.fn().mockResolvedValue(undefined),
            downloadedLessonIds: jest.fn().mockResolvedValue(new Set(['l3'])),
            downloads: signal([]),
          },
        },
        { provide: NetworkStatusService, useValue: { online } },
        {
          provide: TelemetryService,
          useValue: { track, paywallCta: jest.fn() },
        },
        {
          provide: RewardOrchestrator,
          useValue: { grant, toast: signal(null), reconcile: jest.fn() },
        },
      ],
    }).compileComponents();
  });

  it('402 → paywall listing the plans that unlock the lesson', async () => {
    lessons.detail.mockRejectedValue(
      new ProblemDetailsError({
        status: 402,
        data: { requiredPlans: [{ id: 'plan-1', slug: 'pro', name: 'Pro' }] },
      }),
    );
    const { fixture, page } = await create();
    expect(page.state()).toBe('paywall');
    expect(page.requiredPlans()).toEqual([
      { id: 'plan-1', slug: 'pro', name: 'Pro' },
    ]);
    const el: HTMLElement = fixture.nativeElement;
    expect(
      el.querySelector('[data-testid=lesson-paywall] [data-plan-id="plan-1"]'),
    ).toBeTruthy();
    expect(
      page.paywallContent()?.plans.map((p: { id: string }) => p.id),
    ).toEqual(['price-1']);
    expect(track).toHaveBeenCalledWith(
      'paywall_view',
      expect.objectContaining({ lessonId: LESSON_ID }),
    );
  });

  it('404 → not-found state', async () => {
    lessons.detail.mockRejectedValue(new ProblemDetailsError({ status: 404 }));
    const { fixture, page } = await create();
    expect(page.state()).toBe('notFound');
    expect(
      fixture.nativeElement.querySelector('[data-testid=lesson-not-found]'),
    ).toBeTruthy();
  });

  it('offline and not downloaded → offline state (no API call)', async () => {
    online.set(false);
    const { fixture, page } = await create();
    expect(lessons.detail).not.toHaveBeenCalled();
    expect(page.state()).toBe('offlineMissing');
    expect(
      fixture.nativeElement.querySelector('[data-testid=lesson-offline]'),
    ).toBeTruthy();
  });

  it('offline with a downloaded bundle → reads from the cache', async () => {
    online.set(false);
    downloads.getLessonBundle.mockResolvedValue({
      lessonId: LESSON_ID,
      courseId: 'c1',
      title: 'Quick quiz',
      type: 'QUIZ',
      isFree: true,
      baseXp: 20,
      baseCoins: 5,
      contentJson: quizLesson.contentJson,
      sizeBytes: 10,
    });
    const { fixture, page } = await create();
    expect(page.state()).toBe('ready');
    expect(page.fromCache()).toBe(true);
    expect(
      fixture.nativeElement.querySelector('[data-testid=offline-read]'),
    ).toBeTruthy();
  });

  it('network failure online falls back to the download cache', async () => {
    lessons.detail.mockRejectedValue(new ProblemDetailsError({ status: 0 }));
    const { page } = await create();
    expect(downloads.getLessonBundle).toHaveBeenCalledWith(LESSON_ID);
    expect(page.state()).toBe('offlineMissing');
  });

  it('other errors → retryable error state', async () => {
    lessons.detail.mockRejectedValue(new ProblemDetailsError({ status: 500 }));
    const { page } = await create();
    expect(page.state()).toBe('error');
    expect(page.errorKey()).toBe('studentPlatform.errors.server');
  });

  it('quiz fail → feedback + retry, no reward', async () => {
    lessons.detail.mockResolvedValue(quizLesson);
    sync.submitQuiz.mockResolvedValue({
      status: 'graded',
      result: attempt(false),
    });
    const { fixture, page } = await create();
    page.answers.set({ q1: ['a'] });
    fixture.detectChanges();
    expect(page.canSubmitQuiz()).toBe(true);
    await page.submitQuiz();
    await flush(fixture);
    expect(sync.submitQuiz).toHaveBeenCalledWith(
      LESSON_ID,
      { q1: ['a'] },
      { title: 'Quick quiz', estimate: { xp: 20, coins: 5 } },
    );
    expect(page.quizResult()?.passed).toBe(false);
    expect(page.completion()).toBeNull();
    expect(grant).not.toHaveBeenCalled();
    expect(
      fixture.nativeElement.querySelector('[data-testid=quiz-retry]'),
    ).toBeTruthy();
    page.retryQuiz();
    expect(page.quizResult()).toBeNull();
    expect(page.answers()).toEqual({});
  });

  it('quiz pass → completed + one reward grant with canonical totals', async () => {
    lessons.detail.mockResolvedValue(quizLesson);
    sync.submitQuiz.mockResolvedValue({
      status: 'graded',
      result: attempt(true),
    });
    const { fixture, page } = await create();
    page.answers.set({ q1: ['b'] });
    await page.submitQuiz();
    await flush(fixture);
    expect(page.quizResult()?.passed).toBe(true);
    expect(page.completion()).toEqual({ xp: 20, coins: 5, queued: false });
    expect(grant).toHaveBeenCalledTimes(1);
    expect(grant.mock.calls[0][0]).toMatchObject({
      kind: 'quizPass',
      canonical: { xp: 20, coins: 5, multiplier: 2 },
      totals: {
        totalXp: 120,
        coins: 40,
        level: 2,
        streakDays: 3,
        freezesAvailable: 1,
      },
    });
    expect(track).toHaveBeenCalledWith(
      'lesson_complete',
      expect.objectContaining({ lessonId: LESSON_ID, alreadyCompleted: false }),
    );
    expect(
      fixture.nativeElement.querySelector('[data-testid=lesson-completed]'),
    ).toBeTruthy();
  });

  it('a pet reaching a new stage cheers and leaves the cue to its scene', async () => {
    const playCue = jest
      .spyOn(TestBed.inject(SoundService), 'playCue')
      .mockImplementation(() => undefined);
    const { page } = await create();
    const cheer = jest.spyOn(TestBed.inject(PetReactionService), 'cheer');
    page.petGrew({ grewFrom: null });
    expect(cheer).not.toHaveBeenCalled();
    page.petGrew({ grewFrom: 'baby' });
    expect(cheer).toHaveBeenCalledWith('levelUp');
    expect(playCue).not.toHaveBeenCalledWith('grow');
  });

  it('a fresh completion claims the reward for its card until the page leaves', async () => {
    const anchor = TestBed.inject(RewardAnchorService);
    lessons.detail.mockResolvedValue({ ...quizLesson, type: 'EXERCISE' });
    const { page } = await create();
    expect(anchor.active()).toBeNull();
    page.onRunnerCompleted({ xp: 20, coins: 5 });
    expect(anchor.active()).toBe(page.cardReward);
    page.ionViewWillLeave();
    expect(anchor.active()).toBeNull();
    // The answer arrives after the learner left: the toast shows it.
    page.onRunnerCompleted({ xp: 5, coins: 0 });
    expect(anchor.active()).toBeNull();
  });

  it('a paid repeat updates the card; an unpaid one leaves it alone', async () => {
    lessons.detail.mockResolvedValue({ ...quizLesson, type: 'EXERCISE' });
    const { page } = await create();
    page.onRunnerCompleted({ xp: 20, coins: 5 });
    page.onRunnerCompleted({ xp: 0, coins: 0 });
    expect(page.completion()).toMatchObject({ xp: 20, coins: 5 });
    page.onRunnerCompleted({ xp: 4, coins: 1 });
    expect(page.completion()).toMatchObject({ xp: 4, coins: 1 });
    const done = track.mock.calls.filter(([e]) => e === 'lesson_complete');
    expect(done).toHaveLength(1);
  });

  it('quiz 402 while submitting → paywall', async () => {
    lessons.detail.mockResolvedValue(quizLesson);
    sync.submitQuiz.mockRejectedValue(
      new ProblemDetailsError({ status: 402, data: { requiredPlans: [] } }),
    );
    const { fixture, page } = await create();
    page.answers.set({ q1: ['b'] });
    await page.submitQuiz();
    await flush(fixture);
    expect(page.state()).toBe('paywall');
  });

  it('offline quiz → queued with local check', async () => {
    lessons.detail.mockResolvedValue(quizLesson);
    sync.submitQuiz.mockResolvedValue({
      status: 'queued',
      clientEventId: 'e1',
      localCheck: { allCorrect: true, correct: 1, total: 1 },
    });
    const { fixture, page } = await create();
    page.answers.set({ q1: ['b'] });
    await page.submitQuiz();
    await flush(fixture);
    expect(page.quizQueued()).toBe(true);
    expect(page.completion()).toEqual({ xp: 20, coins: 5, queued: true });
    expect(grant).not.toHaveBeenCalled();
  });

  it('reading lesson: completeLesson 402 outcome → paywall', async () => {
    lessons.detail.mockResolvedValue({
      ...quizLesson,
      type: 'READING',
      contentJson: {
        type: 'doc',
        version: 1,
        content: [{ type: 'paragraph' }],
      },
    });
    sync.completeLesson.mockResolvedValue({
      status: 'paywall',
      lessonId: LESSON_ID,
      error: new ProblemDetailsError({ status: 402 }),
    });
    const { fixture, page } = await create();
    await page.completeLesson();
    await flush(fixture);
    expect(page.state()).toBe('paywall');
  });

  it('background sync 402 for this lesson → paywall', async () => {
    lessons.detail.mockResolvedValue(quizLesson);
    const { fixture, page } = await create();
    syncPaywall.set({ lessonId: LESSON_ID, at: Date.now() });
    await flush(fixture);
    expect(page.state()).toBe('paywall');
  });

  describe('a finished quiz', () => {
    const done = {
      items: [{ lessonId: LESSON_ID, xpAwarded: 20, coinsAwarded: 5 }],
    };
    const { completion: _, ...passedAttempt } = attempt(true);
    const copy = { ...passedAttempt, answers: { q1: ['b'] } };
    const query = (f: ComponentFixture<LessonPage>, id: string) =>
      (f.nativeElement as HTMLElement).querySelector(`[data-testid=${id}]`);

    beforeEach(() => {
      localStorage.clear();
      TestBed.inject(AuthService).signInAs('STUDENT', { id: 'user-a' });
      lessons.detail.mockResolvedValue(quizLesson);
      forCourse.mockResolvedValue(done);
      quizzes.passed.mockResolvedValue(copy);
    });

    it('opens with its answers, never blank first', async () => {
      const { fixture, page } = await create();
      fixture.detectChanges();
      expect(page.answers()).toEqual({ q1: ['b'] });
      expect(page.quizResult()).toMatchObject({ passed: true, scorePct: 100 });
      expect(query(fixture, 'lesson-completed')).not.toBeNull();
      expect(query(fixture, 'quiz-practice')).not.toBeNull();
      // The progress answered once, for both uses.
      expect(forCourse).toHaveBeenCalledTimes(1);
      expect(grant).not.toHaveBeenCalled();
    });

    it('an open quiz asks for no attempt', async () => {
      forCourse.mockResolvedValue({ items: [] });
      const { page } = await create();
      expect(quizzes.passed).not.toHaveBeenCalled();
      expect(page.quizResult()).toBeNull();
    });

    it('failed practice leaves the completion and the study copy alone', async () => {
      const { fixture, page } = await create();
      page.startPractice();
      fixture.detectChanges();
      expect(page.answers()).toEqual({ q1: [] });
      expect(query(fixture, 'lesson-completed')).toBeNull();
      expect(query(fixture, 'quiz-submit')).not.toBeNull();

      quizzes.submit.mockResolvedValue(attempt(false));
      page.answers.set({ q1: ['a'] });
      await page.submitQuiz();
      expect(sync.submitQuiz).not.toHaveBeenCalled();
      expect(page.quizFeedback().key).toBe(
        'student.lesson.quiz.practiceFailed',
      );
      expect(page.completion()).toMatchObject({ xp: 20, queued: false });

      page.ionViewWillLeave();
      expect(page.practising()).toBe(false);
      expect(page.answers()).toEqual({ q1: ['b'] });
    });

    it('passed practice pays nothing and becomes the copy, also offline', async () => {
      const { page } = await create();
      page.startPractice();
      quizzes.submit.mockResolvedValue({
        ...attempt(true),
        attemptId: 'att-2',
      });
      page.answers.set({ q1: ['b'] });
      await page.submitQuiz();
      expect(page.practising()).toBe(false);
      expect(page.completion()).toMatchObject({ xp: 20, coins: 5 });
      expect(grant).not.toHaveBeenCalled();
      const raw = Object.entries(localStorage).find(([k]) =>
        k.endsWith(`.quiz:${LESSON_ID}`),
      );
      expect(JSON.parse(String(raw?.[1])).value.attempt.attemptId).toBe(
        'att-2',
      );
    });

    it('uses the copy when the progress fails', async () => {
      const first = await create();
      first.fixture.destroy();
      forCourse.mockRejectedValue(new HttpErrorResponse({ status: 503 }));
      const { page } = await create();
      expect(page.completion()).toMatchObject({ xp: 20 });
      expect(page.answers()).toEqual({ q1: ['b'] });
    });

    it('a late sync does not disturb a finished or practised quiz', async () => {
      const { page } = await create();
      syncedQuiz.set({ lessonId: LESSON_ID, result: attempt(false) });
      TestBed.tick();
      expect(page.quizResult()).toMatchObject({ passed: true });
      page.startPractice();
      syncedQuiz.set({ lessonId: LESSON_ID, result: attempt(true) });
      TestBed.tick();
      expect(page.practising()).toBe(true);
      expect(page.quizResult()).toBeNull();
    });

    it('a synced pass reads its answers back', async () => {
      forCourse.mockResolvedValue({ items: [] });
      const { fixture, page } = await create();
      expect(page.canPractise()).toBe(false);
      syncedQuiz.set({ lessonId: LESSON_ID, result: attempt(true) });
      await flush(fixture);
      expect(page.answers()).toEqual({ q1: ['b'] });
      expect(page.canPractise()).toBe(true);
    });

    it('offline it opens from the copy; without one, blank as before', async () => {
      online.set(false);
      downloads.getLessonBundle.mockResolvedValue({
        ...quizLesson,
        lessonId: LESSON_ID,
      });
      const blank = await create();
      expect(blank.page.quizResult()).toBeNull();
      expect(blank.page.completion()).toBeNull();
      localStorage.setItem(
        `codify.rc.user-a.quiz:${LESSON_ID}`,
        JSON.stringify({
          value: { attempt: copy, xp: 20, coins: 5 },
          savedAt: 1,
        }),
      );
      const { page } = await create();
      expect(page.answers()).toEqual({ q1: ['b'] });
      expect(page.completion()).toMatchObject({ xp: 20, queued: false });
      expect(page.canPractise()).toBe(false);
      expect(quizzes.passed).not.toHaveBeenCalled();
    });
  });

  describe('instant quiz checks (app vivo)', () => {
    const SALT = 'salt-1';
    const IDS = ['q1', 'q2', 'q3', 'q4'];
    let hashes: {
      algorithm: 'sha256';
      salt: string;
      hashes: Record<string, string>;
    };
    let playCue: jest.SpyInstance;
    let impact: jest.SpyInstance;
    const USER_A = 'user-a';
    const CHECKS_KEY = `codify.quizChecks.${USER_A}.${LESSON_ID}`;

    const checkedLesson = (): Lesson => ({
      ...quizLesson,
      contentJson: {
        type: 'doc',
        version: 1,
        content: IDS.map((id) => ({
          type: 'quiz',
          attrs: {
            id,
            question: `Q ${id}`,
            kind: 'single',
            options: [
              { id: 'a', text: 'A' },
              { id: 'b', text: 'B' },
            ],
          },
        })),
      },
      quizAnswerHashes: hashes,
    });

    beforeAll(async () => {
      // jsdom has no SubtleCrypto.
      Object.defineProperty(globalThis, 'crypto', {
        value: webcrypto,
        configurable: true,
      });
      const h: Record<string, string> = {};
      for (const id of IDS) h[id] = await quizAnswerHash(SALT, id, ['b']);
      hashes = { algorithm: 'sha256', salt: SALT, hashes: h };
    });

    beforeEach(() => {
      playCue = jest
        .spyOn(TestBed.inject(SoundService), 'playCue')
        .mockImplementation(() => undefined);
      impact = jest
        .spyOn(TestBed.inject(HapticsService), 'impact')
        .mockResolvedValue(undefined);
      TestBed.inject(AuthService).signInAs('STUDENT', { id: USER_A });
    });

    afterEach(() => localStorage.clear());

    async function answerAndCheck(
      fixture: ComponentFixture<LessonPage>,
      page: any,
      id: string,
      option: 'a' | 'b',
    ): Promise<void> {
      page.answers.update((a: Record<string, string[]>) => ({
        ...a,
        [id]: [option],
      }));
      await page.onQuizCheck(id);
      await flush(fixture);
    }

    it('restores locked checks from storage on load', async () => {
      localStorage.setItem(
        CHECKS_KEY,
        JSON.stringify({
          q2: { answer: ['a'], correct: false },
          q1: { answer: ['b'], correct: true },
          gone: { answer: ['x'], correct: true },
        }),
      );
      lessons.detail.mockResolvedValue(checkedLesson());
      const { fixture, page } = await create();
      expect(page.checks()).toEqual({
        q2: { answer: ['a'], correct: false },
        q1: { answer: ['b'], correct: true },
      });
      expect(page.answers()).toEqual({ q2: ['a'], q1: ['b'] });
      const el: HTMLElement = fixture.nativeElement;
      expect(
        el.querySelector('[data-testid=study-buddy]')?.textContent,
      ).toContain('Welcome back! 2 questions to go.');
      const q1 = el.querySelector('#quiz-q1') as HTMLElement;
      expect(q1.classList).toContain('cdf-quiz--checked-correct');
      // Restored checks do not replay the pop / shake.
      expect(q1.classList).not.toContain('cdf-quiz--check-anim');
      expect(page.progress()).toBe(0.5);
    });

    it('Finish disabled until all checked', async () => {
      lessons.detail.mockResolvedValue(checkedLesson());
      const { fixture, page } = await create();
      const el: HTMLElement = fixture.nativeElement;
      const submit = () =>
        el.querySelector('[data-testid=quiz-submit]') as HTMLElement;
      expect(submit().textContent).toContain('Finish');
      page.answers.set({ q1: ['b'], q2: ['b'], q3: ['b'], q4: ['b'] });
      fixture.detectChanges();
      // Answered is not enough — every question must be checked.
      expect(page.canSubmitQuiz()).toBe(false);
      for (const id of IDS.slice(0, 3)) await page.onQuizCheck(id);
      await flush(fixture);
      expect(page.canSubmitQuiz()).toBe(false);
      expect(page.progress()).toBe(0.75);
      await page.onQuizCheck('q4');
      await flush(fixture);
      expect(page.canSubmitQuiz()).toBe(true);
      expect(page.progress()).toBe(1);

      sync.submitQuiz.mockResolvedValue({
        status: 'graded',
        result: attempt(true),
      });
      playCue.mockClear();
      await page.submitQuiz();
      expect(playCue).toHaveBeenCalledWith('tap');
      expect(sync.submitQuiz).toHaveBeenCalledWith(
        LESSON_ID,
        { q1: ['b'], q2: ['b'], q3: ['b'], q4: ['b'] },
        expect.anything(),
      );
    });

    it('wrong check plays wrong + medium haptic, correct plays correct + light', async () => {
      lessons.detail.mockResolvedValue(checkedLesson());
      const { fixture, page } = await create();
      await answerAndCheck(fixture, page, 'q1', 'a');
      expect(page.checks().q1).toEqual({ answer: ['a'], correct: false });
      expect(playCue).toHaveBeenLastCalledWith('wrong');
      expect(impact).toHaveBeenLastCalledWith('medium');
      const q1 = fixture.nativeElement.querySelector('#quiz-q1') as HTMLElement;
      expect(q1.classList).toContain('cdf-quiz--checked-wrong');
      expect(q1.classList).toContain('cdf-quiz--check-anim');

      await answerAndCheck(fixture, page, 'q2', 'b');
      expect(page.checks().q2).toEqual({ answer: ['b'], correct: true });
      expect(playCue).toHaveBeenLastCalledWith('correct');
      expect(impact).toHaveBeenLastCalledWith('light');
      expect(JSON.parse(localStorage.getItem(CHECKS_KEY)!)).toEqual({
        q1: { answer: ['a'], correct: false },
        q2: { answer: ['b'], correct: true },
      });
    });

    it('third consecutive correct shows combo chip and plays combo', async () => {
      lessons.detail.mockResolvedValue(checkedLesson());
      const { fixture, page } = await create();
      const el: HTMLElement = fixture.nativeElement;
      // A wrong answer breaks the streak: 2, then 1 in a row.
      await answerAndCheck(fixture, page, 'q1', 'b');
      await answerAndCheck(fixture, page, 'q2', 'b');
      await answerAndCheck(fixture, page, 'q3', 'a');
      await answerAndCheck(fixture, page, 'q4', 'b');
      expect(page.combo()).toBeNull();
      expect(playCue).not.toHaveBeenCalledWith('combo');
      expect(el.querySelector('[data-testid=quiz-combo]')).toBeNull();

      // A fresh lesson: three right in a row.
      page.checks.set({});
      page.answers.set({});
      await answerAndCheck(fixture, page, 'q1', 'b');
      await answerAndCheck(fixture, page, 'q2', 'b');
      expect(page.combo()).toBeNull();
      await answerAndCheck(fixture, page, 'q3', 'b');
      expect(page.combo()).toBe(3);
      expect(playCue).toHaveBeenCalledWith('combo');
      expect(
        el.querySelector('[data-testid=quiz-combo]')?.textContent,
      ).toContain('3 in a row!');
    });

    it('retry keeps the right answers and reopens only the missed ones', async () => {
      lessons.detail.mockResolvedValue(checkedLesson());
      const { fixture, page } = await create();
      const el: HTMLElement = fixture.nativeElement;
      const buddy = () =>
        el.querySelector('[data-testid=study-buddy]')?.textContent?.trim();
      expect(buddy()).toBe("4 questions. Let's go!");
      for (const id of ['q1', 'q2', 'q3'])
        await answerAndCheck(fixture, page, id, 'b');
      await answerAndCheck(fixture, page, 'q4', 'a');
      expect(buddy()).toBe('3 of 4 right. Tap Finish.');
      const failed = attempt(false);
      sync.submitQuiz.mockResolvedValue({
        status: 'graded',
        result: {
          ...failed,
          perQuestion: IDS.map((id) => ({ id, correct: id !== 'q4' })),
        },
      });
      await page.submitQuiz();
      await flush(fixture);
      expect(buddy()).toBe('3 of 4 right. Just 1 left to fix!');
      // Leaving now and coming back finds the same thing as "Try again".
      const kept = {
        q1: { answer: ['b'], correct: true },
        q2: { answer: ['b'], correct: true },
        q3: { answer: ['b'], correct: true },
      };
      expect(JSON.parse(localStorage.getItem(CHECKS_KEY)!)).toEqual(kept);

      page.retryQuiz();
      await flush(fixture);
      expect(page.checks()).toEqual(kept);
      expect(page.answers()).toEqual({ q1: ['b'], q2: ['b'], q3: ['b'] });
      expect(buddy()).toBe('Only 1 question to go.');
      await answerAndCheck(fixture, page, 'q4', 'b');
      expect(page.canSubmitQuiz()).toBe(true);
      expect(buddy()).toBe('All right! Tap Finish.');
    });

    it('retry clears checks and storage; pass clears storage', async () => {
      const key = CHECKS_KEY;
      lessons.detail.mockResolvedValue(checkedLesson());
      const { fixture, page } = await create();
      for (const id of IDS) await answerAndCheck(fixture, page, id, 'a');
      expect(localStorage.getItem(key)).not.toBeNull();

      sync.submitQuiz.mockResolvedValue({
        status: 'graded',
        result: attempt(false),
      });
      await page.submitQuiz();
      await flush(fixture);
      expect(page.quizResult()?.passed).toBe(false);
      page.retryQuiz();
      expect(page.checks()).toEqual({});
      expect(page.answers()).toEqual({});
      expect(localStorage.getItem(key)).toBeNull();

      for (const id of IDS) await answerAndCheck(fixture, page, id, 'b');
      expect(localStorage.getItem(key)).not.toBeNull();
      sync.submitQuiz.mockResolvedValue({
        status: 'graded',
        result: attempt(true),
      });
      await page.submitQuiz();
      await flush(fixture);
      expect(page.quizResult()?.passed).toBe(true);
      expect(localStorage.getItem(key)).toBeNull();
    });

    it("another account on the device never restores the previous user's checks", async () => {
      localStorage.setItem(
        CHECKS_KEY,
        JSON.stringify({ q1: { answer: ['b'], correct: true } }),
      );
      TestBed.inject(AuthService).signInAs('STUDENT', { id: 'user-b' });
      lessons.detail.mockResolvedValue(checkedLesson());
      const { fixture, page } = await create();
      expect(page.checks()).toEqual({});
      expect(page.answers()).toEqual({});
      await answerAndCheck(fixture, page, 'q2', 'a');
      expect(
        JSON.parse(
          localStorage.getItem(`codify.quizChecks.user-b.${LESSON_ID}`)!,
        ),
      ).toEqual({ q2: { answer: ['a'], correct: false } });
      // User A's saved checks are untouched.
      expect(JSON.parse(localStorage.getItem(CHECKS_KEY)!)).toEqual({
        q1: { answer: ['b'], correct: true },
      });
    });

    it('offline Finish queued with all answers correct clears the saved checks', async () => {
      lessons.detail.mockResolvedValue(checkedLesson());
      const { fixture, page } = await create();
      for (const id of IDS) await answerAndCheck(fixture, page, id, 'b');
      expect(localStorage.getItem(CHECKS_KEY)).not.toBeNull();
      sync.submitQuiz.mockResolvedValue({
        status: 'queued',
        localCheck: { allCorrect: true, correct: 4, total: 4 },
      });
      await page.submitQuiz();
      await flush(fixture);
      expect(page.completion()).toEqual({ xp: 20, coins: 5, queued: true });
      expect(localStorage.getItem(CHECKS_KEY)).toBeNull();
    });

    it('offline Finish queued with a wrong answer keeps the saved checks', async () => {
      lessons.detail.mockResolvedValue(checkedLesson());
      const { fixture, page } = await create();
      for (const id of IDS) await answerAndCheck(fixture, page, id, 'a');
      sync.submitQuiz.mockResolvedValue({
        status: 'queued',
        localCheck: { allCorrect: false, correct: 0, total: 4 },
      });
      await page.submitQuiz();
      await flush(fixture);
      expect(localStorage.getItem(CHECKS_KEY)).not.toBeNull();
    });

    it('offline bundle hashes are used when the lesson came from the bundle', async () => {
      online.set(false);
      const l = checkedLesson();
      downloads.getLessonBundle.mockResolvedValue({
        lessonId: LESSON_ID,
        courseId: 'c1',
        title: l.title,
        type: 'QUIZ',
        isFree: true,
        baseXp: 20,
        baseCoins: 5,
        contentJson: l.contentJson,
        sizeBytes: 10,
        quizAnswerHashes: hashes,
      });
      const { fixture, page } = await create();
      expect(page.fromCache()).toBe(true);
      await answerAndCheck(fixture, page, 'q1', 'b');
      expect(page.checks().q1).toEqual({ answer: ['b'], correct: true });
      await answerAndCheck(fixture, page, 'q2', 'a');
      expect(page.checks().q2).toEqual({ answer: ['a'], correct: false });
    });

    it('reading lessons track the scroll ratio', async () => {
      lessons.detail.mockResolvedValue({
        ...quizLesson,
        type: 'READING',
        contentJson: {
          type: 'doc',
          version: 1,
          content: [{ type: 'paragraph' }],
        },
      });
      const { page } = await create();
      expect(page.progress()).toBe(0);
      page.readScrollRatio({
        scrollTop: 300,
        scrollHeight: 1000,
        clientHeight: 400,
      });
      expect(page.progress()).toBe(0.5);
    });
  });

  describe('player chrome (docs/05 Lesson player)', () => {
    afterEach(() => localStorage.clear());

    it('asks before leaving with unsaved quiz answers', async () => {
      lessons.detail.mockResolvedValue(quizLesson);
      const { fixture, page } = await create();
      expect(page.confirmExit()).toBe(true);
      page.answers.set({ q1: ['a'] });
      const leaving = page.confirmExit() as Promise<boolean>;
      await flush(fixture);
      expect(page.exitOpen()).toBe(true);
      page.resolveExit(false);
      await expect(leaving).resolves.toBe(false);
      const again = page.confirmExit() as Promise<boolean>;
      page.resolveExit(true);
      await expect(again).resolves.toBe(true);
    });

    it('remembers the reading text size', async () => {
      lessons.detail.mockResolvedValue(quizLesson);
      const { fixture, page } = await create();
      page.setTextSize('xl');
      await flush(fixture);
      expect(localStorage.getItem('codify.lesson.textSize')).toBe('xl');
      expect(page.scale()).toBeGreaterThan(1);
    });

    it('offline: "Next" and the outline come from the cached curriculum', async () => {
      online.set(false);
      localStorage.setItem(
        'codify.courseCache.c1',
        JSON.stringify({
          detail: {
            id: 'c1',
            slug: 'course',
            title: 'Course',
            modules: [
              {
                id: 'm1',
                order: 0,
                title: 'M',
                lessons: [
                  {
                    id: LESSON_ID,
                    order: 0,
                    type: 'QUIZ',
                    isFree: true,
                    estimatedMinutes: 1,
                    title: 'Quick quiz',
                  },
                  {
                    id: 'l2',
                    order: 1,
                    type: 'READING',
                    isFree: true,
                    estimatedMinutes: 1,
                    title: 'Not downloaded',
                  },
                  {
                    id: 'l3',
                    order: 2,
                    type: 'READING',
                    isFree: true,
                    estimatedMinutes: 1,
                    title: 'Downloaded',
                  },
                ],
              },
            ],
          },
          completedIds: [],
          savedAt: 1,
        }),
      );
      downloads.getLessonBundle.mockResolvedValue({
        lessonId: LESSON_ID,
        courseId: 'c1',
        title: 'Quick quiz',
        type: 'QUIZ',
        isFree: true,
        baseXp: 20,
        baseCoins: 5,
        contentJson: quizLesson.contentJson,
        sizeBytes: 10,
      });
      const { fixture, page } = await create();
      expect(page.next()).toEqual({ id: 'l3', title: 'Downloaded' });
      expect(page.position()).toEqual({ index: 1, total: 3 });
      expect(page.outline()[0].lessons).toHaveLength(3);

      // Desktop side rail (≥ 1024 px) mirrors the header progress.
      const el: HTMLElement = fixture.nativeElement;
      const railBar = () =>
        el.querySelector(
          '[data-testid=lesson-rail] [data-testid=lesson-rail-progress] [role=progressbar]',
        );
      expect(railBar()?.getAttribute('aria-valuenow')).toBe('0');
      page.completion.set({ xp: 20, coins: 5, queued: true });
      await flush(fixture);
      expect(railBar()?.getAttribute('aria-valuenow')).toBe('100');
      expect(
        el.querySelector('[data-testid=lesson-rail-progress]')?.textContent,
      ).toContain('100%');
    });

    it('queues a reading completion with the estimated reward', async () => {
      lessons.detail.mockResolvedValue({
        ...quizLesson,
        type: 'READING',
        contentJson: {
          type: 'doc',
          version: 1,
          content: [{ type: 'paragraph' }],
        },
      });
      sync.completeLesson.mockResolvedValue({
        status: 'queued',
        clientEventId: 'e1',
      });
      const { fixture, page } = await create();
      await page.completeLesson();
      await flush(fixture);
      expect(sync.completeLesson).toHaveBeenCalledWith(LESSON_ID, {
        title: 'Quick quiz',
        estimate: { xp: 20, coins: 5 },
      });
      expect(
        fixture.nativeElement.querySelector('[data-testid=lesson-estimated]'),
      ).toBeTruthy();
    });
  });
});
