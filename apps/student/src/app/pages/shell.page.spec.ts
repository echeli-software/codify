import { CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, RouterLink } from '@angular/router';
import { AuthService } from '@codify/auth';
import { petEntry } from '@codify/domain';
import { LocalePipe, provideI18n, TranslatePipe } from '@codify/i18n';
import { PetPortrait } from '@codify/ui-ionic';
import {
  CoinService,
  StreakService,
  XpService,
} from '@codify/gamification-engine';
import { LocaleSync } from '../components/locale-sync';
import { TimeZoneSync } from '../components/time-zone';
import { DownloadService } from '../offline/download.service';
import { IdentityCacheService } from '../offline/identity-cache.service';
import { OfflineSyncService } from '../offline/offline-sync.service';
import { AppSessionService } from '../platform/app-session.service';
import { FeatureFlagsService } from '../platform/feature-flags.service';
import { TelemetryService } from '../telemetry/telemetry.service';
import { ShellPage } from './shell.page';

const capi = petEntry('capivara.base');
if (!capi) throw new Error('catalog');
const PET = {
  art: capi.art,
  stage: 'teen',
  nickname: 'Bolota',
  names: capi.names,
};

async function mount(bundle: Record<string, unknown> | null) {
  await TestBed.configureTestingModule({
    imports: [ShellPage],
    providers: [
      provideRouter([]),
      provideI18n(),
      {
        provide: AuthService,
        useValue: {
          mode: 'dev',
          user: signal({ id: 'u1', displayName: 'Ada Lovelace' }),
        },
      },
      { provide: IdentityCacheService, useValue: { identity: signal(bundle) } },
      { provide: AppSessionService, useValue: { requestSignOut: jest.fn() } },
      { provide: TelemetryService, useValue: { track: jest.fn() } },
      {
        provide: XpService,
        useValue: { level: signal(3), displayed: signal(10) },
      },
      { provide: CoinService, useValue: { displayed: signal(5) } },
      { provide: StreakService, useValue: { currentDays: signal(1) } },
      { provide: FeatureFlagsService, useValue: { isOn: () => true } },
      {
        provide: OfflineSyncService,
        useValue: {
          pendingEstimate: signal({
            xp: 0,
            coins: 0,
            lessons: 0,
            lessonIds: [],
          }),
        },
      },
      { provide: DownloadService, useValue: { hydrate: jest.fn() } },
      { provide: TimeZoneSync, useValue: { check: jest.fn() } },
      { provide: LocaleSync, useValue: { check: jest.fn() } },
    ],
  })
    // Only the header under test: the rest of the shell is stubbed out.
    .overrideComponent(ShellPage, {
      set: {
        imports: [PetPortrait, RouterLink, TranslatePipe, LocalePipe],
        schemas: [CUSTOM_ELEMENTS_SCHEMA],
      },
    })
    .compileComponents();
  const fixture = TestBed.createComponent(ShellPage);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('ShellPage header', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('the header counts are named, not bare numbers', async () => {
    const el = await mount(null);
    const label = (c: string) =>
      el.querySelector(`.stat--${c}[role="img"]`)?.getAttribute('aria-label');
    expect(label('level')).toBe('Level 3');
    expect(label('streak')).toBe('1 day streak');
    expect(label('coins')).toBe('5 coins');
    expect(label('xp')).toBe('10 XP');
  });

  it('header is a badge portrait; initials offline with no cached pet', async () => {
    let el = await mount({
      userId: 'u1',
      serverUserId: 's1',
      displayName: 'Ada Lovelace',
      activePet: PET,
      look: { equipped: {}, color: 'c03' },
      fetchedAt: 0,
    });
    let portrait = el.querySelector(
      '[data-testid="shell-user"] cdf-pet-portrait',
    );
    expect(portrait?.getAttribute('data-variant')).toBe('badge');
    // The pet's head crop, not initials.
    expect(
      portrait?.querySelector('.cdf-pet-portrait__pet svg'),
    ).not.toBeNull();
    expect(portrait?.querySelector('.cdf-pet-portrait__initials')).toBeNull();
    expect(
      el.querySelector('[data-testid="shell-user"] cdf-app-avatar'),
    ).toBeNull();
    expect(el.querySelector('[data-testid="shell-user"] img')).toBeNull();
    TestBed.resetTestingModule();

    // Offline with a bundle that has no pet: initials on the identity colour.
    el = await mount({
      userId: 'u1',
      displayName: 'Ada Lovelace',
      activePet: null,
      look: null,
      fetchedAt: 0,
    });
    portrait = el.querySelector('[data-testid="shell-user"] cdf-pet-portrait');
    expect(portrait?.getAttribute('data-variant')).toBe('badge');
    expect(
      portrait
        ?.querySelector('.cdf-pet-portrait__initials')
        ?.textContent?.trim(),
    ).toBe('AL');
  });

  it('before the first prime the header still shows initials from the auth user', async () => {
    const el = await mount(null);
    const portrait = el.querySelector(
      '[data-testid="shell-user"] cdf-pet-portrait',
    );
    expect(
      portrait
        ?.querySelector('.cdf-pet-portrait__initials')
        ?.textContent?.trim(),
    ).toBe('AL');
  });

  it('there is no dressing-room nav entry or /avatar route', async () => {
    const el = await mount(null);
    expect(el.innerHTML).not.toContain('nav.avatar');
    const { appRoutes } = await import('../app.routes');
    const paths = appRoutes.flatMap((r) => [
      r.path,
      ...(r.children ?? []).map((c) => c.path),
    ]);
    expect(paths).not.toContain('avatar');
    // `/avatar` falls to the catch-all, which redirects home (Today).
    expect(appRoutes.at(-1)).toMatchObject({ path: '**', redirectTo: '' });
  });
});
