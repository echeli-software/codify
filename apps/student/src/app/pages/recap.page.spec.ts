import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import {
  CoursesClient,
  EnrollmentsClient,
  GamificationClient,
  ProgressClient,
  type WeeklyRecap,
} from '@codify/api-client';
import { AuthService } from '@codify/auth';
import { provideI18n } from '@codify/i18n';
import { IdentityCacheService } from '../offline/identity-cache.service';
import { NetworkStatusService } from '../offline/network-status.service';
import { OfflineSyncService } from '../offline/offline-sync.service';
import { ActivePetService } from '../pets/active-pet.service';
import { MutationTracker } from '../platform/mutation-tracker';
import { RecapPage } from './recap.page';
import { recapSeen } from './today/recap-seen';

const RECAP: WeeklyRecap = {
  start: '2026-12-21',
  end: '2026-12-27',
  xp: 1240,
  lessons: 1,
  daysStudied: 3,
  bestDay: { date: '2026-12-24', xp: 90 },
  petXp: 600,
};

describe('RecapPage', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => TestBed.resetTestingModule());

  async function mount(
    opts: { recap?: WeeklyRecap | null; online?: boolean } = {},
  ) {
    const weeklyRecap = jest.fn(async () => opts.recap ?? null);
    const user = signal({ id: 'u1' });
    const mutations = { count: 0 };
    const online = signal(opts.online ?? true);
    TestBed.configureTestingModule({
      imports: [RecapPage],
      providers: [
        provideRouter([]),
        provideIonicAngular(),
        provideI18n(),
        { provide: AuthService, useValue: { user } },
        { provide: GamificationClient, useValue: { weeklyRecap } },
        { provide: EnrollmentsClient, useValue: { mine: async () => [] } },
        { provide: CoursesClient, useValue: {} },
        { provide: ProgressClient, useValue: {} },
        { provide: MutationTracker, useValue: mutations },
        { provide: OfflineSyncService, useValue: {} },
        { provide: ActivePetService, useValue: { pet: signal(null) } },
        { provide: IdentityCacheService, useValue: { identity: signal(null) } },
        {
          provide: NetworkStatusService,
          useValue: { online },
        },
      ],
    });
    const f = TestBed.createComponent(RecapPage);
    f.detectChanges();
    await new Promise((r) => setTimeout(r));
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const enter = async () => {
      f.componentInstance.ionViewWillEnter();
      f.detectChanges();
      await new Promise((r) => setTimeout(r));
      f.detectChanges();
    };
    await enter(); // Ionic's first entry, right after the constructor.
    return {
      weeklyRecap,
      user,
      mutations,
      online,
      enter,
      text: (id: string) =>
        el
          .querySelector(`[data-testid=${id}]`)
          ?.textContent?.replace(/\s+/g, ' ')
          .trim() ?? null,
    };
  }

  it('shows the week, with its own local days, and one way to go on', async () => {
    const p = await mount({ recap: RECAP });
    expect(p.text('recap-lessons')).toMatch(/^lesson finished ?1$/);
    expect(p.text('recap-xp')).toMatch(/^XP earned ?1,240$/);
    expect(p.text('recap-days')).toMatch(/^days of study ?3$/);
    expect(p.text('recap-best')).toMatch(/^Your best day, 90 XP ?Thursday$/);
    expect(p.text('recap-pets')).toContain('600 XP');
    expect(p.text('recap')).toMatch(/December 21.*27/);
    expect(p.text('recap-next')).toContain('Pick a course');
    // Opened from the inbox or the email: the Monday card is done too.
    expect(recapSeen('u1')).toBe('2026-12-28');
  });

  it('nothing studied: a calm empty state that still offers a start', async () => {
    const p = await mount({ recap: null });
    expect(p.text('recap-empty')).toContain('A fresh week');
    expect(p.text('recap-next')).toContain('Pick a course');
    expect(p.text('recap-xp')).toBeNull();
  });

  it('offline: the last answer, or the error state without one', async () => {
    const none = await mount({ online: false });
    expect(none.text('recap-next')).toBeNull();
    TestBed.resetTestingModule();
    await mount({ recap: RECAP });
    TestBed.resetTestingModule();
    const p = await mount({ online: false });
    expect(p.weeklyRecap).not.toHaveBeenCalled();
    expect(p.text('recap-xp')).toContain('1,240');
  });

  it('asks again only when something changed', async () => {
    const p = await mount({ recap: RECAP });
    await p.enter();
    expect(p.weeklyRecap).toHaveBeenCalledTimes(1);
    p.mutations.count += 1; // a lesson done since
    await p.enter();
    expect(p.weeklyRecap).toHaveBeenCalledTimes(2);
    jest.useFakeTimers({
      now: Date.now() + 7 * 86_400_000,
      doNotFake: ['setTimeout', 'queueMicrotask', 'nextTick'],
    });
    await p.enter(); // next Monday, app never closed
    jest.useRealTimers();
    expect(p.weeklyRecap).toHaveBeenCalledTimes(3);
  });

  it('recovers after a failed or offline load', async () => {
    const p = await mount({ recap: RECAP, online: false });
    expect(p.text('recap-xp')).toBeNull();
    p.online.set(true);
    await p.enter();
    expect(p.text('recap-xp')).toContain('1,240');
  });

  it("never shows one learner's week to the next on the device", async () => {
    const p = await mount({ recap: RECAP });
    p.weeklyRecap.mockResolvedValue(null);
    p.user.set({ id: 'u2' });
    await p.enter();
    expect(p.text('recap-xp')).toBeNull();
    expect(p.text('recap-empty')).toContain('A fresh week');
  });
});
