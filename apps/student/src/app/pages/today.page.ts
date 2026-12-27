import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonContent,
  IonRefresher,
  IonRefresherContent,
  type RefresherCustomEvent,
} from '@ionic/angular/standalone';
import {
  AppButton,
  AppCard,
  AppSkeleton,
  CoinBadge,
  CourseCard,
  DailyQuestList,
  type DailyQuest,
  EmptyState,
  Icon,
  LevelBadge,
  PetPortrait,
  PetReactionService,
  SpotIllustration,
  StreakChip,
  StreakWidget,
  XpBar,
  type OnboardingSlide,
  type PortraitIdentity,
  Stagger,
} from '@codify/ui-ionic';
import { ContentTranslatePipe, I18nService, TranslatePipe } from '@codify/i18n';
import { AuthService } from '@codify/auth';
import { nextStreakInvite } from '@codify/domain';
import {
  CoinService,
  CoinTarget,
  MotionAndSoundService,
  OverlayHostService,
  RewardOrchestrator,
  StreakService,
  XpService,
  confettiBurst,
} from '@codify/gamification-engine';
import {
  CategoriesClient,
  CoursesClient,
  EnrollmentsClient,
  GamificationClient,
  LeaguesClient,
  MeClient,
  ProgressClient,
  type Category,
  type CourseListItem,
  type CurrentLeague,
  type GamificationSummary,
  type MeResponse,
  type MyEnrollment,
  type QuestView,
} from '@codify/api-client';
import { AppToastService } from '../platform/app-toast.service.js';
import {
  OnboardingFlowComponent,
  firstLessonRoute,
  readGoalRecord,
  recommendForGoal,
  resolveOnboardingGoal,
  type LocalGoalRecord,
  type OnboardingGoal,
} from '../components/onboarding-flow.component.js';
import { lastSweep, saveSweep, sweepId } from './today/quest-sweep.js';
import { AgeGateService } from '../components/birth-date/birth-date.js';
import { FriendsActivityComponent } from '../components/friends-activity.component.js';
import {
  StarterNestPromptComponent,
  clearStarterNestLater,
} from '../components/starter-nest-prompt.component.js';
import { NetworkStatusService } from '../offline/network-status.service.js';
import {
  OfflineSyncService,
  type PendingEstimate,
} from '../offline/offline-sync.service.js';
import { withResponseCache } from '../offline/response-cache.js';
import { CachedDataChip } from '../offline/cached-data-chip.component.js';
import { TelemetryService } from '../telemetry/telemetry.service.js';
import { NotificationBell } from '../components/notification-bell.component.js';
import { GrowthLinksService } from './shared/growth-links.service.js';
import { DownloadService } from '../offline/download.service.js';
import { resetWeekday } from './shared/reset-day.js';
import { FeatureFlagsService } from '../platform/feature-flags.service.js';
import { MutationTracker } from '../platform/mutation-tracker.js';
import { PromoBanner } from '../components/promotions/promo-banner.component.js';
import { ActivePetService, deviceDay } from '../pets/active-pet.service.js';
import { ownPortrait } from '../pets/portrait-identity.js';
import { IdentityCacheService } from '../offline/identity-cache.service.js';
import type { CachedIdentity } from '../offline/identity-store.js';

const KIND_MAP: Record<QuestView['kind'], DailyQuest['kind']> = {
  LESSON_COUNT: 'lesson-count',
  CATEGORY_LESSON_COUNT: 'category-lesson-count',
  XP_AMOUNT: 'xp-amount',
  STREAK_MAINTAIN: 'streak-maintain',
  EXERCISE_PASS: 'exercise-pass',
};

const ONBOARDING_KEY = 'codify.onboarding.';

interface ContinueCard {
  enrollment: MyEnrollment;
  lessonId: string | null;
  lessonTitle: string | null;
  pct: number;
}

/** Confetti for a finished quest day: smaller than a level-up. */
const SWEEP_CONFETTI = 24;

/** Map a server QuestView to the ui-ionic DailyQuest shape. */
export function toDailyQuest(q: QuestView): DailyQuest {
  return {
    id: q.id,
    title: q.title,
    progress: q.progress,
    target: q.target,
    xpReward: q.xpReward,
    coinReward: q.coinReward,
    kind: KIND_MAP[q.kind],
    completed: q.completed,
  };
}

/** The enrollment to resume: started but unfinished first, then newest. */
export function pickContinue(
  items: readonly MyEnrollment[],
): MyEnrollment | null {
  const open = items.filter(
    (e) =>
      e.progress.totalLessons === 0 ||
      e.progress.completedLessons < e.progress.totalLessons,
  );
  if (open.length === 0) return null;
  return [...open].sort((a, b) => {
    const sa = a.progress.completedLessons > 0 ? 1 : 0;
    const sb = b.progress.completedLessons > 0 ? 1 : 0;
    return sb - sa || b.createdAt.localeCompare(a.createdAt);
  })[0];
}

/**
 * docs/16 §8 "Offline: client UI optimistically advances quest progress":
 * queued lesson completions count towards lesson-count quests and their
 * estimated XP towards XP quests until the server recomputes on sync.
 */
export function optimisticQuests(
  quests: readonly DailyQuest[],
  pending: Pick<PendingEstimate, 'lessons' | 'xp'>,
): DailyQuest[] {
  if (!pending.lessons && !pending.xp) return [...quests];
  return quests.map((q) => {
    if (q.completed) return q;
    const add =
      q.kind === 'lesson-count'
        ? pending.lessons
        : q.kind === 'xp-amount'
          ? pending.xp
          : 0;
    if (!add) return q;
    const progress = Math.min(q.target, q.progress + add);
    return { ...q, progress, completed: progress >= q.target };
  });
}

/**
 * "Recommended next" (docs/05 Today): courses for the learner's track — the
 * onboarding goal and the categories of what they're enrolled in — ahead
 * of the rest of the catalog; never a course they're already in.
 */
export function recommendCourses(
  catalog: readonly CourseListItem[],
  opts: {
    goal: OnboardingGoal | null;
    enrolledIds: ReadonlySet<string>;
    enrolledCategoryIds: ReadonlySet<string>;
    categories: readonly Pick<Category, 'id' | 'name'>[];
    limit?: number;
  },
): CourseListItem[] {
  const limit = opts.limit ?? 3;
  const open = catalog.filter((c) => !opts.enrolledIds.has(c.id));
  const byTrack = [...open]
    .map((c, i) => ({
      c,
      i,
      s: c.categoryIds.some((id) => opts.enrolledCategoryIds.has(id)) ? 1 : 0,
    }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.c);
  const ranked = opts.goal
    ? recommendForGoal(opts.goal, byTrack, opts.categories, byTrack.length)
    : byTrack;
  return ranked.slice(0, limit);
}

/**
 * The goal picked during onboarding on this device (localStorage) — the
 * fallback when the account has none (`User.onboardingGoal`, LRN-10).
 */
export function storedGoal(raw: string | null): OnboardingGoal | null {
  return readGoalRecord(raw).goal;
}

/** Should first-run onboarding show? New accounts with no XP and no courses. */
export function needsOnboarding(opts: {
  totalXp: number;
  enrollments: number;
  dismissed: boolean;
}): boolean {
  return !opts.dismissed && opts.totalXp === 0 && opts.enrollments === 0;
}

/**
 * Today (docs/05 §3): greeting + streak / level / coins from the canonical
 * gamification summary, "continue learning" from the learner's enrollments,
 * today's quests, the league widget and course recommendations. First-run
 * accounts get the onboarding flow. Everything is real data; failures show
 * per-section states and a toast.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Stagger,
    PromoBanner,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonContent,
    IonRefresher,
    IonRefresherContent,
    AppButton,
    AppCard,
    AppSkeleton,
    CoinBadge,
    CoinTarget,
    CourseCard,
    DailyQuestList,
    EmptyState,
    Icon,
    LevelBadge,
    PetPortrait,
    SpotIllustration,
    StreakChip,
    StreakWidget,
    XpBar,
    OnboardingFlowComponent,
    StarterNestPromptComponent,
    FriendsActivityComponent,
    NotificationBell,
    CachedDataChip,
    TranslatePipe,
    ContentTranslatePipe,
  ],
  templateUrl: './today.page.html',
  styleUrl: './today.page.scss',
})
export class TodayPage {
  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly petReactions = inject(PetReactionService);
  private readonly overlays = inject(OverlayHostService);
  private readonly motion = inject(MotionAndSoundService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  private readonly toast = inject(AppToastService);
  private readonly orchestrator = inject(RewardOrchestrator);
  private readonly gamification = inject(GamificationClient);
  private readonly enrollments = inject(EnrollmentsClient);
  private readonly courses = inject(CoursesClient);
  private readonly categoriesClient = inject(CategoriesClient);
  private readonly progress = inject(ProgressClient);
  private readonly leagues = inject(LeaguesClient);
  private readonly meClient = inject(MeClient);
  protected readonly activePet = inject(ActivePetService);
  private readonly identity = inject(IdentityCacheService);
  private readonly growth = inject(GrowthLinksService);
  private readonly downloads = inject(DownloadService);
  private readonly network = inject(NetworkStatusService);
  private readonly telemetry = inject(TelemetryService);
  /** Onboarding asks for the date of birth first when the account has none. */
  protected readonly ageGate = inject(AgeGateService);
  protected readonly sync = inject(OfflineSyncService);
  /** Epoch ms of the oldest cached section shown offline, or null. */
  protected readonly fromCache = signal<number | null>(null);
  private readonly serverQuests = signal<DailyQuest[] | null>(null);
  private enrolledCategoryIds = new Set<string>();
  /** Hides the shop link while `shop.enabled` is off. */
  protected readonly flags = inject(FeatureFlagsService);
  protected readonly xpSvc = inject(XpService);
  protected readonly coinSvc = inject(CoinService);
  protected readonly streakSvc = inject(StreakService);

  protected readonly displayName = computed(
    () => this.auth.user()?.displayName ?? '',
  );
  protected readonly loadingSummary = signal(true);
  protected readonly loadingLearning = signal(true);
  /** Today's quests, advanced optimistically by queued completions. */
  protected readonly quests = computed<DailyQuest[] | null>(() => {
    const q = this.serverQuests();
    return q ? optimisticQuests(q, this.sync.pendingEstimate()) : null;
  });
  protected readonly questsFailed = signal(false);
  protected readonly questsDone = computed(() => {
    const q = this.quests();
    return this.questsFresh() && !!q?.length && q.every((x) => x.completed);
  });
  /** The device day the quests on screen are from (cached ones: saved then). */
  private readonly questsDay = signal<string | null>(null);
  private readonly questsLoading = signal(true);
  private readonly onScreen = signal(false);
  /** Today, kept current while the page stays open past midnight. */
  private readonly day = signal(deviceDay());
  /** Whose quests are on screen: Today can outlive a sign-out. */
  private readonly questsFor = signal<string | undefined>(undefined);
  /** This learner's quests, and from today. */
  private readonly questsFresh = computed(
    () =>
      this.questsDay() === this.day() &&
      this.questsFor() === this.auth.user()?.id,
  );
  private readonly sweeps = signal<Readonly<Record<string, string>>>({});
  private readonly lastSweep = computed(() => {
    const user = this.auth.user()?.id;
    return (user && this.sweeps()[user]) || lastSweep(user);
  });
  /**
   * Today's quests all done, confirmed by the server (not the offline
   * estimate), and not celebrated yet.
   */
  private readonly sweepDue = computed(() => {
    const q = this.serverQuests();
    return (
      !!q?.length &&
      q.every((x) => x.completed) &&
      this.questsFresh() &&
      sweepId(q) !== this.lastSweep()
    );
  });
  /** The pet's line, from the celebration on. */
  protected readonly swept = computed(
    () =>
      this.questsDone() && sweepId(this.quests() ?? []) === this.lastSweep(),
  );
  private readonly summary = signal<GamificationSummary | null>(null);
  /** Spaced-repetition reviews due now; needs the network to answer them. */
  protected readonly reviewsDue = computed(() =>
    this.network.online() ? (this.summary()?.reviewsDue ?? 0) : 0,
  );
  /** The week strip. A cached week from another day is not this week. */
  protected readonly week = computed(() => {
    const week = this.summary()?.streak.week;
    const last = week?.at(-1);
    if (!week || !last) return null;
    if (this.fromCache() !== null && last.date !== deviceDay()) return null;
    // A lesson queued offline already counts for today.
    return this.sync.pendingEstimate().lessons
      ? [...week.slice(0, -1), { ...last, completed: true }]
      : week;
  });
  protected readonly nextInvite = computed(() =>
    nextStreakInvite(
      this.streakSvc.currentDays(),
      this.summary()?.streak.longestDays,
    ),
  );
  /** No pet yet: 'lesson' until the first lesson, then 'nest' (it waits). */
  protected readonly firstPet = computed<'lesson' | 'nest' | null>(() => {
    const s = this.summary();
    if (!s || this.identity.identity() === null || this.activePet.pet())
      return null;
    return s.totalXp > 0 ? 'nest' : 'lesson';
  });
  protected readonly continueCard = signal<ContinueCard | null>(null);
  protected readonly enrollmentCount = signal(0);
  protected readonly catalog = signal<CourseListItem[]>([]);
  protected readonly categories = signal<Category[]>([]);
  protected readonly league = signal<CurrentLeague | null>(null);
  protected readonly onboarding = signal(false);
  private enrolledCourseIds = new Set<string>();

  protected readonly recommendations = computed(() =>
    recommendCourses(this.catalog(), {
      goal: this.goal(),
      enrolledIds: this.enrolledCourseIds,
      enrolledCategoryIds: this.enrolledCategoryIds,
      categories: this.categories(),
    }),
  );
  private readonly goal = signal<OnboardingGoal | null>(null);

  /**
   * The hero: my pet in its scene, from the offline identity bundle (so it
   * renders offline), with today's mood from `ActivePetService`.
   */
  protected readonly portrait = computed<PortraitIdentity | null>(() => {
    const userId = this.auth.user()?.id;
    // Before the first prime: initials on the default colour.
    const bundle =
      this.identity.identity() ??
      (userId
        ? { userId, displayName: this.displayName(), fetchedAt: 0 }
        : null);
    return ownPortrait(bundle as CachedIdentity | null, {
      pet: this.activePet.pet(),
      displayName: this.displayName() || undefined,
    });
  });

  protected readonly leagueReset = computed(() => {
    const lg = this.league();
    const locale = this.i18n.currentLocale();
    return lg ? resetWeekday(lg.resetAt, locale) : '';
  });

  protected readonly slides = computed<OnboardingSlide[]>(() => {
    this.i18n.currentLocale();
    const t = (k: string) => this.i18n.t(k);
    return [
      {
        id: 'learn',
        icon: 'school',
        scene: 'welcome1',
        title: t('student.onboarding.slides.learn.title'),
        body: t('student.onboarding.slides.learn.body'),
      },
      {
        id: 'streak',
        icon: 'flame',
        scene: 'welcome2',
        title: t('student.onboarding.slides.streak.title'),
        body: t('student.onboarding.slides.streak.body'),
      },
      {
        id: 'rewards',
        icon: 'gift',
        scene: 'welcome3',
        title: t('student.onboarding.slides.rewards.title'),
        body: t('student.onboarding.slides.rewards.body'),
      },
    ];
  });

  constructor() {
    this.goal.set(this.readGoal());
    void this.loadAll();
    if (this.growth.hasPending()) void this.claimGrowth();

    // A lesson cheer waits until we know whether the bigger one is coming:
    // only one of the two plays.
    effect(() => {
      const hold = this.onScreen() && (this.questsLoading() || this.sweepDue());
      untracked(() => this.petReactions.hold(hold));
    });
    effect(() => {
      if (!this.onScreen() || this.questsLoading() || !this.sweepDue()) return;
      // After level-ups, badges and the starter nest, never under them.
      if (this.overlays.current() || this.onboarding()) return;
      if (this.nestPrompt()?.busy() || this.ageGate.birthDate() === null)
        return;
      untracked(() => this.celebrateSweep());
    });
    // Lessons finished offline reached the server while Today is open: the
    // estimate is gone, so ask for the real quests.
    let queued = 0;
    effect(() => {
      const { lessons } = this.sync.pendingEstimate();
      const synced = queued > 0 && lessons === 0;
      queued = lessons;
      if (synced && untracked(this.onScreen))
        untracked(() => void this.loadSummary());
    });
    // Reopened on Today after a night in the background.
    const onVisible = () => {
      if (!document.hidden && this.onScreen()) this.reloadIfStale();
    };
    document.addEventListener('visibilitychange', onVisible);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('visibilitychange', onVisible);
      this.petReactions.hold(false);
    });
  }

  private scrolling = false;

  /** Every quest of the day is done. No sound: the last quest had its own. */
  private celebrateSweep(): void {
    if (this.scrolling) return;
    const reduced = this.motion.reducedMotion();
    const portrait = this.host.querySelector('.hero__portrait');
    const content =
      this.host.querySelector<HTMLIonContentElement>('ion-content');
    // Back from a lesson opened further down: bring the pet into view first.
    // The lesson cheer stays held meanwhile.
    if (
      portrait &&
      content?.scrollToTop &&
      portrait.getBoundingClientRect().top < content.getBoundingClientRect().top
    ) {
      this.scrolling = true;
      void content
        .scrollToTop(reduced ? 0 : 300)
        .catch(() => undefined)
        .then(() => {
          this.scrolling = false;
          if (this.onScreen() && this.sweepDue()) this.playSweep(reduced);
        });
      return;
    }
    this.playSweep(reduced);
  }

  private playSweep(reduced: boolean): void {
    const user = this.auth.user()?.id;
    if (!user) return;
    const id = sweepId(this.serverQuests() ?? []);
    saveSweep(user, id);
    this.sweeps.update((s) => ({ ...s, [user]: id }));
    if (reduced) return;
    this.petReactions.cheer('levelUp', { replay: false });
    const r = this.host
      .querySelector('.hero__portrait')
      ?.getBoundingClientRect();
    if (!r) return;
    void confettiBurst({
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
      count: SWEEP_CONFETTI,
      durationMs: 1000,
    });
  }

  private entered = false;
  private readonly mutations = inject(MutationTracker);
  private writesAtLoad = 0;
  private readonly nestPrompt = viewChild(StarterNestPromptComponent);

  /**
   * Back on Today (after a lesson, say): progress, quests and the pet's
   * mood may have changed. The first entry is covered by the
   * constructor's `loadAll()`.
   */
  ionViewWillEnter(): void {
    this.onScreen.set(true);
    const writes = this.mutations.count;
    // Only when the learner changed something since the last load: a plain
    // tab hop would otherwise spend eight requests of the per-minute API
    // allowance on data that cannot have moved (pull to refresh still works).
    if (this.entered && !this.reloadIfStale() && writes !== this.writesAtLoad) {
      void this.activePet.refresh();
      // The page stays mounted under a lesson: without this the continue
      // card still pointed at the lesson just finished, quests did not
      // tick, and the starter nest never opened after the first lesson.
      void this.loadSummary();
      void this.loadLearning();
      this.nestPrompt()?.recheck();
    }
    this.writesAtLoad = writes;
    this.entered = true;
  }

  /** Left open overnight, or another learner signed in: load it all again. */
  private reloadIfStale(): boolean {
    this.day.set(deviceDay());
    if (this.questsDay() === null || this.questsFresh()) return false;
    void this.loadAll();
    this.nestPrompt()?.recheck();
    return true;
  }

  ionViewWillLeave(): void {
    this.onScreen.set(false);
  }

  /** The hero's "meet your first pet": the nest, also after "Not now". */
  protected openFirstNest(): void {
    clearStarterNestLater(this.auth.user()?.id);
    this.nestPrompt()?.recheck();
  }

  protected async onRefresh(ev: RefresherCustomEvent): Promise<void> {
    await this.loadAll();
    await ev.target.complete();
  }

  private readGoal(): OnboardingGoal | null {
    return this.readGoalRecord().goal;
  }

  private readGoalRecord(): LocalGoalRecord {
    const key = this.onboardingKey();
    try {
      return readGoalRecord(key ? localStorage.getItem(key) : null);
    } catch {
      return { goal: null, synced: false };
    }
  }

  /** Remember that the device's goal reached the account (migrate once). */
  private markGoalSynced(): void {
    const key = this.onboardingKey();
    try {
      const raw = key ? localStorage.getItem(key) : null;
      if (key && raw)
        localStorage.setItem(
          key,
          JSON.stringify({ ...JSON.parse(raw), synced: true }),
        );
    } catch {
      // Storage unavailable: the account copy is what counts.
    }
  }

  /**
   * "Recommended next" goal (LRN-10): the account's `onboardingGoal`, else
   * this device's onboarding pick — sent up once when the account has none
   * (goals picked before the server stored them, or saved offline).
   */
  private async loadGoal(): Promise<void> {
    const local = this.readGoalRecord();
    let me: MeResponse | null = null;
    try {
      me = await this.cached('me', () => this.meClient.me());
    } catch {
      me = null;
    }
    const { goal, migrate } = resolveOnboardingGoal(me, local);
    this.goal.set(goal);
    if (!migrate || !goal || !this.network.online()) return;
    try {
      await this.meClient.update({ onboardingGoal: goal });
      this.markGoalSynced();
    } catch {
      // Not sent: the next Today load tries again.
    }
  }

  /** Last-response cache for offline (docs/16 §3), per user. */
  private cached<T>(
    name: string,
    fetch: () => Promise<T>,
    /** When the value was saved, or null for a fresh one. */
    savedAt?: (at: number | null) => void,
  ): Promise<T> {
    return withResponseCache(
      this.auth.user()?.id,
      `today:${name}`,
      this.network.online(),
      fetch,
    ).then((r) => {
      const at = r.fromCache;
      savedAt?.(at);
      if (at !== null)
        this.fromCache.update((v) => (v === null ? at : Math.min(v, at)));
      return r.value;
    });
  }

  private async loadAll(): Promise<void> {
    this.fromCache.set(null);
    void this.activePet.refresh();
    const [totalXp, enrollments] = await Promise.all([
      this.loadSummary(),
      this.loadLearning(),
      this.loadLeague(),
      this.loadGoal(),
    ]);
    if (totalXp !== null && enrollments !== null)
      void this.maybeOnboard(totalXp, enrollments).finally(() =>
        // The shell's date-of-birth prompt waits for this decision.
        this.ageGate.todayOnboarding.set(
          this.onboarding() ? 'onboarding' : 'none',
        ),
      );
    else this.ageGate.todayOnboarding.set('none');
  }

  /** Canonical XP / coins / streak + today's quests. */
  private async loadSummary(): Promise<number | null> {
    this.questsLoading.set(true);
    let questsAt: number | null = null;
    const user = this.auth.user()?.id;
    try {
      const [summary, quests] = await Promise.all([
        this.cached('summary', () => this.gamification.summary()),
        this.cached(
          'quests',
          () => this.gamification.questsToday(),
          (at) => (questsAt = at),
        ).catch(() => {
          this.questsFailed.set(true);
          return [] as QuestView[];
        }),
      ]);
      this.orchestrator.reconcile({
        totalXp: summary.totalXp,
        coins: summary.coins,
        streakDays: summary.streak.currentDays,
        freezesAvailable: summary.streak.freezesAvailable,
      });
      this.summary.set(summary);
      this.questsDay.set(
        deviceDay(questsAt === null ? undefined : new Date(questsAt)),
      );
      this.questsFor.set(user);
      this.serverQuests.set(quests.map(toDailyQuest));
      return summary.totalXp;
    } catch (err) {
      this.toast.error(err);
      return null;
    } finally {
      this.loadingSummary.set(false);
      this.questsLoading.set(false);
    }
  }

  /** Enrollments → continue card; catalog → recommendations + onboarding. */
  private async loadLearning(): Promise<number | null> {
    try {
      const [mine, catalog, categories] = await Promise.all([
        this.cached('enrollments', () => this.enrollments.mine()),
        this.cached('catalog', () =>
          this.courses.list({ status: 'PUBLISHED', take: 24 }),
        ),
        this.cached('categories', () =>
          this.categoriesClient.list({ take: 100 }),
        )
          .then((r) => r.items)
          .catch(() => []),
      ]);
      this.enrolledCourseIds = new Set(mine.map((e) => e.courseId));
      const byId = new Map(catalog.items.map((c) => [c.id, c]));
      this.enrolledCategoryIds = new Set(
        mine.flatMap((e) => byId.get(e.courseId)?.categoryIds ?? []),
      );
      this.enrollmentCount.set(mine.length);
      this.catalog.set(catalog.items);
      this.categories.set(categories);
      const pick = pickContinue(mine);
      this.continueCard.set(pick ? await this.resolveNextLesson(pick) : null);
      return mine.length;
    } catch (err) {
      this.toast.error(err);
      return null;
    } finally {
      this.loadingLearning.set(false);
    }
  }

  /** First lesson of the course the learner hasn't completed yet. */
  private async resolveNextLesson(e: MyEnrollment): Promise<ContinueCard> {
    const pct = e.progress.totalLessons
      ? Math.round(
          (e.progress.completedLessons / e.progress.totalLessons) * 100,
        )
      : 0;
    try {
      const [detail, prog] = await Promise.all([
        this.cached(`course:${e.courseId}`, () =>
          this.courses.detail(e.course.slug),
        ),
        this.cached(`progress:${e.courseId}`, () =>
          this.progress.forCourse(e.courseId),
        ),
      ]);
      // Queued offline completions count as done for "continue".
      for (const id of this.sync.pendingLessonIds())
        prog.items.push({ lessonId: id } as (typeof prog.items)[number]);
      const done = new Set(prog.items.map((i) => i.lessonId));
      const next =
        detail.modules.flatMap((m) => m.lessons).find((l) => !done.has(l.id)) ??
        null;
      return {
        enrollment: e,
        lessonId: next?.id ?? null,
        lessonTitle: next?.title ?? null,
        pct,
      };
    } catch {
      return { enrollment: e, lessonId: null, lessonTitle: null, pct };
    }
  }

  private async loadLeague(): Promise<void> {
    try {
      this.league.set(
        await this.cached('league', () => this.leagues.currentLeague()),
      );
    } catch {
      // No cohort yet this week (404) or offline — the widget just hides.
      this.league.set(null);
    }
  }

  private onboardingKey(): string | null {
    const id = this.auth.user()?.id;
    return id ? ONBOARDING_KEY + id : null;
  }

  /**
   * The server's `onboardedAt` is the source of truth (it follows the
   * learner across devices); the local key only saves the /me round trip.
   */
  private async maybeOnboard(
    totalXp: number,
    enrollments: number,
  ): Promise<void> {
    const key = this.onboardingKey();
    if (!key) return;
    let dismissed = false;
    try {
      dismissed = localStorage.getItem(key) !== null;
    } catch {
      dismissed = false;
    }
    if (!needsOnboarding({ totalXp, enrollments, dismissed })) return;
    try {
      const me = await this.meClient.me();
      dismissed = me.onboardedAt !== null;
    } catch {
      // Can't confirm (offline): don't interrupt with onboarding.
      dismissed = true;
    }
    this.onboarding.set(needsOnboarding({ totalXp, enrollments, dismissed }));
  }

  protected async onOnboardingDone(ev: {
    goal: OnboardingGoal | null;
    course: CourseListItem | null;
  }): Promise<void> {
    this.onboarding.set(false);
    this.ageGate.todayOnboarding.set('none');
    // docs/05 §9 funnel (docs/10 §2 onboarding steps).
    this.telemetry.onboardingStep('goal', { goal: ev.goal ?? 'skipped' });
    this.telemetry.onboardingStep('track', {
      courseId: ev.course?.id ?? null,
      skipped: !ev.course,
    });
    this.goal.set(ev.goal);
    const key = this.onboardingKey();
    try {
      if (key)
        localStorage.setItem(
          key,
          JSON.stringify({ goal: ev.goal, at: new Date().toISOString() }),
        );
    } catch {
      // Storage unavailable: the server flag below still applies.
    }
    // The goal goes to the account too (LRN-10); offline, the local record
    // (synced: false) is migrated up by a later Today load.
    this.meClient
      .update({
        onboarded: true,
        ...(ev.goal ? { onboardingGoal: ev.goal } : {}),
      })
      .then(() => {
        if (ev.goal) this.markGoalSynced();
      })
      .catch(() => {
        // Offline: the local key keeps it dismissed on this device.
      });
    if (!ev.course) return;
    try {
      await this.enrollments.enroll(ev.course.id);
      this.downloads.onEnrolled(ev.course.id);
    } catch (err) {
      this.toast.error(err);
    }
    // Onboarding step 5: launch the first lesson directly (docs/05).
    void this.router.navigate(await firstLessonRoute(this.courses, ev.course));
  }

  private async claimGrowth(): Promise<void> {
    const res = await this.growth.claimPending();
    if (res.referral === 'claimed') {
      this.toast.show({
        message: 'student.growth.referral.claimed',
        kind: 'success',
      });
    }
    if (res.invite && res.invite.status === 'accepted') {
      this.toast.show({
        message: 'student.growth.invite.accepted',
        kind: 'success',
        params: { name: res.invite.friendName },
      });
    }
  }
}
