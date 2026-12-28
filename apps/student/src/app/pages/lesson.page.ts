import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonBackButton,
  IonContent,
  IonFooter,
} from '@ionic/angular/standalone';
import {
  CoursesClient,
  LessonsClient,
  PlansClient,
  ProgressClient,
  QuizzesClient,
  type CompleteLessonResponse,
  type CourseDetail,
  type CourseProgressResponse,
  type Lesson,
  type PassedQuizAttempt,
  type PetGrowth,
  type Plan,
  type QuizAttemptResult,
} from '@codify/api-client';
import { formatPrice } from '@codify/billing';
import {
  LessonBlockRenderer,
  LessonRefSlot,
  type LessonQuizResult,
} from '@codify/ui-bootstrap';
import type { LessonDoc, QuizAnswers } from '@codify/lesson-schema';
import {
  HapticsService,
  MotionAndSoundService,
  RewardOrchestrator,
  SoundService,
  confettiBurst,
  type RewardToastEvent,
} from '@codify/gamification-engine';
import { AuthService } from '@codify/auth';
import { I18nService, TranslatePipe } from '@codify/i18n';
import {
  AppButton,
  AppCard,
  AppSkeleton,
  BottomSheet,
  CoinBadge,
  EmptyState,
  ErrorState,
  Icon,
  MONACO_LOADER,
  OfflineState,
  PaywallSheet,
  PetReactionService,
  XpBadge,
  type PaywallContent,
} from '@codify/ui-ionic';
import {
  OfflineSyncService,
  type QuizSubmitOutcome,
} from '../offline/offline-sync.service.js';
import { loadResponse, saveResponse } from '../offline/response-cache.js';
import { DownloadService } from '../offline/download.service.js';
import { IdentityCacheService } from '../offline/identity-cache.service.js';
import { ActivePetService } from '../pets/active-pet.service.js';
import { clearStarterNestLater } from '../components/starter-nest-prompt.component.js';
import { NetworkStatusService } from '../offline/network-status.service.js';
import {
  AppToastService,
  errorMessageKey,
} from '../platform/app-toast.service.js';
import { TelemetryService } from '../telemetry/telemetry.service.js';
import {
  LessonExerciseComponent,
  type RunnerCompletion,
} from '../components/lesson-exercise.component.js';
import { LessonAiPromptComponent } from '../components/lesson-ai-prompt.component.js';
import { LessonScenarioComponent } from '../components/lesson-scenario.component.js';
import { rewardPayload } from '../components/reward-grant.js';
import { RewardAnchorService } from '../components/reward-anchor.service.js';
import { runnerError } from '../components/runner-errors.js';
import { paywallRows } from './shared/plan-view.js';
import {
  allQuizzesAnswered,
  classifyLoadError,
  hasReadableContent,
  hasRefBlocks,
  isInteractiveType,
  lessonFromBundle,
  quizIds,
  requiredPlansFrom,
  toQuizView,
  type LessonViewState,
  type RequiredPlan,
} from './lesson/lesson-state.js';
import { provideNativeLessonImages } from '../offline/native-lesson-images.js';
import { LessonOutline } from '../components/lesson-outline.component.js';
import { loadCourse, saveCourse } from './shared/course-cache.js';
import {
  TEXT_SCALES,
  buildOutline,
  lessonNeighbours,
  readTextSize,
  textScale,
  writeTextSize,
  type OutlineModule,
  type TextSizeId,
} from './lesson/lesson-nav.js';
import { StudyBuddy } from './lesson/study-buddy.component.js';
import { LessonCompletionCard } from './lesson/lesson-completion-card.component.js';
import type { ConfirmsExit } from './lesson/lesson-exit.guard.js';
import {
  QuizCheckStore,
  checkQuiz,
  comboCount,
  type QuizChecks,
} from './lesson/quiz-checks.js';
import {
  COMBO_CHIP_MS,
  COMBO_CONFETTI,
  COMBO_MIN,
  buddyLine,
  lockedAnswers,
  restoreChecks,
  rightChecks,
  scrollRatio,
} from './lesson/lesson-quiz-flow.js';
import { LessonProgress } from './lesson/lesson-progress.component.js';
import { ShellBreadcrumbs } from '../components/shell-breadcrumbs.service.js';
import { PromoBadge } from '../components/promotions/promo-badge.component.js';

interface Completion {
  xp: number;
  coins: number;
  queued: boolean;
  /** The pet that grew with this completion (only right after it). */
  pet?: PetGrowth | null;
}

/** A passed quiz to look back at, with what its lesson paid. */
interface StudyCopy {
  attempt: PassedQuizAttempt;
  xp: number;
  coins: number;
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** How long a quiz waits to learn whether it is finished, before it opens. */
const STUDY_WAIT_MS = 4000;

interface Neighbour {
  id: string;
  title: string;
}

/**
 * Lesson player (docs/05 §4, docs/06). Renders the `LessonDoc` with the
 * shared `LessonBlockRenderer`; quiz blocks are answered inline and graded
 * by the server through `OfflineSyncService.submitQuiz` (queued + checked
 * locally when offline). A completed quiz opens as a study page: the answers
 * that passed, the right ones and every explanation, with "Practice again". Exercise / AI-prompt / scenario / capstone lessons
 * mount their runner by lesson type, or wherever the doc has a ref block.
 *
 * Distinct states: 402 → paywall with the plans that unlock the lesson;
 * 404 → not found; offline and not downloaded → offline state; anything
 * else → retryable error. Rewards play once through `RewardOrchestrator`
 * with the server's canonical totals; the completion card draws them, not
 * the toast (`RewardAnchorService`).
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  // docs/16 §8: downloaded lesson images render from the device on native.
  // docs/05 Exercise: Monaco for the code editor, as a lazy chunk.
  providers: [
    provideNativeLessonImages(),
    {
      provide: MONACO_LOADER,
      useValue: () => import('../components/code-editor/monaco-setup'),
    },
  ],
  imports: [
    PromoBadge,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonBackButton,
    IonContent,
    IonFooter,
    AppButton,
    AppCard,
    AppSkeleton,
    BottomSheet,
    CoinBadge,
    EmptyState,
    ErrorState,
    Icon,
    OfflineState,
    PaywallSheet,
    XpBadge,
    LessonBlockRenderer,
    LessonRefSlot,
    LessonExerciseComponent,
    LessonCompletionCard,
    StudyBuddy,
    LessonAiPromptComponent,
    LessonScenarioComponent,
    LessonOutline,
    LessonProgress,
    TranslatePipe,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button
            [defaultHref]="backHref()"
            text=""
            [attr.aria-label]="'common.back' | translate"
          />
        </ion-buttons>
        <!-- Focus mode: the bar replaces the title (it is the article h1). -->
        @if (state() === 'ready') {
          <cdf-lesson-progress
            class="lp__bar"
            data-testid="lesson-progress"
            [bold]="true"
            [value]="progress()"
            [pulse]="progressPulse()"
          />
        } @else {
          <ion-title>{{
            lesson()?.title ?? ('student.lesson.title' | translate)
          }}</ion-title>
        }
        <ion-buttons slot="end">
          @if (outline().length > 0) {
            <button
              type="button"
              class="lp__tool lp__tool--outline"
              data-testid="lesson-outline-btn"
              [attr.aria-label]="'student.lesson.outline' | translate"
              [attr.aria-expanded]="outlineOpen()"
              (click)="outlineOpen.set(true)"
            >
              <cdf-icon name="apps" size="md" />
            </button>
          }
          <button
            type="button"
            class="lp__tool"
            data-testid="lesson-settings-btn"
            [attr.aria-label]="'student.lesson.settings.title' | translate"
            [attr.aria-expanded]="settingsOpen()"
            (click)="settingsOpen.set(true)"
          >
            <cdf-icon name="settings" size="md" />
          </button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content
      class="ion-padding"
      [scrollEvents]="state() === 'ready' && !isQuiz()"
      (ionScroll)="onScroll($event)"
    >
      @if (combo(); as n) {
        <div
          slot="fixed"
          class="lp__combo"
          [class.lp__combo--still]="motion.reducedMotion()"
          role="status"
          data-testid="quiz-combo"
        >
          <cdf-icon name="flame" size="sm" />
          {{ 'student.lesson.quiz.combo' | translate: { count: n } }}
        </div>
      }
      <div class="lp-layout" [class.lp-layout--rail]="outline().length > 0">
        @if (outline().length > 0) {
          <aside class="lp-rail" data-testid="lesson-rail">
            @if (state() === 'ready') {
              <div class="lp-rail__progress" data-testid="lesson-rail-progress">
                <div class="lp-rail__progress-label">
                  <span>{{ 'student.lesson.progress' | translate }}</span>
                  <span>{{ progressPct() }}%</span>
                </div>
                <cdf-lesson-progress
                  [value]="progress()"
                  [pulse]="progressPulse()"
                />
              </div>
            }
            <cdf-lesson-outline [modules]="outline()" />
          </aside>
        }
        <div class="lp" [attr.data-state]="state()" data-testid="lesson-page">
          @switch (state()) {
            @case ('loading') {
              <div class="lp__skel" aria-busy="true">
                <cdf-app-skeleton shape="text" />
                <cdf-app-skeleton shape="text" />
                <cdf-app-skeleton shape="rect" [height]="160" />
              </div>
            }
            @case ('paywall') {
              <cdf-app-card
                padding="spacious"
                class="lp__paywall"
                data-testid="lesson-paywall"
              >
                <cdf-icon name="shield" size="lg" />
                <h1>{{ 'student.lesson.paywall.title' | translate }}</h1>
                <p>{{ 'student.lesson.paywall.body' | translate }}</p>
                @if (requiredPlans().length > 0) {
                  <ul class="lp__plans" data-testid="lesson-required-plans">
                    @for (p of requiredPlans(); track p.id) {
                      <li [attr.data-plan-id]="p.id">{{ p.name }}</li>
                    }
                  </ul>
                }
                <div class="lp__actions">
                  <cdf-app-button
                    kind="primary"
                    (buttonClick)="openPaywall(true)"
                    data-testid="paywall-cta"
                  >
                    {{ 'student.lesson.paywall.cta' | translate }}
                  </cdf-app-button>
                  <cdf-app-button kind="ghost" [routerLink]="backHref()">
                    {{ 'student.lesson.backToCourse' | translate }}
                  </cdf-app-button>
                </div>
              </cdf-app-card>
            }
            @case ('notFound') {
              <cdf-empty-state
                scene="notFound"
                data-testid="lesson-not-found"
                [title]="'student.lesson.notFound.title' | translate"
                [description]="'student.lesson.notFound.body' | translate"
              >
                <cdf-app-button kind="primary" routerLink="/catalog">{{
                  'student.myCourses.browse' | translate
                }}</cdf-app-button>
              </cdf-empty-state>
            }
            @case ('offlineMissing') {
              <cdf-offline-state
                scene="offline"
                data-testid="lesson-offline"
                [title]="'student.lesson.offline.title' | translate"
                [description]="'student.lesson.offline.body' | translate"
                [hasDownloads]="downloads.downloads().length > 0"
                [queued]="sync.pendingCount()"
                (retry)="reload()"
                (openDownloads)="openDownloads()"
              />
            }
            @case ('error') {
              <cdf-error-state
                scene="error"
                data-testid="lesson-error"
                [title]="'student.lesson.error.title' | translate"
                [description]="
                  errorKey() ?? 'studentPlatform.errors.unknown' | translate
                "
                (retry)="reload()"
              />
            }
            @case ('ready') {
              @if (lesson(); as l) {
                <article
                  class="lp__article"
                  data-testid="lesson-article"
                  [attr.data-lesson-type]="l.type"
                >
                  @if (fromCache()) {
                    <p class="lp__offline" data-testid="offline-read">
                      <cdf-icon name="cloud-offline" size="xs" />
                      {{ 'student.lesson.readingOffline' | translate }}
                    </p>
                  }
                  <header class="lp__head">
                    @if (position(); as pos) {
                      <p class="lp__eyebrow">
                        {{ 'student.lesson.position' | translate: pos }}
                      </p>
                    }
                    <h1>{{ l.title }}</h1>
                    <cdf-promo-badge
                      [courseId]="l.courseId"
                      [lessonId]="l.id"
                    />
                    <p class="lp__meta">
                      @if (l.estimatedMinutes) {
                        <span
                          ><cdf-icon name="hourglass" size="xs" />
                          {{
                            'ui.duration.minutes'
                              | translate: { m: l.estimatedMinutes }
                          }}</span
                        >
                      }
                      <cdf-xp-badge [value]="l.baseXp" size="sm" />
                      <cdf-coin-badge [value]="l.baseCoins" size="sm" />
                    </p>
                  </header>

                  @if (showDoc()) {
                    <div
                      class="lp__body"
                      data-testid="lesson-body"
                      [attr.data-text-size]="textSize()"
                      [style.zoom]="scale()"
                    >
                      <cdf-lesson-block-renderer
                        [doc]="doc()"
                        [(quizAnswers)]="answers"
                        [quizResult]="quizResult()"
                        [interactionDisabled]="submittingQuiz()"
                        [checkEnabled]="checkEnabled()"
                        [quizChecks]="checks()"
                        (quizCheck)="onQuizCheck($event)"
                      >
                        <ng-template cdfLessonRef let-ref>
                          @switch (ref.kind) {
                            @case ('exercise') {
                              <cdf-lesson-exercise
                                [lessonId]="l.id"
                                (completed)="onRunnerCompleted($event)"
                                (paywall)="onRunnerPaywall($event)"
                              />
                            }
                            @case ('aiPrompt') {
                              <cdf-lesson-ai-prompt
                                [lessonId]="l.id"
                                (completed)="onRunnerCompleted($event)"
                                (paywall)="onRunnerPaywall($event)"
                              />
                            }
                            @case ('scenario') {
                              <cdf-lesson-scenario
                                [lessonId]="l.id"
                                [lessonTitle]="l.title"
                                [estimate]="{
                                  xp: l.baseXp,
                                  coins: l.baseCoins,
                                }"
                                (completed)="onRunnerCompleted($event)"
                                (paywall)="onRunnerPaywall($event)"
                              />
                            }
                          }
                        </ng-template>
                      </cdf-lesson-block-renderer>
                    </div>
                  }

                  @if (runnerByType(); as kind) {
                    <section
                      class="lp__runner"
                      [attr.aria-label]="
                        'student.lesson.runnerLabel.' + kind | translate
                      "
                    >
                      @switch (kind) {
                        @case ('exercise') {
                          <cdf-lesson-exercise
                            [lessonId]="l.id"
                            (completed)="onRunnerCompleted($event)"
                            (paywall)="onRunnerPaywall($event)"
                          />
                        }
                        @case ('aiPrompt') {
                          <cdf-lesson-ai-prompt
                            [lessonId]="l.id"
                            (completed)="onRunnerCompleted($event)"
                            (paywall)="onRunnerPaywall($event)"
                          />
                        }
                        @case ('scenario') {
                          <cdf-lesson-scenario
                            [lessonId]="l.id"
                            [lessonTitle]="l.title"
                            [estimate]="{ xp: l.baseXp, coins: l.baseCoins }"
                            (completed)="onRunnerCompleted($event)"
                            (paywall)="onRunnerPaywall($event)"
                          />
                        }
                      }
                    </section>
                  }

                  <!-- There before its text, or it is not read out. -->
                  <div aria-live="polite">
                    @if (quizFeedback(); as fb) {
                      <div
                        class="lp__quiz-result"
                        data-testid="quiz-result"
                        [attr.data-passed]="fb.passed"
                      >
                        <cdf-icon
                          [name]="fb.passed ? 'check-circle' : 'x-circle'"
                          size="md"
                        />
                        <span>{{ fb.key | translate: fb.params }}</span>
                      </div>
                    }
                  </div>
                </article>
              }
            }
          }
        </div>
      </div>

      <cdf-bottom-sheet
        [(open)]="outlineOpen"
        [title]="'student.lesson.outline' | translate"
      >
        <cdf-lesson-outline
          [modules]="outline()"
          (navigated)="outlineOpen.set(false)"
        />
      </cdf-bottom-sheet>

      <cdf-bottom-sheet
        [(open)]="settingsOpen"
        [title]="'student.lesson.settings.title' | translate"
      >
        <fieldset class="lp__setting" data-testid="lesson-text-size">
          <legend>{{ 'student.lesson.settings.textSize' | translate }}</legend>
          <div class="lp__sizes" role="radiogroup">
            @for (t of textScales; track t.id) {
              <label class="lp__size">
                <input
                  type="radio"
                  name="lp-text-size"
                  [value]="t.id"
                  [checked]="textSize() === t.id"
                  (change)="setTextSize(t.id)"
                />
                <span [style.font-size.em]="t.scale">{{
                  'student.lesson.settings.size.' + t.id | translate
                }}</span>
              </label>
            }
          </div>
        </fieldset>
        <label class="lp__toggle">
          <input
            type="checkbox"
            data-testid="lesson-sound-toggle"
            [checked]="sound.soundEnabled()"
            (change)="setSound($any($event.target).checked)"
          />
          <span>{{ 'student.lesson.settings.sound' | translate }}</span>
        </label>
        <label class="lp__toggle">
          <input
            type="checkbox"
            data-testid="lesson-haptics-toggle"
            [checked]="motion.hapticsEnabled()"
            (change)="setHaptics($any($event.target).checked)"
          />
          <span>{{ 'student.lesson.settings.haptics' | translate }}</span>
        </label>
      </cdf-bottom-sheet>

      <cdf-bottom-sheet
        [(open)]="exitOpen"
        (openChange)="!$event && resolveExit(false)"
        [title]="'student.lesson.exit.title' | translate"
      >
        <p>{{ 'student.lesson.exit.body' | translate }}</p>
        <div sheetFooter class="lp__exit">
          <cdf-app-button kind="ghost" (buttonClick)="resolveExit(false)">
            {{ 'student.lesson.exit.stay' | translate }}
          </cdf-app-button>
          <cdf-app-button
            kind="danger"
            data-testid="lesson-exit-confirm"
            (buttonClick)="resolveExit(true)"
          >
            {{ 'student.lesson.exit.leave' | translate }}
          </cdf-app-button>
        </div>
      </cdf-bottom-sheet>

      @if (paywallContent(); as pc) {
        <cdf-paywall-sheet
          reason="lesson-locked"
          [open]="paywallOpen()"
          [content]="pc"
          (dismissed)="paywallOpen.set(false)"
          (selected)="choosePlan($event)"
        />
      }
    </ion-content>

    @if (state() === 'ready' && lesson()) {
      <ion-footer>
        <ion-toolbar>
          <div class="lp__cta" [class.lp__cta--practice]="practising()">
            @if (!practising() && completion(); as c) {
              <cdf-lesson-completion-card
                [xp]="c.xp"
                [coins]="c.coins"
                [queued]="c.queued"
                [scorePct]="isQuiz() ? (quizResult()?.scorePct ?? null) : null"
                [pet]="c.pet ?? null"
                [reward]="cardReward()"
              />
              @if (c.queued) {
                <small class="lp__hint" data-testid="lesson-estimated">{{
                  'student.lesson.willSyncEstimated' | translate
                }}</small>
              }
              @if (firstPetWaiting()) {
                <cdf-app-button
                  kind="primary"
                  (buttonClick)="meetFirstPet()"
                  data-testid="first-pet"
                >
                  {{ 'student.lesson.firstPet' | translate }}
                </cdf-app-button>
              }
              @if (next(); as n) {
                <cdf-app-button
                  [kind]="firstPetWaiting() ? 'ghost' : 'primary'"
                  [routerLink]="['/lessons', n.id]"
                  data-testid="next-lesson"
                >
                  {{ 'student.lesson.next' | translate }}
                  <cdf-icon name="arrow-forward" size="sm" />
                </cdf-app-button>
              } @else {
                <cdf-app-button kind="secondary" [routerLink]="backHref()">
                  {{ 'student.lesson.backToCourse' | translate }}
                </cdf-app-button>
              }
              @if (canPractise()) {
                <cdf-app-button
                  kind="ghost"
                  (buttonClick)="startPractice()"
                  data-testid="quiz-practice"
                >
                  {{ 'student.lesson.quiz.practice' | translate }}
                </cdf-app-button>
              }
            } @else if (isQuiz()) {
              @if (instantChecks() && !quizQueued()) {
                <cdf-study-buddy [line]="buddy()" />
              }
              @if (quizResult() && !quizResult()!.passed) {
                <cdf-app-button
                  kind="primary"
                  (buttonClick)="retryQuiz()"
                  data-testid="quiz-retry"
                >
                  {{ 'student.lesson.quiz.retry' | translate }}
                </cdf-app-button>
              } @else if (!quizQueued()) {
                <cdf-app-button
                  kind="primary"
                  [disabled]="!canSubmitQuiz()"
                  [loading]="submittingQuiz()"
                  (buttonClick)="submitQuiz($event)"
                  data-testid="quiz-submit"
                >
                  {{
                    (instantChecks()
                      ? 'student.lesson.quiz.finish'
                      : 'student.lesson.quiz.submit'
                    ) | translate
                  }}
                </cdf-app-button>
                @if (!canSubmitQuiz() && !instantChecks()) {
                  <small class="lp__hint">{{
                    'student.lesson.quiz.answerAll' | translate
                  }}</small>
                }
              }
              @if (practising()) {
                <cdf-app-button
                  kind="ghost"
                  (buttonClick)="stopPractice()"
                  data-testid="quiz-practice-stop"
                >
                  {{ 'student.lesson.quiz.practiceStop' | translate }}
                </cdf-app-button>
              }
            } @else if (!interactive()) {
              <cdf-app-button
                kind="primary"
                [loading]="completing()"
                data-testid="lesson-complete-btn"
                (buttonClick)="completeLesson($event)"
              >
                {{ 'student.lesson.markComplete' | translate }}
              </cdf-app-button>
            } @else {
              <small class="lp__hint">{{
                'student.lesson.finishRunner' | translate
              }}</small>
            }
          </div>
        </ion-toolbar>
      </ion-footer>
    }
  `,
  styles: [
    `
      .lp {
        max-width: 720px;
        margin: 0 auto;
        min-width: 0;
      }
      .lp-rail {
        display: none;
      }
      /* docs/05: module outline rail at ≥ lg; a sheet below. */
      @media (min-width: 1024px) {
        .lp-layout--rail {
          display: grid;
          grid-template-columns: minmax(200px, 260px) minmax(0, 720px);
          gap: var(--cdf-space-4);
          justify-content: center;
          align-items: start;
        }
        .lp-layout--rail .lp {
          margin: 0;
          width: 100%;
        }
        .lp-rail {
          display: block;
          position: sticky;
          top: 0;
          max-height: calc(100vh - 160px);
          overflow: auto;
          padding-right: 4px;
        }
        .lp__tool.lp__tool--outline {
          display: none;
        }
      }
      .lp-rail__progress {
        display: grid;
        gap: var(--cdf-space-1);
        margin-bottom: var(--cdf-space-3);
      }
      .lp-rail__progress-label {
        display: flex;
        justify-content: space-between;
        color: var(--cdf-color-text-muted);
        font-size: var(--cdf-font-size-xs);
        font-weight: 600;
      }
      .lp-rail__progress cdf-lesson-progress {
        position: static;
        border-radius: 2px;
        overflow: hidden;
      }
      .lp__bar {
        display: block;
        margin: 0 var(--cdf-space-2);
      }
      .lp__tool {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 44px;
        height: 44px;
        border: 0;
        border-radius: 999px;
        background: none;
        color: inherit;
        cursor: pointer;
      }
      .lp__tool:focus-visible {
        outline: 2px solid var(--cdf-color-primary);
        outline-offset: 2px;
      }
      .lp__setting {
        border: 0;
        padding: 0;
        margin: 0 0 var(--cdf-space-3);
      }
      .lp__setting legend {
        font-weight: 600;
        margin-bottom: 8px;
      }
      .lp__sizes {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
      .lp__size {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 44px;
        padding: 0 12px;
        border: 1px solid var(--cdf-color-border);
        border-radius: 999px;
      }
      .lp__toggle {
        display: flex;
        gap: 10px;
        align-items: center;
        min-height: 44px;
      }
      .lp__exit {
        display: flex;
        gap: 8px;
        justify-content: flex-end;
      }
      .lp__skel {
        display: flex;
        flex-direction: column;
        gap: var(--cdf-space-2);
      }
      .lp__head {
        margin-bottom: var(--cdf-space-4);
      }
      .lp__head h1 {
        margin: 0 0 var(--cdf-space-1);
        font-size: var(--cdf-font-size-2xl);
      }
      .lp__eyebrow {
        margin: 0;
        font-size: var(--cdf-font-size-xs);
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--cdf-color-text-muted);
      }
      .lp__meta {
        margin: 0;
        display: flex;
        gap: var(--cdf-space-2);
        align-items: center;
        flex-wrap: wrap;
        color: var(--cdf-color-text-muted);
        font-size: var(--cdf-font-size-sm);
      }
      .lp__offline {
        display: inline-flex;
        gap: 4px;
        align-items: center;
        font-size: var(--cdf-font-size-xs);
        color: var(--cdf-color-text-muted);
        margin: 0 0 var(--cdf-space-2);
      }
      .lp__runner {
        margin-top: var(--cdf-space-4);
      }
      .lp__quiz-result {
        display: flex;
        gap: var(--cdf-space-2);
        align-items: center;
        margin-top: var(--cdf-space-3);
        padding: var(--cdf-space-3);
        border-radius: 12px;
        font-weight: 600;
        background: var(--cdf-color-surface-2, rgba(0, 0, 0, 0.04));
      }
      .lp__quiz-result[data-passed='true'] {
        color: var(--cdf-color-success);
      }
      .lp__quiz-result[data-passed='false'] {
        color: var(--cdf-color-danger);
      }
      .lp__paywall {
        display: block;
        max-width: 520px;
        margin: var(--cdf-space-6) auto;
        text-align: center;
      }
      .lp__paywall h1 {
        font-size: var(--cdf-font-size-xl);
        margin: var(--cdf-space-2) 0 var(--cdf-space-1);
      }
      .lp__plans {
        list-style: none;
        padding: 0;
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        justify-content: center;
      }
      .lp__plans li {
        padding: 4px 10px;
        border-radius: 999px;
        border: 1px solid var(--cdf-color-primary);
        color: var(--cdf-color-primary);
        font-size: var(--cdf-font-size-sm);
        font-weight: 600;
      }
      .lp__actions {
        display: flex;
        gap: var(--cdf-space-2);
        justify-content: center;
        flex-wrap: wrap;
        margin-top: var(--cdf-space-3);
      }
      .lp__cta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: var(--cdf-space-2);
        padding: var(--cdf-space-2);
      }
      /* Two buttons in practice: the buddy's line gets its own row. */
      @media (max-width: 767.98px) {
        .lp__cta--practice cdf-study-buddy {
          flex-basis: 100%;
        }
      }
      .lp__hint {
        color: var(--cdf-color-text-muted);
        font-size: var(--cdf-font-size-xs);
      }
      .lp__combo {
        position: absolute;
        top: var(--cdf-space-3);
        left: 50%;
        transform: translateX(-50%);
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 14px;
        border-radius: 999px;
        background: var(--cdf-color-primary);
        color: var(--cdf-color-on-primary, #fff);
        font-weight: 700;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.18);
        pointer-events: none;
        animation: lp-combo-in 240ms cubic-bezier(0.3, 0, 0, 1);
      }
      @keyframes lp-combo-in {
        from {
          opacity: 0;
          transform: translate(-50%, 8px);
        }
      }
      .lp__combo--still {
        animation: none;
      }
      @media (prefers-reduced-motion: reduce) {
        .lp__combo {
          animation: none;
        }
      }
    `,
  ],
})
export class LessonPage implements ConfirmsExit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly lessonsClient = inject(LessonsClient);
  private readonly coursesClient = inject(CoursesClient);
  private readonly progressClient = inject(ProgressClient);
  private readonly quizzesClient = inject(QuizzesClient);
  private readonly plansClient = inject(PlansClient);
  private readonly orchestrator = inject(RewardOrchestrator);
  private readonly network = inject(NetworkStatusService);
  private readonly toast = inject(AppToastService);
  private readonly telemetry = inject(TelemetryService);
  private readonly i18n = inject(I18nService);
  protected readonly sync = inject(OfflineSyncService);
  protected readonly downloads = inject(DownloadService);
  protected readonly sound = inject(SoundService);
  protected readonly motion = inject(MotionAndSoundService);
  private readonly haptics = inject(HapticsService);
  private readonly auth = inject(AuthService);
  private readonly checkStore = new QuizCheckStore();

  protected readonly textScales = TEXT_SCALES;
  protected readonly textSize = signal<TextSizeId>(readTextSize());
  protected readonly scale = computed(() => textScale(this.textSize()));
  protected readonly settingsOpen = signal(false);
  protected readonly outlineOpen = signal(false);
  protected readonly exitOpen = signal(false);
  private exitResolver: ((leave: boolean) => void) | null = null;
  /** The course curriculum (live, or the cached copy offline). */
  private readonly courseDetail = signal<CourseDetail | null>(null);
  private readonly completedIds = signal<ReadonlySet<string>>(new Set());
  private readonly downloadedIds = signal<ReadonlySet<string>>(new Set());
  protected readonly outline = computed<OutlineModule[]>(() => {
    const d = this.courseDetail();
    const l = this.lesson();
    if (!d || !l) return [];
    const completed = new Set(this.completedIds());
    if (this.completion()?.queued === false) completed.add(l.id);
    return buildOutline(d, l.id, {
      completed,
      pending: this.sync.pendingLessonIds(),
      downloaded: this.downloadedIds(),
    });
  });

  protected readonly state = signal<LessonViewState>('loading');
  protected readonly lesson = signal<Lesson | null>(null);
  protected readonly fromCache = signal(false);
  protected readonly errorKey = signal<string | null>(null);
  protected readonly requiredPlans = signal<RequiredPlan[]>([]);
  protected readonly plans = signal<Plan[]>([]);
  protected readonly paywallOpen = signal(false);
  protected readonly completion = signal<Completion | null>(null);
  private readonly rewardAnchor = inject(RewardAnchorService);
  /** The reward behind a fresh completion, drawn by the card. */
  protected readonly cardReward = signal<RewardToastEvent | null>(null);
  protected readonly completing = signal(false);
  protected readonly answers = signal<QuizAnswers>({});
  protected readonly quizResult = signal<LessonQuizResult | null>(null);
  protected readonly quizQueued = signal(false);
  protected readonly submittingQuiz = signal(false);
  /**
   * "Practice again" on a completed quiz: a clean run that pays nothing and
   * leaves the completion, the saved checks and the study copy alone.
   */
  protected readonly practising = signal(false);
  private readonly study = signal<StudyCopy | null>(null);
  /** Practice is graded by the server, so it needs the network. */
  protected readonly canPractise = computed(
    () =>
      this.isQuiz() &&
      this.completion()?.queued === false &&
      this.study() !== null &&
      this.network.online(),
  );
  protected readonly attempts = signal(0);
  /** After "Try again", until the first new check (the buddy's line). */
  private readonly retrying = signal(false);
  private readonly lastChecked = signal<string | null>(null);
  protected readonly buddy = computed(() => {
    const r = this.quizResult();
    return buddyLine({
      total: quizIds(this.doc()).length,
      checks: this.checks(),
      last: this.lastChecked(),
      failed:
        r && !r.passed
          ? { right: r.perQuestion.filter((q) => q.correct).length }
          : null,
      retrying: this.retrying(),
    });
  });
  private readonly petReactions = inject(PetReactionService);
  private readonly activePet = inject(ActivePetService);
  private readonly identity = inject(IdentityCacheService);
  /**
   * A learner with no pet yet has a free starter nest waiting on Today:
   * the completion card leads there instead of past it.
   */
  protected readonly firstPetWaiting = computed(
    () =>
      this.completion()?.queued === false &&
      this.network.online() &&
      this.auth.role() === 'STUDENT' &&
      this.identity.identity() !== null &&
      this.activePet.pet() === null,
  );
  /** Instant per-question checks (locked answers), persisted per lesson. */
  protected readonly checks = signal<QuizChecks>({});
  /** Quiz ids in the order they were checked (for the combo streak). */
  private checkOrder: string[] = [];
  private readonly checking = new Set<string>();
  /** "N in a row!" chip, shown for `COMBO_CHIP_MS`. */
  protected readonly combo = signal<number | null>(null);
  private comboTimer: ReturnType<typeof setTimeout> | undefined;
  protected readonly progressPulse = signal(0);
  private readonly scrollProgress = signal(0);
  private scrollRaf = 0;
  protected readonly next = signal<Neighbour | null>(null);
  protected readonly position = signal<{ index: number; total: number } | null>(
    null,
  );
  private readonly courseSlug = signal<string | null>(null);
  private openedAt = Date.now();
  private loadSeq = 0;

  protected readonly doc = computed<LessonDoc | null>(
    () => (this.lesson()?.contentJson as LessonDoc | null) ?? null,
  );
  protected readonly isQuiz = computed(() => quizIds(this.doc()).length > 0);
  protected readonly interactive = computed(
    () => isInteractiveType(this.lesson()?.type) || hasRefBlocks(this.doc()),
  );
  protected readonly showDoc = computed(() => hasReadableContent(this.doc()));
  /** Runner to mount by lesson type when the doc has no ref block for it. */
  protected readonly runnerByType = computed<
    'exercise' | 'aiPrompt' | 'scenario' | null
  >(() => {
    const l = this.lesson();
    if (!l || hasRefBlocks(this.doc())) return null;
    switch (l.type) {
      case 'EXERCISE':
        return 'exercise';
      case 'AI_PROMPT':
      case 'CAPSTONE':
        return 'aiPrompt';
      case 'SCENARIO':
        return 'scenario';
      default:
        return null;
    }
  });
  /** Quiz lessons served with answer hashes get per-question checks. */
  protected readonly instantChecks = computed(
    () =>
      this.isQuiz() &&
      !!this.lesson()?.quizAnswerHashes &&
      typeof globalThis.crypto?.subtle?.digest === 'function',
  );
  protected readonly checkEnabled = computed(
    () => this.instantChecks() && !this.quizResult() && !this.quizQueued(),
  );
  /** Finish: every quiz checked (or, without hashes, answered). */
  protected readonly canSubmitQuiz = computed(() => {
    if (this.submittingQuiz()) return false;
    if (!this.instantChecks())
      return allQuizzesAnswered(this.doc(), this.answers());
    const checks = this.checks();
    return quizIds(this.doc()).every((id) => !!checks[id]);
  });
  /** Rounded percent for the desktop side-rail label. */
  protected readonly progressPct = computed(() =>
    Math.round(this.progress() * 100),
  );
  /** Quiz: questions checked (or answered) / total; else scroll ratio. */
  protected readonly progress = computed(() => {
    if (this.completion() && !this.practising()) return 1;
    const ids = quizIds(this.doc());
    if (ids.length === 0) return this.scrollProgress();
    const done = this.instantChecks()
      ? ids.filter((id) => !!this.checks()[id]).length
      : ids.filter((id) => (this.answers()[id]?.length ?? 0) > 0).length;
    return done / ids.length;
  });
  protected readonly quizFeedback = computed<{
    passed: boolean;
    key: string;
    params: Record<string, unknown>;
  } | null>(() => {
    const r = this.quizResult();
    if (r) {
      return {
        passed: r.passed,
        key: r.passed
          ? 'student.lesson.quiz.passed'
          : this.practising()
            ? 'student.lesson.quiz.practiceFailed'
            : 'student.lesson.quiz.failed',
        params: { score: Math.round(r.scorePct) },
      };
    }
    if (this.quizQueued()) {
      return { passed: true, key: 'student.lesson.quiz.queued', params: {} };
    }
    return null;
  });
  protected readonly backHref = computed(() =>
    this.courseSlug() ? `/courses/${this.courseSlug()}` : '/catalog',
  );
  protected readonly paywallContent = computed<PaywallContent | null>(() => {
    const locale = this.i18n.currentLocale();
    const t = (k: string, p?: Record<string, unknown>) => this.i18n.t(k, p);
    const required = this.requiredPlans().map((p) => p.id);
    const rows = paywallRows(
      this.plans(),
      required,
      (price) =>
        formatPrice(
          {
            currency: price.currency,
            amountCents: price.amountCents,
            period: price.period,
            maxInstallments: price.maxInstallments,
          },
          locale,
        ),
      t,
    );
    if (rows.length === 0) return null;
    return {
      title: t('student.lesson.paywall.sheetTitle'),
      subtitle: t('student.lesson.paywall.sheetSubtitle'),
      perks: [
        t('student.lesson.paywall.perk1'),
        t('student.lesson.paywall.perk2'),
        t('student.lesson.paywall.perk3'),
      ],
      plans: rows,
      footnote: t('student.lesson.paywall.footnote'),
    };
  });

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((pm) => {
      const id = pm.get('id');
      if (id) void this.load(id);
    });

    // A queued completion / quiz attempt for this lesson synced: reflect the
    // canonical result (the sync service reconciled the counters).
    effect(() => {
      const r = this.sync.lastReconciled.lessonComplete();
      const l = untracked(() => this.lesson());
      if (!r || !l || r.lessonId !== l.id) return;
      untracked(() =>
        this.completion.set({
          xp: r.response.progress.xpAwarded,
          coins: r.response.progress.coinsAwarded,
          queued: false,
          pet: r.response.reward?.petGrowth,
        }),
      );
    });
    effect(() => {
      const r = this.sync.lastReconciled.scenarioComplete();
      const l = untracked(() => this.lesson());
      if (!r || !l || r.lessonId !== l.id || !r.result.completed) return;
      untracked(() =>
        this.completion.set({
          xp: r.result.reward?.xp ?? 0,
          coins: r.result.reward?.coins ?? 0,
          queued: false,
        }),
      );
    });
    effect(() => {
      const r = this.sync.lastReconciled.quizAttempt();
      const l = untracked(() => this.lesson());
      if (!r || !l || r.lessonId !== l.id) return;
      untracked(() => this.quizSynced(l, r.result));
    });

    // A background sync of a queued completion for this lesson hit 402.
    effect(() => {
      const pw = this.sync.paywall();
      const l = untracked(() => this.lesson());
      if (!pw || !l || pw.lessonId !== l.id) return;
      untracked(() => this.showPaywall(l.id, null));
    });

    // Desktop header breadcrumb (docs/05 §1): Catalog › Course › Lesson.
    const crumbs = inject(ShellBreadcrumbs);
    effect(() => {
      const l = this.lesson();
      const d = this.courseDetail();
      untracked(() => {
        if (!l) return;
        crumbs.set(this, [
          { label: 'studentPlatform.nav.catalog', url: '/catalog', key: true },
          ...(d ? [{ label: d.title, url: `/courses/${d.slug}` }] : []),
          { label: l.title },
        ]);
      });
    });
    inject(DestroyRef).onDestroy(() => crumbs.clear(this));

    // Closing the tab with unsaved answers (docs/05 "Exit … with confirm").
    const onUnload = (e: BeforeUnloadEvent) => {
      if (this.hasUnsaved()) e.preventDefault();
    };
    if (typeof window !== 'undefined')
      window.addEventListener('beforeunload', onUnload);

    inject(DestroyRef).onDestroy(() => {
      this.ionViewWillLeave();
      this.trackAbandon();
      clearTimeout(this.comboTimer);
      if (this.scrollRaf) cancelAnimationFrame(this.scrollRaf);
      if (typeof window !== 'undefined')
        window.removeEventListener('beforeunload', onUnload);
      this.exitResolver?.(true);
    });
  }

  private onScreen = true;

  ionViewWillEnter(): void {
    this.onScreen = true;
  }

  /** Ionic can keep this page mounted: its card is no longer on screen. */
  ionViewWillLeave(): void {
    this.onScreen = false;
    if (this.practising()) this.stopPractice();
    this.rewardAnchor.release(this.cardReward);
  }

  /** The card draws this reward, unless the answer came after we left. */
  private claimReward(): void {
    if (this.onScreen) this.rewardAnchor.claim(this.cardReward);
  }

  /** Quiz answers given but not checked / submitted, nothing completed yet. */
  protected hasUnsaved(): boolean {
    if (this.state() !== 'ready' || this.completion()) return false;
    if (this.quizResult() || this.quizQueued() || this.submittingQuiz())
      return false;
    const checks = this.checks();
    // Checked answers are persisted (QuizCheckStore), so they are not lost.
    return Object.entries(this.answers()).some(
      ([id, a]) => (a?.length ?? 0) > 0 && !checks[id],
    );
  }

  /** CanDeactivate (lessonExitGuard): confirm before dropping answers. */
  confirmExit(): boolean | Promise<boolean> {
    if (!this.hasUnsaved()) return true;
    this.exitResolver?.(false);
    this.exitOpen.set(true);
    return new Promise<boolean>((resolve) => {
      this.exitResolver = resolve;
    });
  }

  protected resolveExit(leave: boolean): void {
    const r = this.exitResolver;
    this.exitResolver = null;
    this.exitOpen.set(false);
    r?.(leave);
  }

  protected setTextSize(id: TextSizeId): void {
    this.textSize.set(id);
    writeTextSize(id);
  }

  protected reload(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) void this.load(id);
  }

  private reset(): void {
    this.state.set('loading');
    this.lesson.set(null);
    this.fromCache.set(false);
    this.errorKey.set(null);
    this.requiredPlans.set([]);
    this.paywallOpen.set(false);
    this.completion.set(null);
    this.rewardAnchor.release(this.cardReward);
    this.cardReward.set(null);
    this.answers.set({});
    this.quizResult.set(null);
    this.quizQueued.set(false);
    this.practising.set(false);
    this.study.set(null);
    this.attempts.set(0);
    this.resetChecks();
    this.scrollProgress.set(0);
    this.next.set(null);
    this.position.set(null);
    this.courseSlug.set(null);
    this.outlineOpen.set(false);
    this.openedAt = Date.now();
  }

  private async load(id: string): Promise<void> {
    const seq = ++this.loadSeq;
    this.reset();

    if (!this.network.online()) {
      await this.loadOffline(id, seq);
      return;
    }
    try {
      const lesson = await this.lessonsClient.detail(id);
      if (seq !== this.loadSeq) return;
      const progress = this.progressClient.forCourse(lesson.courseId);
      // A finished quiz opens with its answers. Wait to know, so its
      // questions never flash up blank first.
      const study = quizIds(lesson.contentJson as LessonDoc | null).length
        ? await Promise.race([
            this.loadStudy(lesson, progress),
            sleep(STUDY_WAIT_MS).then(() => this.cachedStudy(lesson.id)),
          ])
        : null;
      if (seq !== this.loadSeq) return;
      this.show(lesson, false, study);
      void this.loadContext(lesson, seq, progress);
    } catch (err) {
      if (seq !== this.loadSeq) return;
      switch (classifyLoadError(err)) {
        case 'paywall':
          this.showPaywall(id, err);
          break;
        case 'notFound':
          this.state.set('notFound');
          break;
        case 'network':
          await this.loadOffline(id, seq);
          break;
        default:
          this.errorKey.set(errorMessageKey(err));
          this.state.set('error');
      }
    }
  }

  /** Read from the download cache (or the offline bundle) when offline. */
  private async loadOffline(id: string, seq: number): Promise<void> {
    let bundle = null;
    try {
      bundle = await this.downloads.getLessonBundle(id);
    } catch {
      bundle = null;
    }
    if (seq !== this.loadSeq) return;
    if (!bundle) {
      this.state.set('offlineMissing');
      return;
    }
    const lesson = lessonFromBundle(bundle);
    this.show(lesson, true, this.cachedStudy(lesson.id));
    await this.contextFromCache(lesson, seq);
  }

  /** Offline: position, outline and "Next" from the cached curriculum. */
  private async contextFromCache(lesson: Lesson, seq: number): Promise<void> {
    const cached = loadCourse(lesson.courseId);
    const downloaded = await this.downloads
      .downloadedLessonIds(lesson.courseId)
      .catch(() => new Set<string>());
    if (seq !== this.loadSeq || !cached) return;
    this.courseSlug.set(cached.detail.slug);
    this.courseDetail.set(cached.detail);
    this.completedIds.set(new Set(cached.completedIds));
    this.downloadedIds.set(downloaded);
    const nb = lessonNeighbours(cached.detail, lesson.id, {
      offline: true,
      downloaded,
    });
    this.position.set(nb.position);
    this.next.set(nb.next);
  }

  /** The passed attempt of a completed quiz (null: not completed). */
  private async loadStudy(
    lesson: Lesson,
    progress: Promise<CourseProgressResponse>,
  ): Promise<StudyCopy | null> {
    try {
      const done = (await progress).items.find((i) => i.lessonId === lesson.id);
      if (!done) return null;
      const attempt = await this.quizzesClient.passed(lesson.id);
      if (!attempt) return null;
      const copy = {
        attempt,
        xp: done.xpAwarded,
        coins: done.coinsAwarded,
      };
      this.saveStudy(lesson.id, copy);
      return copy;
    } catch {
      return this.cachedStudy(lesson.id);
    }
  }

  private cachedStudy(lessonId: string): StudyCopy | null {
    return (
      loadResponse<StudyCopy>(this.userId(), `quiz:${lessonId}`)?.value ?? null
    );
  }

  private saveStudy(lessonId: string, copy: StudyCopy): void {
    saveResponse(this.userId(), `quiz:${lessonId}`, copy);
  }

  /** Locked, explained questions with the answers that passed. */
  private showStudy(copy: StudyCopy): void {
    this.study.set(copy);
    this.answers.set({ ...copy.attempt.answers });
    this.quizResult.set(toQuizView(copy.attempt));
  }

  private show(
    lesson: Lesson,
    fromCache: boolean,
    study: StudyCopy | null = null,
  ): void {
    this.lesson.set(lesson);
    this.fromCache.set(fromCache);
    if (study) {
      this.completion.set({ xp: study.xp, coins: study.coins, queued: false });
      this.showStudy(study);
    } else this.hydrateChecks(lesson);
    this.state.set('ready');
    void this.downloads.markRead(lesson.courseId);
    // docs/16 §7: an offline open is reported once the device syncs.
    if (fromCache) void this.sync.markLessonSeen(lesson.id, lesson.courseId);
    this.telemetry.track('lesson_open', {
      lessonId: lesson.id,
      courseId: lesson.courseId,
      lessonType: lesson.type,
      fromOffline: fromCache,
    });
  }

  /** Already-completed flag, module position and the next lesson. */
  private async loadContext(
    lesson: Lesson,
    seq: number,
    progressLoad: Promise<CourseProgressResponse>,
  ): Promise<void> {
    const [progress, course] = await Promise.allSettled([
      progressLoad,
      this.coursesClient.detail(lesson.courseId),
    ]);
    if (seq !== this.loadSeq) return;
    if (progress.status === 'fulfilled') {
      const item = progress.value.items.find((i) => i.lessonId === lesson.id);
      if (item && !this.completion()) {
        this.completion.set({
          xp: item.xpAwarded,
          coins: item.coinsAwarded,
          queued: false,
        });
      }
    }
    if (course.status === 'fulfilled') {
      const detail = course.value;
      this.courseSlug.set(detail.slug);
      this.courseDetail.set(detail);
      const done =
        progress.status === 'fulfilled'
          ? new Set(progress.value.items.map((i) => i.lessonId))
          : new Set<string>();
      this.completedIds.set(done);
      // Keep the curriculum for offline "Next" / outline (docs/16 §3).
      saveCourse(detail, done);
      const downloaded = await this.downloads
        .downloadedLessonIds(detail.id)
        .catch(() => new Set<string>());
      if (seq !== this.loadSeq) return;
      this.downloadedIds.set(downloaded);
      const nb = lessonNeighbours(detail, lesson.id, {
        offline: false,
        downloaded,
      });
      this.position.set(nb.position);
      this.next.set(nb.next);
    }
  }

  private showPaywall(lessonId: string, err: unknown): void {
    this.requiredPlans.set(requiredPlansFrom(err));
    this.state.set('paywall');
    this.telemetry.track('paywall_view', {
      lessonId,
      courseId: this.lesson()?.courseId ?? null,
    });
    void this.loadPlans();
  }

  private async loadPlans(): Promise<void> {
    try {
      this.plans.set((await this.plansClient.list()).items);
    } catch (err) {
      this.toast.error(err);
    }
  }

  protected openPaywall(cta = false): void {
    if (cta)
      this.telemetry.paywallCta({
        source: 'lesson',
        lessonId: this.lesson()?.id ?? null,
      });
    this.paywallOpen.set(true);
    this.telemetry.track('plans_view', { source: 'paywall' });
    if (!this.paywallContent()) void this.router.navigateByUrl('/subscription');
  }

  protected choosePlan(priceId: string): void {
    this.telemetry.paywallCta({
      source: 'lesson_sheet',
      planId: priceId,
      lessonId: this.lesson()?.id ?? null,
    });
    this.paywallOpen.set(false);
    void this.router.navigate(['/subscription'], {
      queryParams: { price: priceId },
    });
  }

  protected openDownloads(): void {
    void this.router.navigateByUrl('/downloads');
  }

  // ─── Quiz ──────────────────────────────────────────────────────────────

  protected async submitQuiz(ev?: MouseEvent): Promise<void> {
    const l = this.lesson();
    if (!l || !this.canSubmitQuiz()) return;
    const sourceEl = (ev?.currentTarget as HTMLElement | null) ?? null;
    this.sound.playCue('tap');
    this.submittingQuiz.set(true);
    try {
      if (this.practising()) {
        await this.submitPractice(l);
        return;
      }
      const outcome: QuizSubmitOutcome = await this.sync.submitQuiz(
        l.id,
        this.instantChecks() ? lockedAnswers(this.checks()) : this.answers(),
        { title: l.title, estimate: { xp: l.baseXp, coins: l.baseCoins } },
      );
      this.attempts.update((n) => n + 1);
      if (outcome.status === 'graded') {
        this.applyQuizResult(outcome.result, sourceEl);
      } else {
        this.quizQueued.set(true);
        const allCorrect = !!outcome.localCheck?.allCorrect;
        // Passed locally: the queued attempt carries the answers, so the
        // saved checks are done (same as a graded pass).
        if (allCorrect) this.checkStore.clear(this.userId(), l.id);
        this.completion.set(
          allCorrect
            ? { xp: l.baseXp, coins: l.baseCoins, queued: true }
            : null,
        );
      }
    } catch (err) {
      if (classifyLoadError(err) === 'paywall') {
        this.showPaywall(l.id, err);
      } else {
        const e = runnerError(err);
        this.toast.show({ message: e.key, params: e.params, kind: 'warning' });
      }
    } finally {
      this.submittingQuiz.set(false);
    }
  }

  /** Straight to the server: a practice run is never queued. */
  private async submitPractice(l: Lesson): Promise<void> {
    const answers = this.instantChecks()
      ? lockedAnswers(this.checks())
      : this.answers();
    const result = await this.quizzesClient.submit(l.id, answers);
    if (this.lesson() !== l || !this.practising()) return;
    this.attempts.update((n) => n + 1);
    this.quizResult.set(toQuizView(result));
    if (!result.passed) return;
    this.practising.set(false);
    this.sound.playCue('success');
    this.keepStudy(l.id, result, answers);
  }

  /** A pass becomes the copy the learner looks back at, also offline. */
  private keepStudy(
    lessonId: string,
    { completion: _, ...attempt }: QuizAttemptResult,
    answers: QuizAnswers,
  ): void {
    const c = this.completion();
    if (!c || c.queued || Object.keys(answers).length === 0) return;
    const copy = {
      attempt: { ...attempt, answers },
      xp: c.xp,
      coins: c.coins,
    };
    this.study.set(copy);
    this.saveStudy(lessonId, copy);
  }

  protected startPractice(): void {
    this.rewardAnchor.release(this.cardReward);
    this.cardReward.set(null);
    this.quizResult.set(null);
    const ids = quizIds(this.doc());
    // Empty entries, not none: an ordering question starts over too.
    this.answers.set(Object.fromEntries(ids.map((id) => [id, []])));
    this.resetChecks();
    this.practising.set(true);
    this.scrollToQuiz(ids[0]);
  }

  /** Leave the practice run: the answers that passed are back. */
  protected stopPractice(): void {
    this.practising.set(false);
    this.quizResult.set(null);
    this.answers.set({});
    this.resetChecks();
    const copy = this.study();
    if (copy) this.showStudy(copy);
    if (this.onScreen) this.scrollToQuiz(quizIds(this.doc())[0]);
  }

  /** Also moves the focus there: the button that asked for it is gone. */
  private scrollToQuiz(id: string | undefined): void {
    const block = id ? document.getElementById(`quiz-${id}`) : null;
    if (block) {
      block.tabIndex = -1;
      block.focus({ preventScroll: true });
    }
    block?.scrollIntoView?.({
      block: 'start',
      behavior: this.motion.reducedMotion() ? 'auto' : 'smooth',
    });
  }

  /** The queued attempt of this lesson was graded in the background. */
  private quizSynced(l: Lesson, result: QuizAttemptResult): void {
    // Already looking back at a finished quiz, or practising: leave it be.
    if (this.completion()?.queued === false) return;
    this.applyQuizResult(result, null);
    if (!result.passed) return;
    // The page may have been reopened since: read the answers back.
    this.quizzesClient.passed(l.id).then(
      (attempt) => {
        const c = this.completion();
        if (!attempt || !c || this.lesson() !== l || this.practising()) return;
        const copy = { attempt, xp: c.xp, coins: c.coins };
        this.saveStudy(l.id, copy);
        this.showStudy(copy);
      },
      () => undefined,
    );
  }

  private applyQuizResult(
    result: QuizAttemptResult,
    sourceEl: HTMLElement | null,
  ): void {
    this.quizQueued.set(false);
    this.quizResult.set(toQuizView(result));
    const lessonId = this.lesson()?.id;
    if (result.passed && lessonId)
      this.checkStore.clear(this.userId(), lessonId);
    // Failed: leaving now and coming back finds only the missed questions
    // open, the same as "Try again".
    if (!result.passed && lessonId && this.instantChecks())
      this.saveRight(lessonId, rightChecks(this.checks()));
    if (!result.passed || !result.completion) return;
    const c = result.completion;
    this.completion.set({
      xp: c.progress.xpAwarded,
      coins: c.progress.coinsAwarded,
      queued: false,
      pet: c.reward?.petGrowth,
    });
    if (lessonId) this.keepStudy(lessonId, result, this.answers());
    this.claimReward();
    this.petGrew(c.reward?.petGrowth);
    if (c.reward && !c.alreadyCompleted) {
      void this.orchestrator.grant(
        rewardPayload('quizPass', c.reward, c.badgesUnlocked, sourceEl),
      );
    }
    this.trackComplete(c.alreadyCompleted);
  }

  /** Another go at the missed questions; the right answers stay. */
  protected retryQuiz(): void {
    const l = this.lesson();
    const right = rightChecks(this.checks());
    const kept = new Set(
      this.instantChecks()
        ? Object.keys(right)
        : (this.quizResult()?.perQuestion ?? [])
            .filter((q) => q.correct)
            .map((q) => q.id),
    );
    this.quizResult.set(null);
    this.answers.update((a) =>
      Object.fromEntries(Object.entries(a).filter(([id]) => kept.has(id))),
    );
    this.resetChecks();
    this.checks.set(right);
    this.retrying.set(true);
    if (l && !this.practising()) this.saveRight(l.id, right);
    this.scrollToQuiz(quizIds(this.doc()).find((id) => !kept.has(id)));
  }

  private saveRight(lessonId: string, right: QuizChecks): void {
    if (Object.keys(right).length === 0)
      this.checkStore.clear(this.userId(), lessonId);
    else this.checkStore.save(this.userId(), lessonId, right);
  }

  /**
   * A pet that reached a new stage: show it grown everywhere. Its scene and
   * cue come with the reward (`RewardOverlays`).
   */
  private petGrew(pet: PetGrowth | null | undefined): void {
    if (!pet?.grewFrom) return;
    this.petReactions.cheer('levelUp');
    void this.activePet.refresh();
  }

  /** To the starter nest on Today, also after an earlier "Not now". */
  protected meetFirstPet(): void {
    clearStarterNestLater(this.userId());
    void this.router.navigateByUrl('/today');
  }

  /** Instant check of one question against the lesson's answer hashes. */
  protected async onQuizCheck(quizId: string): Promise<void> {
    const l = this.lesson();
    const hashes = l?.quizAnswerHashes;
    const answer = [...(this.answers()[quizId] ?? [])];
    if (!l || !hashes || !this.checkEnabled() || answer.length === 0) return;
    if (this.checks()[quizId] || this.checking.has(quizId)) return;
    this.checking.add(quizId);
    let correct: boolean;
    try {
      correct = await checkQuiz(hashes, quizId, answer);
    } catch {
      return;
    } finally {
      this.checking.delete(quizId);
    }
    if (this.lesson() !== l || this.checks()[quizId] || !this.checkEnabled())
      return;
    const checks = { ...this.checks(), [quizId]: { answer, correct } };
    this.checks.set(checks);
    this.checkOrder = [...this.checkOrder, quizId];
    if (!this.practising()) this.checkStore.save(this.userId(), l.id, checks);
    this.progressPulse.update((n) => n + 1);
    this.retrying.set(false);
    this.lastChecked.set(quizId);
    if (correct) this.petReactions.cheer();
    this.sound.playCue(correct ? 'correct' : 'wrong');
    void this.haptics.impact(correct ? 'light' : 'medium');
    const streak = comboCount(this.checkOrder, checks);
    if (streak >= COMBO_MIN) this.showCombo(streak, quizId);
  }

  private showCombo(count: number, quizId: string): void {
    this.combo.set(count);
    clearTimeout(this.comboTimer);
    this.comboTimer = setTimeout(() => this.combo.set(null), COMBO_CHIP_MS);
    this.sound.playCue('combo');
    if (this.motion.reducedMotion() || typeof document === 'undefined') return;
    const block = document.getElementById(`quiz-${quizId}`);
    if (!block) return;
    const r = block.getBoundingClientRect();
    void confettiBurst({
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
      count: COMBO_CONFETTI,
    });
  }

  /** Locked checks saved for this lesson (answers stay locked on reload). */
  private hydrateChecks(lesson: Lesson): void {
    if (!lesson.quizAnswerHashes) return;
    const ids = quizIds(lesson.contentJson as LessonDoc | null);
    if (ids.length === 0) return;
    const restored = restoreChecks(
      this.checkStore.load(this.userId(), lesson.id),
      ids,
    );
    this.checks.set(restored.checks);
    this.checkOrder = restored.order;
    this.answers.set(restored.answers);
  }

  /** Saved checks are scoped to the signed-in account. */
  private userId(): string | undefined {
    return this.auth.user()?.id;
  }

  private resetChecks(): void {
    this.checks.set({});
    this.checkOrder = [];
    this.checking.clear();
    this.retrying.set(false);
    this.lastChecked.set(null);
    clearTimeout(this.comboTimer);
    this.combo.set(null);
  }

  // ─── Progress ──────────────────────────────────────────────────────────

  /** Non-quiz lessons: progress follows the scroll (rAF-throttled). */
  protected onScroll(ev: Event): void {
    if (this.scrollRaf || typeof requestAnimationFrame === 'undefined') return;
    const content = ev.target as {
      getScrollElement?: () => Promise<HTMLElement>;
    } | null;
    this.scrollRaf = requestAnimationFrame(() => {
      this.scrollRaf = 0;
      void content
        ?.getScrollElement?.()
        .then((el) => this.readScrollRatio(el))
        .catch(() => undefined);
    });
  }

  protected readScrollRatio(el: {
    scrollTop: number;
    scrollHeight: number;
    clientHeight: number;
  }): void {
    this.scrollProgress.set(scrollRatio(el));
  }

  // ─── Reading lessons ───────────────────────────────────────────────────

  protected setSound(on: boolean): void {
    this.sound.setSoundEnabled(on);
    if (on) this.sound.playCue('toggle');
  }

  protected setHaptics(on: boolean): void {
    this.motion.setHapticsPref(on ? 'on' : 'off');
    this.sound.playCue('toggle');
  }

  protected async completeLesson(ev?: MouseEvent): Promise<void> {
    const l = this.lesson();
    if (!l || this.completing()) return;
    const sourceEl = (ev?.currentTarget as HTMLElement | null) ?? null;
    this.completing.set(true);
    try {
      const outcome = await this.sync.completeLesson(l.id, {
        title: l.title,
        estimate: { xp: l.baseXp, coins: l.baseCoins },
      });
      switch (outcome.status) {
        case 'synced':
          this.applyCompletion(outcome.response, sourceEl);
          this.trackComplete(false);
          break;
        case 'conflict':
          this.completion.set({
            xp: outcome.response.progress.xpAwarded,
            coins: outcome.response.progress.coinsAwarded,
            queued: false,
          });
          this.trackComplete(true);
          break;
        case 'queued':
          this.completion.set({
            xp: l.baseXp,
            coins: l.baseCoins,
            queued: true,
          });
          break;
        case 'paywall':
          this.showPaywall(l.id, outcome.error);
          break;
        case 'rejected':
          this.toast.show({ message: outcome.messageKey, kind: 'error' });
          break;
      }
    } catch (err) {
      this.toast.error(err);
    } finally {
      this.completing.set(false);
    }
  }

  private applyCompletion(
    res: CompleteLessonResponse,
    sourceEl: HTMLElement | null,
  ): void {
    this.completion.set({
      xp: res.progress.xpAwarded,
      coins: res.progress.coinsAwarded,
      queued: false,
      pet: res.reward?.petGrowth,
    });
    this.claimReward();
    this.petGrew(res.reward?.petGrowth);
    if (res.reward) {
      void this.orchestrator.grant(
        rewardPayload(
          'lessonComplete',
          res.reward,
          res.badgesUnlocked,
          sourceEl,
        ),
      );
    } else {
      this.sound.playCue('success');
    }
  }

  // ─── Runners ───────────────────────────────────────────────────────────

  /** The runner already played the reward; reflect the completed state. */
  protected onRunnerCompleted(r: RunnerCompletion): void {
    const again = this.completion()?.queued === false;
    // Another pass that paid nothing leaves the card as it is.
    if (again && !r.xp && !r.coins) return;
    this.completion.set({
      xp: r.xp,
      coins: r.coins,
      queued: !!r.queued,
      pet: r.pet,
    });
    this.claimReward();
    this.petGrew(r.pet);
    if (!r.queued && !again) this.trackComplete(false);
  }

  protected onRunnerPaywall(err: unknown): void {
    const l = this.lesson();
    if (l) this.showPaywall(l.id, err);
  }

  private trackComplete(alreadyCompleted: boolean): void {
    const l = this.lesson();
    if (!l) return;
    this.telemetry.track('lesson_complete', {
      lessonId: l.id,
      courseId: l.courseId,
      lessonType: l.type,
      durationMs: Date.now() - this.openedAt,
      alreadyCompleted,
    });
  }

  private trackAbandon(): void {
    const l = this.lesson();
    if (!l || this.completion() || this.state() !== 'ready') return;
    const ids = quizIds(this.doc());
    const answered = ids.filter(
      (id) => (this.answers()[id]?.length ?? 0) > 0,
    ).length;
    this.telemetry.track('lesson_abandon', {
      lessonId: l.id,
      lessonType: l.type,
      durationMs: Date.now() - this.openedAt,
      progressPct: ids.length ? Math.round((answered / ids.length) * 100) : 0,
    });
  }
}
