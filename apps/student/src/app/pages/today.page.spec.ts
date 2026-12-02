import { CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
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
  RewardOrchestrator,
  StreakService,
  XpService,
} from '@codify/gamification-engine';
import { provideI18n } from '@codify/i18n';
import { AgeGateService } from '../components/birth-date/birth-date';
import { FriendsActivityComponent } from '../components/friends-activity.component';
import { NotificationBell } from '../components/notification-bell.component';
import { PromoBanner } from '../components/promotions/promo-banner.component';
import { StarterNestPromptComponent } from '../components/starter-nest-prompt.component';
import { OnboardingFlowComponent } from '../components/onboarding-flow.component';
import { CachedDataChip } from '../offline/cached-data-chip.component';
import { DownloadService } from '../offline/download.service';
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

describe('TodayPage league card', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('shows the plain weekday, never changes, and starts no interval', async () => {
    const interval = jest.spyOn(globalThis, 'setInterval');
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
          useValue: { summary: fail, questsToday: fail },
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
        { provide: ItemsClient, useValue: { avatar: fail } },
        {
          provide: ActivePetService,
          useValue: { pet: signal(null), refresh: jest.fn() },
        },
        { provide: GrowthLinksService, useValue: { hasPending: () => false } },
        { provide: DownloadService, useValue: {} },
        { provide: NetworkStatusService, useValue: { online: signal(true) } },
        { provide: TelemetryService, useValue: { track: jest.fn() } },
        {
          provide: AgeGateService,
          useValue: { todayOnboarding: signal(null), birthDate: signal(null) },
        },
        {
          provide: OfflineSyncService,
          useValue: {
            pendingEstimate: signal(null),
            pendingLessonIds: () => [],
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
