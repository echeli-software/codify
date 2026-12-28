import { LiveAnnouncer } from '@angular/cdk/a11y';
import { TestBed } from '@angular/core/testing';
import { MasteryClient, ProblemDetailsError } from '@codify/api-client';
import { RewardOrchestrator, SoundService } from '@codify/gamification-engine';
import { I18nService } from '@codify/i18n';
import { AppToastService } from '../platform/app-toast.service';
import { RewardAnchorService } from '../components/reward-anchor.service';
import { TelemetryService } from '../telemetry/telemetry.service';
import { ReviewPage } from './review.page';

const doc = {
  type: 'doc',
  version: 1,
  content: [
    {
      type: 'quiz',
      attrs: {
        id: 'q1',
        question: 'Q?',
        kind: 'single',
        options: [
          { id: 'a', text: 'A' },
          { id: 'b', text: 'B' },
        ],
      },
    },
  ],
};
const reward = (over = {}) => ({
  xp: 5,
  coins: 0,
  multiplier: 1,
  breakdown: [],
  totals: { totalXp: 105, coins: 20, level: 2 },
  levelUp: null,
  streak: { currentDays: 3, freezesAvailable: 0, extended: false },
  ...over,
});

async function mount(result: unknown) {
  const client = {
    reviews: jest.fn(async () => ({
      dueCount: 1,
      nextDueAt: null,
      items: [{ lessonId: 'l1', box: 1, doc }],
    })),
    submitReview: jest.fn(async (..._args: unknown[]) => result),
  };
  const rewards = { grant: jest.fn(async () => ({})) };
  const sound = { playCue: jest.fn() };
  const toast = { error: jest.fn() };
  TestBed.configureTestingModule({
    providers: [
      { provide: MasteryClient, useValue: client },
      { provide: RewardOrchestrator, useValue: rewards },
      {
        provide: I18nService,
        useValue: { currentLocale: () => 'en-US', t: (k: string) => k },
      },
      { provide: SoundService, useValue: sound },
      { provide: AppToastService, useValue: toast },
      { provide: TelemetryService, useValue: { track: jest.fn() } },
    ],
  }).overrideComponent(ReviewPage, { set: { template: '', imports: [] } });
  const page = TestBed.createComponent(ReviewPage).componentInstance as any;
  await new Promise((r) => setTimeout(r));
  page.answers.set({ q1: ['a'] });
  return { page, client, rewards, sound, toast };
}
const passed = (r: unknown) => ({
  passed: true,
  scorePct: 100,
  dueCount: 0,
  card: { box: 2 },
  answers: { q1: ['a'] },
  topics: [{ categoryId: 'c', name: 'Git', mastery: 'learning' }],
  reward: r,
});

describe('ReviewPage rewards (docs/07 §2)', () => {
  it('celebrates a paid review, with one cue: the result', async () => {
    const { page, rewards, sound } = await mount(passed(reward()));
    await page.submit();
    expect(rewards.grant).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'review',
        canonical: expect.objectContaining({ xp: 5, coins: 0 }),
      }),
    );
    expect(sound.playCue.mock.calls).toEqual([['correct']]);
    // Drawn in the result, not in a toast over the Next button.
    const anchor = TestBed.inject(RewardAnchorService);
    anchor.take({ kinds: ['review'], xp: 5 } as never);
    expect(page.reward().xp).toBe(5);
    page.next();
    expect(page.reward()).toBeNull();
    // Read already: it stays claimed, so no toast covers the next question.
    expect(anchor.active()).not.toBeNull();
    page.ionViewWillLeave();
    expect(anchor.active()).toBeNull();
  });

  it('reads the result out: it locks the answers, so no live region', async () => {
    const { page } = await mount(passed(null));
    const say = jest.spyOn(TestBed.inject(LiveAnnouncer), 'announce');
    await page.submit();
    expect(say).toHaveBeenCalledTimes(1);
    expect(say.mock.calls[0][0]).toContain('student.review.mastery');
  });

  it('a reward still on its way goes to the toast, not the next result', async () => {
    const { page } = await mount(passed(reward()));
    await page.submit();
    page.next(); // before the counters finished
    const anchor = TestBed.inject(RewardAnchorService);
    expect(anchor.take({ kinds: ['review'], xp: 5 } as never)).toBeNull();
    expect(page.reward()).toBeNull();
  });

  it('says nothing past the daily limit, unless something else happened', async () => {
    const { page, rewards } = await mount(passed(reward({ xp: 0 })));
    await page.submit();
    expect(rewards.grant).not.toHaveBeenCalled();
    page.celebrate(
      passed(reward({ xp: 0, streak: { currentDays: 4, extended: true } })),
    );
    expect(rewards.grant).toHaveBeenCalledTimes(1);
  });

  it('leaves the reward to the toast when the learner left meanwhile', async () => {
    const { page, rewards } = await mount(passed(reward()));
    const checking = page.submit();
    page.ionViewWillLeave();
    await checking;
    expect(rewards.grant).toHaveBeenCalledTimes(1);
    expect(TestBed.inject(RewardAnchorService).active()).toBeNull();
  });

  it('marks the answers that were graded, not later changes', async () => {
    const { page } = await mount(passed(reward()));
    page.answers.set({ q1: ['b'] });
    await page.submit();
    expect(page.answers()).toEqual({ q1: ['a'] });
  });

  it('a miss shows no reward', async () => {
    const { page, rewards, sound } = await mount({
      ...passed(null),
      passed: false,
    });
    await page.submit();
    expect(rewards.grant).not.toHaveBeenCalled();
    expect(sound.playCue).toHaveBeenCalledWith('wrong');
  });

  it('checks again with the same key after a lost answer, a new one per card', async () => {
    const { page, client } = await mount(passed(reward()));
    client.submitReview.mockRejectedValueOnce(new Error('offline'));
    await page.submit();
    await page.submit();
    const [lost, again] = client.submitReview.mock.calls.map((c) => c[2]);
    expect(again).toBe(lost);
    page.next();
    expect(page.requestKey).not.toBe(lost);
  });

  it('reviewed on another device: loads what is still due', async () => {
    const { page, client } = await mount(null);
    client.submitReview.mockRejectedValueOnce(
      new ProblemDetailsError({ status: 409, title: 'Conflict' } as never),
    );
    await page.submit();
    expect(client.reviews).toHaveBeenCalledTimes(2);
  });
});
