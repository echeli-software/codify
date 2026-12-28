import { LiveAnnouncer } from '@angular/cdk/a11y';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonBackButton,
  IonContent,
} from '@ionic/angular/standalone';
import {
  ProblemDetailsError,
  MasteryClient,
  uuidV4,
  type ReviewCard,
  type ReviewResult,
} from '@codify/api-client';
import { RewardOrchestrator, SoundService } from '@codify/gamification-engine';
import type { LessonDoc, QuizAnswers } from '@codify/lesson-schema';
import { LessonBlockRenderer } from '@codify/ui-bootstrap';
import {
  AppButton,
  AppCard,
  AppSkeleton,
  CoinBadge,
  EmptyState,
  ErrorState,
  Icon,
  XpBadge,
} from '@codify/ui-ionic';
import { I18nService, LocalePipe, TranslatePipe } from '@codify/i18n';
import { OfflineGate } from '../platform/offline-gate.component.js';
import {
  AppToastService,
  errorMessageKey,
} from '../platform/app-toast.service.js';
import {
  RewardAnchorService,
  type RewardSlot,
} from '../components/reward-anchor.service.js';
import { rewardPayload } from '../components/reward-grant.js';
import { rewardCardLines } from '../components/reward-lines.js';
import { TelemetryService } from '../telemetry/telemetry.service.js';
import { allQuizzesAnswered } from './lesson/lesson-state.js';
import {
  REVIEW_BOXES,
  reviewOutcome,
  toReviewQuizView,
} from './review/review-session.js';

/**
 * Review session (docs/10 §7 spaced-repetition mastery checks): the due
 * cards one at a time — the lesson's quiz questions in the shared lesson
 * renderer, "Check" grades them on the server, the result shows the new
 * Leitner box and the topic's mastery, "Next" moves on. Online only.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonBackButton,
    IonContent,
    LessonBlockRenderer,
    AppButton,
    AppCard,
    AppSkeleton,
    CoinBadge,
    EmptyState,
    ErrorState,
    Icon,
    XpBadge,
    OfflineGate,
    LocalePipe,
    TranslatePipe,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button
            defaultHref="/skills"
            [text]="'common.back' | translate"
          />
        </ion-buttons>
        <ion-title>{{ 'student.review.title' | translate }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <div class="rv">
        <cdf-offline-gate capability="social">
          @if (loading()) {
            <cdf-app-skeleton shape="rect" [height]="280" />
          } @else if (errorKey(); as e) {
            <cdf-error-state
              scene="error"
              [description]="e | translate"
              (retry)="load()"
            />
          } @else if (card(); as c) {
            <p class="rv__progress" data-testid="review-progress">
              {{
                'student.review.progress'
                  | translate: { n: index() + 1, total: total() }
              }}
            </p>
            <cdf-app-card padding="normal">
              <article
                class="rv__card"
                data-testid="review-card"
                [attr.data-lesson]="c.lessonId"
                aria-labelledby="rv-lesson"
              >
                <header class="rv__head">
                  <p class="rv__muted">{{ c.courseTitle ?? c.courseSlug }}</p>
                  <h1 id="rv-lesson">
                    {{ c.lessonTitle ?? ('student.review.lesson' | translate) }}
                  </h1>
                  <div
                    class="rv__boxes"
                    role="img"
                    [attr.aria-label]="
                      'student.review.box' | translate: { box: shownBox() }
                    "
                  >
                    @for (b of boxes; track b) {
                      <span
                        class="rv__box"
                        [class.rv__box--on]="b <= shownBox()"
                        aria-hidden="true"
                      ></span>
                    }
                    <span class="rv__muted" aria-hidden="true">{{
                      'student.review.box' | translate: { box: shownBox() }
                    }}</span>
                  </div>
                </header>

                <cdf-lesson-block-renderer
                  [doc]="doc()"
                  [(quizAnswers)]="answers"
                  [quizResult]="quizView()"
                  [interactionDisabled]="submitting() || !!result()"
                />

                <!-- Read out by announce(), not by a live region here. -->
                @if (result(); as r) {
                  <div
                    class="rv__result"
                    data-testid="review-result"
                    [attr.data-passed]="r.passed"
                  >
                    <cdf-icon
                      [name]="r.passed ? 'check-circle' : 'x-circle'"
                      size="md"
                    />
                    <div>
                      <strong>{{
                        outcome()!.key | translate: outcome()!.params
                      }}</strong>
                      @for (t of r.topics; track t.categoryId ?? 'other') {
                        <p class="rv__muted" data-testid="review-mastery">
                          {{
                            'student.review.mastery'
                              | translate
                                : {
                                    topic:
                                      t.name ??
                                      ('student.skills.other' | translate),
                                    level:
                                      ('student.skills.level.' + t.mastery
                                      | translate),
                                  }
                          }}
                        </p>
                      }
                      @if (reward(); as w) {
                        <!-- The shell reads the reward out. -->
                        <div
                          class="rv__reward"
                          data-testid="review-reward"
                          aria-hidden="true"
                        >
                          @if (w.xp > 0) {
                            <cdf-xp-badge
                              [value]="w.xp"
                              size="sm"
                              tone="gain"
                            />
                          }
                          @if (w.coins > 0) {
                            <cdf-coin-badge
                              [value]="w.coins"
                              size="sm"
                              tone="gain"
                            />
                          }
                          @for (line of rewardLines(); track $index) {
                            <p [class.rv__muted]="line.muted">
                              {{ line.text }}
                            </p>
                          }
                        </div>
                      }
                    </div>
                  </div>
                }

                <div class="rv__actions" #actions>
                  @if (result()) {
                    <cdf-app-button
                      kind="primary"
                      (buttonClick)="next()"
                      data-testid="review-next"
                    >
                      {{
                        (index() + 1 < total()
                          ? 'student.review.next'
                          : 'student.review.finish'
                        ) | translate
                      }}
                    </cdf-app-button>
                  } @else {
                    <cdf-app-button
                      kind="primary"
                      [disabled]="!canSubmit()"
                      [loading]="submitting()"
                      (buttonClick)="submit()"
                      data-testid="review-submit"
                    >
                      {{ 'student.review.check' | translate }}
                    </cdf-app-button>
                    @if (!canSubmit() && !submitting()) {
                      <span class="rv__muted">{{
                        'student.review.answerAll' | translate
                      }}</span>
                    }
                  }
                </div>
              </article>
            </cdf-app-card>
          } @else {
            <cdf-empty-state
              scene="allDone"
              data-testid="review-done"
              [title]="
                (reviewed()
                  ? 'student.review.doneTitle'
                  : 'student.review.noneTitle'
                ) | translate
              "
              [description]="
                reviewed()
                  ? ('student.review.doneBody'
                    | translate: { passed: passedCount(), total: reviewed() })
                  : ('student.review.noneBody' | translate)
              "
            />
            @if (nextDueAt(); as at) {
              <p class="rv__muted rv__center" data-testid="review-next-due">
                {{
                  'student.review.nextDue'
                    | translate: { when: (at | locale: 'relative') }
                }}
              </p>
            }
            <div class="rv__actions rv__center">
              @if (moreDue()) {
                <cdf-app-button kind="primary" (buttonClick)="load()">
                  {{ 'student.review.more' | translate }}
                </cdf-app-button>
              }
              <cdf-app-button kind="secondary" routerLink="/skills">
                {{ 'student.review.backToSkills' | translate }}
              </cdf-app-button>
            </div>
          }
        </cdf-offline-gate>
      </div>
    </ion-content>
  `,
  styles: [
    `
      .rv {
        max-width: 760px;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: var(--cdf-space-3);
      }
      .rv__progress,
      .rv__muted {
        color: var(--cdf-color-text-muted);
        font-size: var(--cdf-font-size-sm);
        margin: 0;
      }
      .rv__head h1 {
        margin: 2px 0 var(--cdf-space-2);
        font-size: var(--cdf-font-size-lg);
      }
      .rv__boxes {
        display: flex;
        gap: 6px;
        align-items: center;
        margin-bottom: var(--cdf-space-3);
      }
      .rv__box {
        width: 18px;
        height: 18px;
        border-radius: 5px;
        border: 2px solid var(--cdf-color-border);
      }
      .rv__box--on {
        background: var(--cdf-color-primary);
        border-color: var(--cdf-color-primary);
      }
      .rv__result {
        display: flex;
        gap: var(--cdf-space-2);
        align-items: flex-start;
        margin-top: var(--cdf-space-3);
        padding: var(--cdf-space-3);
        border-radius: 12px;
        background: var(--cdf-color-surface-2, rgba(0, 0, 0, 0.04));
      }
      .rv__result[data-passed='true'] strong {
        color: var(--cdf-color-success);
      }
      .rv__result[data-passed='false'] strong {
        color: var(--cdf-color-danger);
      }
      .rv__result p {
        margin: 4px 0 0;
      }
      .rv__reward {
        display: flex;
        flex-wrap: wrap;
        gap: var(--cdf-space-2);
        margin-top: var(--cdf-space-2);
        font-size: var(--cdf-font-size-sm);
        font-weight: 600;
      }
      .rv__reward p {
        flex-basis: 100%;
        margin: 0;
      }
      .rv__actions {
        display: flex;
        gap: var(--cdf-space-2);
        align-items: center;
        flex-wrap: wrap;
        margin-top: var(--cdf-space-3);
      }
      .rv__center {
        justify-content: center;
        text-align: center;
      }
    `,
  ],
})
export class ReviewPage {
  private readonly client = inject(MasteryClient);
  private readonly announcer = inject(LiveAnnouncer);
  private readonly toast = inject(AppToastService);
  private readonly sound = inject(SoundService);
  private readonly rewards = inject(RewardOrchestrator);
  private readonly anchor = inject(RewardAnchorService);
  private readonly i18n = inject(I18nService);
  /** Ionic can keep the page mounted behind another tab. */
  private onScreen = true;
  private claimed: RewardSlot | null = null;
  /** The reward of this result, drawn in it: a toast would cover "Next". */
  protected readonly reward = computed(() => this.slot()());
  /** One per result, so a late reward never lands in the next one. */
  private readonly slot = signal<RewardSlot>(signal(null));
  protected readonly rewardLines = computed(() => {
    const r = this.reward();
    this.i18n.currentLocale();
    return r ? rewardCardLines(r, (k, p) => this.i18n.t(k, p)) : [];
  });
  private readonly actions = viewChild<ElementRef<HTMLElement>>('actions');
  private readonly telemetry = inject(TelemetryService);

  protected readonly boxes = REVIEW_BOXES;
  protected readonly loading = signal(true);
  protected readonly errorKey = signal<string | null>(null);
  protected readonly items = signal<ReviewCard[]>([]);
  protected readonly index = signal(0);
  protected readonly answers = signal<QuizAnswers>({});
  protected readonly result = signal<ReviewResult | null>(null);
  protected readonly submitting = signal(false);
  protected readonly nextDueAt = signal<string | null>(null);
  /** Cards still due after the last graded one (beyond this page). */
  private readonly dueLeft = signal(0);
  protected readonly reviewed = signal(0);
  protected readonly passedCount = signal(0);
  /** One per card, so checking again after a lost answer pays and shows once. */
  private requestKey = uuidV4();

  protected readonly total = computed(() => this.items().length);
  protected readonly card = computed(() => this.items()[this.index()] ?? null);
  protected readonly doc = computed(
    () => (this.card()?.doc ?? null) as LessonDoc | null,
  );
  protected readonly shownBox = computed(
    () => this.result()?.card.box ?? this.card()?.box ?? 1,
  );
  protected readonly quizView = computed(() => {
    const r = this.result();
    return r ? toReviewQuizView(r) : null;
  });
  protected readonly outcome = computed(() => {
    const r = this.result();
    return r ? reviewOutcome(r) : null;
  });
  protected readonly canSubmit = computed(
    () => !this.submitting() && allQuizzesAnswered(this.doc(), this.answers()),
  );
  protected readonly moreDue = computed(
    () => this.reviewed() > 0 && this.dueLeft() > 0,
  );

  constructor() {
    void this.load();
    inject(DestroyRef).onDestroy(() => this.ionViewWillLeave());
  }

  ionViewWillEnter(): void {
    this.onScreen = true;
  }

  /** Left before it was read: the toast shows it on the next page. */
  ionViewWillLeave(): void {
    this.onScreen = false;
    if (this.claimed) this.anchor.release(this.claimed);
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.errorKey.set(null);
    try {
      const q = await this.client.reviews();
      this.items.set(q.items);
      this.nextDueAt.set(q.nextDueAt);
      this.dueLeft.set(q.dueCount);
      this.index.set(0);
      this.reset();
    } catch (err) {
      this.errorKey.set(errorMessageKey(err));
    } finally {
      this.loading.set(false);
    }
  }

  protected async submit(): Promise<void> {
    const c = this.card();
    if (!c || !this.canSubmit()) return;
    this.submitting.set(true);
    try {
      const r = await this.client.submitReview(
        c.lessonId,
        this.answers(),
        this.requestKey,
      );
      // After a lost answer the marks belong to what was sent first.
      this.answers.set(r.answers);
      this.result.set(r);
      this.dueLeft.set(r.dueCount);
      this.reviewed.update((n) => n + 1);
      if (r.passed) this.passedCount.update((n) => n + 1);
      this.sound.playCue(r.passed ? 'correct' : 'wrong');
      this.announce(r);
      this.celebrate(r);
      this.telemetry.track('review_completed', {
        lessonId: c.lessonId,
        passed: r.passed,
        scorePct: r.scorePct,
        box: r.card.box,
      });
    } catch (err) {
      this.toast.error(err);
      // Reviewed already (another tab or device): move on to what is due.
      if (err instanceof ProblemDetailsError && err.status === 409)
        await this.load();
    } finally {
      this.submitting.set(false);
    }
  }

  /**
   * The result as text. The answers lock in the same moment, and TalkBack
   * then skips a live region that changes with them: the announcer waits a
   * little. The reward has its own region in the shell.
   */
  private announce(r: ReviewResult): void {
    const t = (k: string, p?: Record<string, unknown>) => this.i18n.t(k, p);
    const o = reviewOutcome(r);
    const topics = r.topics.map((x) =>
      t('student.review.mastery', {
        topic: x.name ?? t('student.skills.other'),
        level: t('student.skills.level.' + x.mastery),
      }),
    );
    void this.announcer.announce([t(o.key, o.params), ...topics].join(' '));
  }

  /**
   * A pass past the daily limit pays nothing: only show it when something
   * else happened (a streak day, a quest). Silent: the result has its cue.
   */
  private celebrate({ reward: r }: ReviewResult): void {
    if (!r) return;
    const quiet =
      r.xp <= 0 &&
      r.coins <= 0 &&
      !r.streak?.extended &&
      !r.streakMilestone &&
      !r.questsCompleted?.length;
    if (quiet) return;
    // An answer that arrives after the learner left is for the toast.
    if (this.onScreen) {
      this.claimed = this.slot();
      this.anchor.claim(this.claimed);
    }
    void this.rewards.grant(
      rewardPayload('review', r, [], this.actions()?.nativeElement ?? null),
    );
  }

  protected next(): void {
    this.index.update((i) => i + 1);
    this.reset();
    if (this.index() < this.total()) return;
    this.sound.playCue('success');
    void this.refreshSummary();
  }

  /** At the end: what is still due, and when the next card comes up. */
  private async refreshSummary(): Promise<void> {
    try {
      const q = await this.client.reviews(1);
      this.nextDueAt.set(q.nextDueAt);
      this.dueLeft.set(q.dueCount);
    } catch {
      /* the summary is informative only */
    }
  }

  private reset(): void {
    this.requestKey = uuidV4();
    this.answers.set({});
    this.result.set(null);
    // Not drawn yet: the toast shows it. Drawn: keep the claim, or the toast
    // would come up again over the next question.
    if (!this.reward()) this.anchor.release(this.slot());
    this.slot.set(signal(null));
  }
}
