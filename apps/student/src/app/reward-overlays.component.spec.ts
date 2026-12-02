import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { GamificationClient, LeaguesClient } from '@codify/api-client';
import {
  MotionAndSoundService,
  OverlayHostService,
  RewardOrchestrator,
} from '@codify/gamification-engine';
import { provideI18n } from '@codify/i18n';
import { AuthService } from '@codify/auth';
import { NetworkStatusService } from './offline/network-status.service';
import { TelemetryService } from './telemetry/telemetry.service';
import { RewardOverlays } from './reward-overlays.component';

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

  it('shows "Boost active" with no mm:ss and never changes over time', async () => {
    const f = await setup();
    boost.set({ value: 2, endsAt: '2026-12-02T10:15:00Z' });
    f.detectChanges();
    const before = chip(f)?.textContent ?? '';
    expect(before).toContain('2x XP');
    expect(before).toContain('Boost active');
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
