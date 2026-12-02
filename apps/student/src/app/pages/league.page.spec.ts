import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { LeaguesClient } from '@codify/api-client';
import { provideI18n } from '@codify/i18n';
import { TelemetryService } from '../telemetry/telemetry.service';
import { OfflineGate } from '../platform/offline-gate.component';
import { LeaguePage } from './league.page';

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
const DAY = /New week starts (Sunday|Monday|Tuesday)$/;

describe('LeaguePage reset line', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('shows the plain weekday and never changes over time', async () => {
    const interval = jest.spyOn(globalThis, 'setInterval');
    await TestBed.configureTestingModule({
      imports: [LeaguePage],
      providers: [
        provideRouter([]),
        provideIonicAngular(),
        provideI18n(),
        {
          provide: LeaguesClient,
          useValue: {
            currentLeague: jest.fn(async () => LEAGUE),
            lastWeek: jest.fn().mockRejectedValue(new Error('none')),
            history: jest.fn(async () => []),
          },
        },
        { provide: TelemetryService, useValue: { track: jest.fn() } },
      ],
    })
      // The offline gate drags in the whole sync stack; the card is what's tested.
      .overrideComponent(LeaguePage, {
        remove: { imports: [OfflineGate] },
        add: { schemas: [CUSTOM_ELEMENTS_SCHEMA] },
      })
      .compileComponents();
    const f = TestBed.createComponent(LeaguePage);
    f.detectChanges();
    await jest.advanceTimersByTimeAsync(0);
    f.detectChanges();
    const el = () =>
      f.nativeElement.querySelector('[data-testid="league-reset"]');
    const before = el()?.textContent?.trim() ?? '';
    expect(before).toMatch(DAY);
    expect(before).not.toMatch(/\d+:\d{2}/);
    await jest.advanceTimersByTimeAsync(61_000);
    f.detectChanges();
    expect(el()?.textContent?.trim()).toBe(before);
    expect(interval).not.toHaveBeenCalled();
  });
});
