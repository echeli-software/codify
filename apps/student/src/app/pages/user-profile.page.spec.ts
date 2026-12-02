import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
} from '@angular/router';
import {
  ActionSheetController,
  provideIonicAngular,
} from '@ionic/angular/standalone';
import { LeaguesClient } from '@codify/api-client';
import { AuthService } from '@codify/auth';
import { petEntry } from '@codify/domain';
import { I18nService, provideI18n } from '@codify/i18n';
import { BehaviorSubject } from 'rxjs';
import { ReportSheet } from '../components/report-sheet';
import { IdentityCacheService } from '../offline/identity-cache.service';
import { TelemetryService } from '../telemetry/telemetry.service';
import { UserProfilePage } from './user-profile.page';

const capi = petEntry('capivara.base');
if (!capi) throw new Error('catalog');

const PROFILE = {
  userId: 'u2',
  displayName: 'Bia',
  level: 4,
  tier: 'SILVER',
  totalXp: 900,
  nickname: 'Bolota',
  identity: {
    displayName: 'Bia',
    pet: { art: capi.art, stage: 'teen', names: capi.names },
    frame: null,
    background: null,
    color: 'c04',
  },
  badges: [],
  stats: { lessonsCompleted: 3, streakDays: 1, longestStreak: 2, friends: 0 },
};

async function mount(
  opts: { me?: string; server?: string; pick?: string } = {},
) {
  const reportSheet = {
    enabled: signal(true),
    openReportSheet: jest.fn().mockResolvedValue(true),
  };
  const sheets = {
    create: jest.fn(async () => ({
      present: jest.fn().mockResolvedValue(undefined),
      onDidDismiss: jest
        .fn()
        .mockResolvedValue({ data: opts.pick ?? 'report' }),
    })),
  };
  await TestBed.configureTestingModule({
    imports: [UserProfilePage],
    providers: [
      provideRouter([]),
      provideIonicAngular(),
      provideI18n(),
      {
        provide: ActivatedRoute,
        useValue: {
          paramMap: new BehaviorSubject(convertToParamMap({ id: 'u2' })),
          snapshot: { paramMap: convertToParamMap({ id: 'u2' }) },
        },
      },
      {
        provide: LeaguesClient,
        useValue: { profile: jest.fn(async () => PROFILE) },
      },
      {
        provide: AuthService,
        useValue: { user: signal({ id: opts.me ?? 'u1' }) },
      },
      { provide: TelemetryService, useValue: { track: jest.fn() } },
      { provide: ReportSheet, useValue: reportSheet },
      { provide: ActionSheetController, useValue: sheets },
      {
        provide: IdentityCacheService,
        useValue: { identity: signal({ serverUserId: opts.server ?? 's-1' }) },
      },
    ],
  }).compileComponents();
  TestBed.inject(I18nService).setLocale('en-US');
  const f = TestBed.createComponent(UserProfilePage);
  f.detectChanges();
  for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 0));
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement, reportSheet, sheets };
}

describe('UserProfilePage', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('user profile shows nickname + species and a Report action', async () => {
    const { f, el, reportSheet, sheets } = await mount();
    const hero = el.querySelector('[data-testid="profile-hero"]');
    const portrait = hero?.querySelector('cdf-pet-portrait');
    expect(portrait?.getAttribute('data-variant')).toBe('card');
    expect(portrait?.getAttribute('role')).toBe('img');
    expect(hero?.querySelector('cdf-avatar-renderer')).toBeNull();
    expect(
      el.querySelector('[data-testid="profile-pet"]')?.textContent,
    ).toContain('Bolota');
    expect(
      el.querySelector('[data-testid="profile-species"]')?.textContent,
    ).toContain('Capybara');

    const more = el.querySelector<HTMLButtonElement>(
      '[data-testid="profile-more"]',
    );
    expect(more).not.toBeNull();
    more?.click();
    for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 0));
    f.detectChanges();
    expect(sheets.create).toHaveBeenCalled();
    expect(reportSheet.openReportSheet).toHaveBeenCalledWith('u2', 'Bia');
  });

  it('no Report on my own profile', async () => {
    const { el } = await mount({ me: 'u2' });
    expect(el.querySelector('[data-testid="profile-more"]')).toBeNull();
    TestBed.resetTestingModule();
    // Dev stub auth: the server id is what matches.
    const dev = await mount({ me: 'dev-student', server: 'u2' });
    expect(dev.el.querySelector('[data-testid="profile-more"]')).toBeNull();
  });
});
