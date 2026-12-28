import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { GamificationClient, LeaguesClient } from '@codify/api-client';
import {
  MotionAndSoundService,
  OverlayHostService,
  RewardOrchestrator,
  type RewardToastEvent,
} from '@codify/gamification-engine';
import { provideI18n } from '@codify/i18n';
import { AuthService } from '@codify/auth';
import { NetworkStatusService } from './offline/network-status.service';
import { TelemetryService } from './telemetry/telemetry.service';
import {
  RewardAnchorService,
  type RewardSlot,
} from './components/reward-anchor.service';
import { REWARD_TOAST_MS, RewardOverlays } from './reward-overlays.component';

describe('RewardOverlays surprise boost chip', () => {
  const boost = signal<{ value: number; endsAt: string } | null>(null);
  const setSurpriseBoost = jest.fn((b: unknown) => boost.set(b as never));

  async function setup() {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-02T10:00:00Z'));
    boost.set(null);
    setSurpriseBoost.mockClear();
    await TestBed.configureTestingModule({
      imports: [RewardOverlays],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        provideI18n(),
        {
          provide: RewardOrchestrator,
          useValue: {
            toast: signal(null),
            banner: signal(null),
            surpriseBoost: boost.asReadonly(),
            setSurpriseBoost,
          },
        },
        { provide: OverlayHostService, useValue: { current: signal(null) } },
        {
          provide: MotionAndSoundService,
          useValue: { reducedMotion: signal(false), play: jest.fn() },
        },
        { provide: TelemetryService, useValue: { track: jest.fn() } },
        { provide: AuthService, useValue: { user: signal(null) } },
        { provide: NetworkStatusService, useValue: { online: signal(false) } },
        { provide: GamificationClient, useValue: {} },
        { provide: LeaguesClient, useValue: {} },
      ],
    }).compileComponents();
    const f = TestBed.createComponent(RewardOverlays);
    f.detectChanges();
    return f;
  }

  afterEach(() => {
    jest.useRealTimers();
    TestBed.resetTestingModule();
  });

  const chip = (f: { nativeElement: HTMLElement }) =>
    f.nativeElement.querySelector('[data-testid="surprise-boost"]');

  it('says the boost is active, with no mm:ss, and never changes over time', async () => {
    const f = await setup();
    boost.set({ value: 2, endsAt: '2026-12-02T10:15:00Z' });
    f.detectChanges();
    const before = chip(f)?.textContent ?? '';
    expect(before).toContain('2x XP');
    expect(before).toContain('active');
    expect(before).not.toMatch(/\d+:\d{2}/);
    await jest.advanceTimersByTimeAsync(61_000);
    f.detectChanges();
    expect(chip(f)?.textContent).toBe(before);
  });

  it('hides once endsAt passes, with one timeout and no interval', async () => {
    const f = await setup();
    const spy = jest.spyOn(globalThis, 'setInterval');
    boost.set({ value: 2, endsAt: '2026-12-02T10:00:30Z' });
    f.detectChanges();
    expect(chip(f)).not.toBeNull();
    await jest.advanceTimersByTimeAsync(29_000);
    expect(setSurpriseBoost).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(2_000);
    f.detectChanges();
    expect(setSurpriseBoost).toHaveBeenCalledWith(null);
    expect(chip(f)).toBeNull();
    expect(spy).not.toHaveBeenCalled();
  });
});

describe('RewardOverlays boost timers', () => {
  const boost = signal<{ value: number; endsAt: string } | null>(null);
  const setSurpriseBoost = jest.fn((b: unknown) => boost.set(b as never));

  async function mount() {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-02T10:00:00Z'));
    boost.set(null);
    setSurpriseBoost.mockClear();
    await TestBed.configureTestingModule({
      imports: [RewardOverlays],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        provideI18n(),
        {
          provide: RewardOrchestrator,
          useValue: {
            toast: signal(null),
            banner: signal(null),
            surpriseBoost: boost.asReadonly(),
            setSurpriseBoost,
          },
        },
        { provide: OverlayHostService, useValue: { current: signal(null) } },
        {
          provide: MotionAndSoundService,
          useValue: { reducedMotion: signal(false), play: jest.fn() },
        },
        { provide: TelemetryService, useValue: { track: jest.fn() } },
        { provide: AuthService, useValue: { user: signal(null) } },
        { provide: NetworkStatusService, useValue: { online: signal(false) } },
        { provide: GamificationClient, useValue: {} },
        { provide: LeaguesClient, useValue: {} },
      ],
    }).compileComponents();
    const f = TestBed.createComponent(RewardOverlays);
    f.detectChanges();
    return f;
  }

  afterEach(() => {
    jest.useRealTimers();
    TestBed.resetTestingModule();
  });

  it("replacing boost A with B: A's timer never clears B", async () => {
    const f = await mount();
    boost.set({ value: 2, endsAt: '2026-12-02T10:00:10Z' });
    f.detectChanges();
    boost.set({ value: 3, endsAt: '2026-12-02T10:01:00Z' });
    f.detectChanges();
    await jest.advanceTimersByTimeAsync(15_000);
    expect(setSurpriseBoost).not.toHaveBeenCalled();
    expect(boost()?.value).toBe(3);
    await jest.advanceTimersByTimeAsync(46_000);
    expect(setSurpriseBoost).toHaveBeenCalledWith(null);
  });

  it('destroy leaves no pending timers (the boost one is cleared)', async () => {
    const f = await mount();
    boost.set({ value: 2, endsAt: '2026-12-02T10:15:00Z' });
    f.detectChanges();
    const armed = jest.getTimerCount();
    f.destroy();
    // One timer fewer; any remainder is framework change-detection
    // scheduling, which must not touch the boost once destroyed.
    expect(jest.getTimerCount()).toBeLessThan(armed);
    await jest.advanceTimersByTimeAsync(20 * 60_000);
    expect(setSurpriseBoost).not.toHaveBeenCalled();
    expect(jest.getTimerCount()).toBe(0);
  });
});

describe('RewardOverlays: toast or completion card', () => {
  const toast = signal<RewardToastEvent | null>(null);
  const event = (id: number, kind = 'lessonComplete') =>
    ({
      id,
      kinds: [kind],
      xp: 20,
      coins: 5,
      multiplier: 1,
      parts: [],
      xpParts: [],
      coinParts: [],
      bonuses: [],
      coinsPooled: 0,
      petGrants: null,
      levelUp: { newLevel: 4 },
      badges: [{ id: 'b', name: 'First steps', icon: 'star' }],
      streakMilestone: null,
      quests: [{ id: 'q', title: 'Finish a lesson', xp: 0, coins: 5 }],
      leaguePromotion: null,
      streakChange: null,
      microCelebration: null,
      surpriseBoost: null,
      replacesOverlays: true,
    }) as unknown as RewardToastEvent;

  async function mount() {
    jest.useFakeTimers();
    toast.set(null);
    await TestBed.configureTestingModule({
      imports: [RewardOverlays],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        provideI18n(),
        {
          provide: RewardOrchestrator,
          useValue: {
            toast,
            banner: signal(null),
            surpriseBoost: signal(null),
            setSurpriseBoost: jest.fn(),
          },
        },
        { provide: OverlayHostService, useValue: { current: signal(null) } },
        {
          provide: MotionAndSoundService,
          useValue: { reducedMotion: signal(true), play: jest.fn() },
        },
        { provide: TelemetryService, useValue: { track: jest.fn() } },
        { provide: AuthService, useValue: { user: signal(null) } },
        { provide: NetworkStatusService, useValue: { online: signal(false) } },
        { provide: GamificationClient, useValue: {} },
        { provide: LeaguesClient, useValue: {} },
      ],
    }).compileComponents();
    const f = TestBed.createComponent(RewardOverlays);
    f.detectChanges();
    const slot: RewardSlot = signal(null);
    const find = (id: string) =>
      (f.nativeElement as HTMLElement).querySelector(`[data-testid="${id}"]`);
    return { f, slot, find, anchor: TestBed.inject(RewardAnchorService) };
  }

  afterEach(() => {
    jest.useRealTimers();
    TestBed.resetTestingModule();
  });

  it('no card: the toast shows the reward, with the reduced-motion lines', async () => {
    const { f, find } = await mount();
    toast.set(event(1));
    f.detectChanges();
    expect(find('reward-toast')?.textContent).toContain('Finish a lesson');
    expect(find('reward-level-up')).not.toBeNull();
    expect(find('reward-badge')).not.toBeNull();
    await jest.advanceTimersByTimeAsync(REWARD_TOAST_MS + 10);
    f.detectChanges();
    expect(find('reward-toast')).toBeNull();
  });

  it('with a card: it gets the reward, the toast is only read out', async () => {
    const { f, slot, find, anchor } = await mount();
    anchor.claim(slot);
    toast.set(event(1));
    f.detectChanges();
    expect(slot()?.id).toBe(1);
    expect(find('reward-toast')).toBeNull();
    const spoken = find('reward-spoken');
    expect(spoken?.textContent).toContain('Finish a lesson');
    expect(spoken?.closest('[aria-live="polite"]')).not.toBeNull();
    expect(spoken?.querySelector('button')).toBeNull();
    expect(find('reward-gains-spoken')?.textContent).toMatch(
      /^\+\d+ XP(, \+\d+ coins?)?$/,
    );
  });

  it('leaving at once brings the toast to the next page; later it does not', async () => {
    const { f, slot, find, anchor } = await mount();
    anchor.claim(slot);
    toast.set(event(1));
    f.detectChanges();
    await jest.advanceTimersByTimeAsync(400);
    anchor.release(slot);
    f.detectChanges();
    expect(find('reward-toast')).not.toBeNull();

    anchor.claim(slot);
    toast.set(event(2));
    f.detectChanges();
    await jest.advanceTimersByTimeAsync(2000);
    anchor.release(slot);
    f.detectChanges();
    expect(find('reward-toast')).toBeNull();
  });

  it('a reward that is not a lesson still uses the toast', async () => {
    const { f, slot, find, anchor } = await mount();
    anchor.claim(slot);
    toast.set(event(1, 'promoCode'));
    f.detectChanges();
    expect(slot()).toBeNull();
    expect(find('reward-toast')).not.toBeNull();
  });
});
