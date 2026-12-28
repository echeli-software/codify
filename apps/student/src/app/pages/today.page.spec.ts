import { CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { MutationTracker } from '../platform/mutation-tracker';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import {
  CategoriesClient,
  CoursesClient,
  EnrollmentsClient,
  GamificationClient,
  ItemsClient,
  LeaguesClient,
  MeClient,
  ProgressClient,
} from '@codify/api-client';
import { AuthService } from '@codify/auth';
import {
  CoinService,
  MotionAndSoundService,
  OverlayHostService,
  RewardOrchestrator,
  StreakService,
  XpService,
} from '@codify/gamification-engine';
import { PetReactionService } from '@codify/ui-ionic';
import { petEntry } from '@codify/domain';
import { provideI18n } from '@codify/i18n';
import { AgeGateService } from '../components/birth-date/birth-date';
import { FriendsActivityComponent } from '../components/friends-activity.component';
import { NotificationBell } from '../components/notification-bell.component';
import { PromoBanner } from '../components/promotions/promo-banner.component';
import { StarterNestPromptComponent } from '../components/starter-nest-prompt.component';
import { OnboardingFlowComponent } from '../components/onboarding-flow.component';
import { CachedDataChip } from '../offline/cached-data-chip.component';
import { DownloadService } from '../offline/download.service';
import { IdentityCacheService } from '../offline/identity-cache.service';
import { saveResponse } from '../offline/response-cache';
import { NetworkStatusService } from '../offline/network-status.service';
import { OfflineSyncService } from '../offline/offline-sync.service';
import { ActivePetService } from '../pets/active-pet.service';
import { AppToastService } from '../platform/app-toast.service';
import { FeatureFlagsService } from '../platform/feature-flags.service';
import { TelemetryService } from '../telemetry/telemetry.service';
import { GrowthLinksService } from './shared/growth-links.service';
import { TodayPage } from './today.page';

const LEAGUE = {
  tier: 'BRONZE',
  weekStart: '2026-11-30T00:00:00Z',
  resetAt: '2026-12-07T12:00:00Z',
  promoteCount: 10,
  demoteCount: 5,
  cohortSize: 30,
  myRank: 4,
  myWeeklyXp: 120,
  members: [],
};
// Weekday depends on the viewer's zone for an absolute instant.
const DAY = /new week starts (Sunday|Monday|Tuesday)/;

async function mount(
  opts: {
    pet?: unknown;
    bundle?: unknown;
    summary?: unknown;
    quests?: unknown[];
    online?: boolean;
  } = {},
): Promise<ReturnType<typeof TestBed.createComponent<TodayPage>>> {
  const fail = jest.fn().mockRejectedValue(new Error('x'));
  await TestBed.configureTestingModule({
    imports: [TodayPage],
    providers: [
      provideRouter([]),
      provideIonicAngular(),
      provideI18n(),
      { provide: AuthService, useValue: { user: signal({ id: 'u1' }) } },
      { provide: AppToastService, useValue: { error: jest.fn() } },
      {
        provide: RewardOrchestrator,
        useValue: { reconcile: jest.fn(), toast: signal(null) },
      },
      {
        provide: GamificationClient,
        useValue: {
          summary: opts.summary ? jest.fn(async () => opts.summary) : fail,
          questsToday: opts.quests ? jest.fn(async () => opts.quests) : fail,
        },
      },
      { provide: EnrollmentsClient, useValue: { mine: fail } },
      { provide: CoursesClient, useValue: { list: fail } },
      { provide: CategoriesClient, useValue: { list: fail } },
      { provide: ProgressClient, useValue: {} },
      {
        provide: LeaguesClient,
        useValue: { currentLeague: jest.fn(async () => LEAGUE) },
      },
      { provide: MeClient, useValue: { me: fail } },
      { provide: ItemsClient, useValue: {} },
      {
        provide: ActivePetService,
        useValue: { pet: signal(opts.pet ?? null), refresh: jest.fn() },
      },
      {
        provide: IdentityCacheService,
        useValue: { identity: signal(opts.bundle ?? null) },
      },
      { provide: GrowthLinksService, useValue: { hasPending: () => false } },
      { provide: DownloadService, useValue: {} },
      {
        provide: NetworkStatusService,
        useValue: { online: signal(opts.online ?? true) },
      },
      { provide: TelemetryService, useValue: { track: jest.fn() } },
      {
        provide: AgeGateService,
        useValue: {
          todayOnboarding: signal(null),
          birthDate: signal('2000-01-01'),
        },
      },
      {
        provide: OfflineSyncService,
        useValue: {
          pendingEstimate: signal({ lessons: 0, xp: 0, coins: 0 }),
          pendingLessonIds: signal(new Set<string>()),
        },
      },
      {
        provide: FeatureFlagsService,
        useValue: { shopEnabled: signal(false) },
      },
      {
        provide: XpService,
        useValue: { level: signal(1), displayed: signal(0) },
      },
      { provide: CoinService, useValue: { displayed: signal(0) } },
      {
        provide: StreakService,
        useValue: { currentDays: signal(0), freezesAvailable: signal(0) },
      },
    ],
  })
    // Heavy children are irrelevant to the league card.
    .overrideComponent(TodayPage, {
      remove: {
        imports: [
          OnboardingFlowComponent,
          StarterNestPromptComponent,
          FriendsActivityComponent,
          NotificationBell,
          PromoBanner,
          CachedDataChip,
        ],
      },
      add: { schemas: [CUSTOM_ELEMENTS_SCHEMA] },
    })
    .compileComponents();
  const f = TestBed.createComponent(TodayPage);
  f.detectChanges();
  await jest.advanceTimersByTimeAsync(0);
  f.detectChanges();
  return f;
}

describe('TodayPage league card', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('shows the plain weekday, never changes, and starts no interval', async () => {
    const interval = jest.spyOn(globalThis, 'setInterval');
    const f = await mount();
    const el = () =>
      f.nativeElement.querySelector('[data-testid="league-widget"]');
    const before = el()?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    expect(before).toMatch(DAY);
    expect(before).not.toMatch(/\d+:\d{2}/);
    await jest.advanceTimersByTimeAsync(61_000);
    f.detectChanges();
    expect(el()?.textContent?.replace(/\s+/g, ' ').trim()).toBe(before);
    expect(interval).not.toHaveBeenCalled();
  });
});

describe('TodayPage re-entry', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('reloads progress and quests when the learner comes back after a write (not on first entry or a plain tab hop)', async () => {
    const f = await mount();
    // The spec's clients share one failing mock: count its calls.
    const calls = TestBed.inject(EnrollmentsClient).mine as jest.Mock;
    const first = calls.mock.calls.length;
    f.componentInstance.ionViewWillEnter();
    await jest.advanceTimersByTimeAsync(0);
    expect(calls.mock.calls.length).toBe(first);
    // A plain tab hop (nothing written since): no reload.
    f.componentInstance.ionViewWillEnter();
    await jest.advanceTimersByTimeAsync(0);
    expect(calls.mock.calls.length).toBe(first);
    // The learner finished a lesson (a write went through): reload.
    TestBed.inject(MutationTracker).bump();
    f.componentInstance.ionViewWillEnter();
    await jest.advanceTimersByTimeAsync(0);
    expect(calls.mock.calls.length).toBeGreaterThan(first);
  });
});

describe('TodayPage hero', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('today hero is a scene portrait linking to /pets', async () => {
    const capi = petEntry('capivara.base');
    if (!capi) throw new Error('catalog');
    const pet = {
      art: capi.art,
      stage: 'teen',
      nickname: 'Bolota',
      names: capi.names,
      mood: 'happy',
    };
    const f = await mount({
      pet,
      bundle: {
        userId: 'u1',
        serverUserId: 's1',
        displayName: 'Ana',
        activePet: pet,
        look: {
          equipped: {
            FRAME: { itemId: 'f', spriteAssetId: 'frame:stars' },
            BACKGROUND: undefined,
            EMOTE: undefined,
          },
          color: 'c09',
        },
        fetchedAt: 0,
      },
    });
    const hero = f.nativeElement.querySelector(
      '[data-testid="today-hero"]',
    ) as HTMLElement;
    const link = hero.querySelector('a.hero__portrait');
    expect(link?.getAttribute('href')).toBe('/pets');
    expect(link?.getAttribute('aria-label')).toBe("Change your pet's look");
    const portrait = link?.querySelector('cdf-pet-portrait');
    expect(portrait?.getAttribute('data-variant')).toBe('scene');
    // The level stays beside the portrait (F39), not as a ring.
    expect(hero.querySelector('cdf-level-badge')).not.toBeNull();
  });
});

describe('TodayPage return hooks', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    localStorage.clear();
  });
  afterEach(() => jest.useRealTimers());

  const summary = (over: Record<string, unknown> = {}) => ({
    totalXp: 40,
    level: 1,
    coins: 0,
    reviewsDue: 0,
    streak: { currentDays: 1, longestDays: 1, freezesAvailable: 0, week: [] },
    ...over,
  });
  const bundle = { userId: 'u1', displayName: 'Ana', fetchedAt: 1 };
  const q = (completed: boolean) => ({
    id: completed ? 'a' : 'b',
    title: 'Quest',
    kind: 'LESSON_COUNT',
    progress: completed ? 1 : 0,
    target: 1,
    xpReward: 5,
    coinReward: 5,
    completed,
  });
  const find = (f: { nativeElement: HTMLElement }, id: string) =>
    f.nativeElement.querySelector(`[data-testid=${id}]`);

  it('shows the week and the due reviews from the summary', async () => {
    const week = Array.from({ length: 7 }, (_, i) => ({
      date: `2026-12-${21 + i}`,
      completed: i === 6,
      frozen: false,
    }));
    const f = await mount({
      summary: summary({
        reviewsDue: 3,
        streak: {
          currentDays: 1,
          longestDays: 1,
          freezesAvailable: 0,
          week,
        },
      }),
      quests: [q(true), q(false)],
    });
    expect(find(f, 'streak-week')).not.toBeNull();
    // Once, as a week: the count itself is in the shell header.
    expect(find(f, 'hero-streak')).toBeNull();
    const card = find(f, 'review-card');
    expect(card?.textContent).toContain('3 lessons to review');
    expect(card?.getAttribute('href')).toBe('/skills/review');
    expect(find(f, 'quests-done')).toBeNull();
  });

  it('has a closing line once every quest is done, and no empty review card', async () => {
    const f = await mount({ summary: summary(), quests: [q(true)] });
    expect(find(f, 'quests-done')).not.toBeNull();
    // No week to show: the hero says the streak instead.
    expect(find(f, 'streak-week')).toBeNull();
    expect(find(f, 'hero-streak')).not.toBeNull();
    expect(find(f, 'review-card')).toBeNull();
  });

  it('before the first pet the hero is the mascot: a lesson first, then the nest', async () => {
    const fresh = await mount({ summary: summary({ totalXp: 0 }), bundle });
    expect(find(fresh, 'hero-mascot')).not.toBeNull();
    expect(find(fresh, 'first-pet-hint')).not.toBeNull();
    TestBed.resetTestingModule();
    const started = await mount({ summary: summary(), bundle });
    expect(find(started, 'first-pet-nest')).not.toBeNull();
    expect(find(started, 'first-pet-hint')).toBeNull();
  });
});

describe('TodayPage: every quest done', () => {
  const quests = (completed = true) =>
    ['a2', 'a1'].map((id) => ({
      id,
      templateId: id,
      slug: id,
      kind: 'LESSON_COUNT',
      title: id,
      target: 1,
      progress: completed ? 1 : 0,
      completed,
      xpReward: 10,
      coinReward: 5,
      difficulty: 1,
    }));
  const enter = (f: ComponentFixture<TodayPage>) => {
    f.componentInstance.ionViewWillEnter();
    TestBed.tick();
    f.detectChanges();
  };
  let cheer: jest.SpyInstance;
  const SUMMARY = {
    totalXp: 50,
    coins: 5,
    level: 1,
    streak: { currentDays: 1, longestDays: 1, freezesAvailable: 0 },
  };

  beforeEach(() => {
    jest.useFakeTimers();
    localStorage.clear();
    cheer = jest.spyOn(PetReactionService.prototype, 'cheer');
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    TestBed.resetTestingModule();
  });
  const has = (f: ComponentFixture<TodayPage>, id: string) =>
    !!(f.nativeElement as HTMLElement).querySelector(`[data-testid=${id}]`);

  it('celebrates once, then keeps the finished state', async () => {
    const f = await mount({ quests: quests(), summary: SUMMARY });
    expect(cheer).not.toHaveBeenCalled(); // not on screen yet
    enter(f);
    expect(cheer).toHaveBeenCalledTimes(1);
    expect(cheer).toHaveBeenCalledWith('levelUp', { replay: false });
    expect(has(f, 'quest-sweep')).toBe(true);
    expect(has(f, 'quests-done')).toBe(true);
    expect(has(f, 'daily-quests')).toBe(false);
    f.componentInstance.ionViewWillLeave();
    enter(f);
    expect(cheer).toHaveBeenCalledTimes(1);

    // A reload, or a second sign-in on this device.
    f.destroy();
    TestBed.resetTestingModule();
    const again = await mount({ quests: quests(), summary: SUMMARY });
    enter(again);
    expect(cheer).toHaveBeenCalledTimes(1);
    expect(has(again, 'quests-done')).toBe(true);
  });

  it('an open quest or an empty list is not a finished day', async () => {
    for (const q of [[...quests(), ...quests(false)], []]) {
      const f = await mount({ quests: q, summary: SUMMARY });
      enter(f);
      expect(cheer).not.toHaveBeenCalled();
      expect(has(f, 'quests-done')).toBe(false);
      TestBed.resetTestingModule();
    }
  });

  it('waits for the overlay on screen, holding the lesson cheer', async () => {
    const f = await mount({ quests: quests(), summary: SUMMARY });
    const overlays = TestBed.inject(OverlayHostService);
    const pet = TestBed.inject(PetReactionService);
    void overlays.showBadgeUnlock({ slug: 'b', name: 'B' } as never);
    enter(f);
    expect(cheer).not.toHaveBeenCalled();
    expect(pet.held()).toBe(true);
    overlays.dismiss();
    TestBed.tick();
    expect(cheer).toHaveBeenCalledTimes(1);
    TestBed.tick();
    expect(pet.held()).toBe(false);
  });

  it('reduced motion: the line only', async () => {
    const f = await mount({ quests: quests(), summary: SUMMARY });
    jest
      .spyOn(TestBed.inject(MotionAndSoundService), 'reducedMotion')
      .mockReturnValue(true);
    enter(f);
    expect(cheer).not.toHaveBeenCalled();
    expect(has(f, 'quest-sweep')).toBe(true);
  });

  it('yesterday’s cached quests do not celebrate', async () => {
    saveResponse('u1', 'today:quests', quests());
    const key = Object.keys(localStorage).find((k) => k.includes('quests'))!;
    const stored = JSON.parse(localStorage.getItem(key)!);
    localStorage.setItem(
      key,
      JSON.stringify({ ...stored, savedAt: Date.now() - 86_400_000 }),
    );
    saveResponse('u1', 'today:summary', SUMMARY);
    const f = await mount({ online: false });
    enter(f);
    expect(cheer).not.toHaveBeenCalled();
    expect(has(f, 'quests-done')).toBe(false);
    expect(has(f, 'quest-sweep')).toBe(false);
  });

  it('left open past midnight: loads the new day instead of the old line', async () => {
    const f = await mount({ quests: quests(), summary: SUMMARY });
    enter(f);
    expect(has(f, 'quest-sweep')).toBe(true);
    const today = TestBed.inject(GamificationClient).questsToday as jest.Mock;
    const calls = today.mock.calls.length;
    document.dispatchEvent(new Event('visibilitychange'));
    expect(today.mock.calls.length).toBe(calls);
    today.mockResolvedValue(
      quests(false).map((q) => ({ ...q, id: `new-${q.id}` })),
    );
    jest.setSystemTime(Date.now() + 86_400_000);
    document.dispatchEvent(new Event('visibilitychange'));
    f.detectChanges();
    expect(has(f, 'quest-sweep')).toBe(false);
    await jest.advanceTimersByTimeAsync(0);
    expect(today.mock.calls.length).toBe(calls + 1);
    expect(has(f, 'quests-done')).toBe(false);
  });

  it('another learner on the same open page: not their finished day', async () => {
    const f = await mount({ quests: quests(), summary: SUMMARY });
    enter(f);
    expect(cheer).toHaveBeenCalledTimes(1);
    f.componentInstance.ionViewWillLeave();
    (
      TestBed.inject(AuthService).user as unknown as WritableSignal<unknown>
    ).set({ id: 'u2' });
    const today = TestBed.inject(GamificationClient).questsToday as jest.Mock;
    today.mockResolvedValue(
      quests(false).map((q) => ({ ...q, id: `b${q.id}` })),
    );
    enter(f);
    expect(has(f, 'quest-sweep')).toBe(false);
    await jest.advanceTimersByTimeAsync(0);
    expect(cheer).toHaveBeenCalledTimes(1);
  });

  it('asks for the real quests once queued lessons have synced', async () => {
    const f = await mount({ quests: quests(false), summary: SUMMARY });
    enter(f);
    const pending = TestBed.inject(OfflineSyncService)
      .pendingLessonIds as unknown as WritableSignal<unknown>;
    const today = TestBed.inject(GamificationClient).questsToday as jest.Mock;
    // A quiz the device could not grade: it counts for no estimate.
    pending.set(new Set(['quiz']));
    TestBed.tick();
    today.mockClear();
    today.mockResolvedValue(quests());
    pending.set(new Set());
    TestBed.tick();
    await jest.advanceTimersByTimeAsync(0);
    expect(today).toHaveBeenCalledTimes(1);
    TestBed.tick();
    expect(cheer).toHaveBeenCalledTimes(1);
  });

  it('waits for the date-of-birth prompt', async () => {
    const f = await mount({ quests: quests(), summary: SUMMARY });
    const birth = TestBed.inject(AgeGateService)
      .birthDate as unknown as WritableSignal<unknown>;
    birth.set(null);
    enter(f);
    expect(cheer).not.toHaveBeenCalled();
    birth.set('2000-01-01');
    TestBed.tick();
    expect(cheer).toHaveBeenCalledTimes(1);
  });
});
