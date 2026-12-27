import type { Type } from '@angular/core';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
  AiPromptsClient,
  ExercisesClient,
  LeaguesClient,
  MasteryClient,
  MeClient,
} from '@codify/api-client';
import { RewardOrchestrator, SoundService } from '@codify/gamification-engine';
import { provideI18n } from '@codify/i18n';
import { LessonAiPromptComponent } from './components/lesson-ai-prompt.component';
import { LessonExerciseComponent } from './components/lesson-exercise.component';
import { ReportSheet } from './components/report-sheet';
import { DownloadService } from './offline/download.service';
import { NetworkStatusService } from './offline/network-status.service';
import { FriendsPage } from './pages/friends.page';
import { ReviewPage } from './pages/review.page';
import { AppToastService } from './platform/app-toast.service';
import { TelemetryService } from './telemetry/telemetry.service';

/** The cue each moment plays (docs/10 §4), without the page around it. */
describe('sound cues', () => {
  const sound = { playCue: jest.fn() };
  const grant = jest.fn().mockResolvedValue({});

  function create(
    type: Type<unknown>,
    client: { provide: unknown; useValue: unknown },
    inputs: Record<string, unknown> = {},
  ) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideI18n(),
        client,
        { provide: SoundService, useValue: sound },
        { provide: RewardOrchestrator, useValue: { grant } },
        { provide: TelemetryService, useValue: { track: jest.fn() } },
        { provide: DownloadService, useValue: {} },
        { provide: ReportSheet, useValue: {} },
        { provide: NetworkStatusService, useValue: { online: signal(true) } },
        { provide: MeClient, useValue: { me: jest.fn().mockRejectedValue(1) } },
        {
          provide: AppToastService,
          useValue: { show: jest.fn(), error: jest.fn() },
        },
      ],
    });
    TestBed.overrideComponent(type, {
      set: { template: '', imports: [], styles: [] },
    });
    const f = TestBed.createComponent(type);
    for (const [k, v] of Object.entries(inputs)) f.componentRef.setInput(k, v);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return f.componentInstance as any;
  }

  const cues = () => sound.playCue.mock.calls.map((c) => c[0]);

  beforeEach(() => jest.clearAllMocks());
  afterEach(() => TestBed.resetTestingModule());

  it('review: right, wrong, then a closing phrase after the last card', async () => {
    const card = (lessonId: string) => ({ lessonId, box: 1, doc: null });
    const result = (passed: boolean) => ({
      passed,
      scorePct: passed ? 100 : 0,
      dueCount: 0,
      card: { box: 1 },
      perQuestion: [],
      topics: [],
    });
    const page = create(ReviewPage, {
      provide: MasteryClient,
      useValue: {
        reviews: jest.fn().mockResolvedValue({
          items: [card('l1'), card('l2')],
          nextDueAt: null,
          dueCount: 2,
        }),
        submitReview: jest
          .fn()
          .mockResolvedValueOnce(result(true))
          .mockResolvedValueOnce(result(false)),
      },
    });
    await page.load();
    page.canSubmit = () => true;
    await page.submit();
    page.next();
    expect(cues()).toEqual(['correct']);
    await page.submit();
    page.next();
    expect(cues()).toEqual(['correct', 'wrong', 'success']);
  });

  it('exercise: a failed attempt, a repeated pass, a rewarded pass, a lost worker', () => {
    const cmp = create(
      LessonExerciseComponent,
      { provide: ExercisesClient, useValue: { forLesson: jest.fn() } },
      { lessonId: 'l1' },
    );
    const apply = (view: object) => cmp.apply({ id: 'e1' }, view, null);
    apply({ verdict: 'FAIL', passed: false });
    apply({ verdict: 'PASS', passed: true });
    expect(cues()).toEqual(['wrong', 'success']);
    // The orchestrator plays the reward; our outage is not a wrong answer.
    apply({
      verdict: 'PASS',
      passed: true,
      reward: { xp: 5, coins: 1, totals: { totalXp: 5, coins: 1, level: 1 } },
    });
    apply({ verdict: 'ERROR', passed: false, status: 'WORKER_LOST' });
    expect(cues()).toHaveLength(2);
    expect(grant).toHaveBeenCalledTimes(1);
  });

  it('AI prompt: a failed attempt, then a pass without a reward', async () => {
    const res = (passed: boolean) => ({ passed, results: [], scorePct: 0 });
    const cmp = create(
      LessonAiPromptComponent,
      {
        provide: AiPromptsClient,
        useValue: {
          forLesson: jest.fn(),
          submit: jest
            .fn()
            .mockResolvedValueOnce(res(false))
            .mockResolvedValueOnce(res(true)),
        },
      },
      { lessonId: 'l1' },
    );
    cmp.prompt.set({ id: 'p1', attemptsUsed: 0 });
    await cmp.submit({ response: 'a', sourceEl: null });
    await cmp.submit({ response: 'b', sourceEl: null });
    expect(cues()).toEqual(['wrong', 'success']);
  });

  it('friends: a small cue for a nudge, a phrase for a new friend, none for a refusal', async () => {
    const page = create(FriendsPage, {
      provide: LeaguesClient,
      useValue: {
        friends: jest.fn().mockResolvedValue([]),
        friendRequests: jest.fn().mockResolvedValue([]),
        friendInvite: jest.fn().mockResolvedValue(null),
        respondRequest: jest.fn().mockResolvedValue(undefined),
        nudge: jest.fn().mockResolvedValue({ pushed: true }),
      },
    });
    await page.nudge({ userId: 'f1', displayName: 'Bia' });
    await page.respond({ id: 'r1', senderName: 'Caio' }, false);
    await page.respond({ id: 'r2', senderName: 'Dani' }, true);
    expect(cues()).toEqual(['toggle', 'success']);
  });
});
