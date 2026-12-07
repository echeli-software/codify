import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { LeaguesClient } from '@codify/api-client';
import { petEntry } from '@codify/domain';
import { provideI18n } from '@codify/i18n';
import { TelemetryService } from '../telemetry/telemetry.service';
import { OfflineGate } from '../platform/offline-gate.component';
import { ReportSheet } from '../components/report-sheet';
import { LeaguePage, lastWeekSeen, lastWeekSeenKey } from './league.page';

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
        {
          provide: ReportSheet,
          useValue: { enabled: () => true, openReportSheet: jest.fn() },
        },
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

const capi = petEntry('capivara.base');
if (!capi) throw new Error('catalog');

const member = (i: number, over: Record<string, unknown> = {}) => ({
  userId: `u${i}`,
  displayName: `User ${i}`,
  weeklyXp: 100 - i,
  level: 2,
  rank: i,
  isMe: false,
  profileVisible: true,
  identity: {
    displayName: `User ${i}`,
    pet: { art: capi.art, stage: 'baby', names: capi.names },
    frame: null,
    background: null,
    color: 'c05',
  },
  ...over,
});

describe('LeaguePage rows', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  async function mount(members: unknown[], online = true) {
    const reportSheet = {
      enabled: () => online,
      openOverflow: jest.fn().mockResolvedValue(true),
    };
    await TestBed.configureTestingModule({
      imports: [LeaguePage],
      providers: [
        provideRouter([]),
        provideIonicAngular(),
        provideI18n(),
        {
          provide: LeaguesClient,
          useValue: {
            currentLeague: jest.fn(async () => ({ ...LEAGUE, members })),
            lastWeek: jest.fn().mockRejectedValue(new Error('none')),
            history: jest.fn(async () => []),
          },
        },
        { provide: TelemetryService, useValue: { track: jest.fn() } },
        { provide: ReportSheet, useValue: reportSheet },
      ],
    })
      .overrideComponent(LeaguePage, {
        remove: { imports: [OfflineGate] },
        add: { schemas: [CUSTOM_ELEMENTS_SCHEMA] },
      })
      .compileComponents();
    const f = TestBed.createComponent(LeaguePage);
    f.detectChanges();
    for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 0));
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return { el: f.nativeElement as HTMLElement, reportSheet };
  }

  it('league rows render badge portraits and never a nickname', async () => {
    // Me far down so my row is pinned; another member pinned-adjacent rows.
    const members = [
      member(1, {
        // A nickname must never reach a row, even if a payload carried one.
        identity: {
          ...member(1).identity,
          pet: { ...member(1).identity.pet, nickname: 'Bolota' },
        },
      }),
      ...Array.from({ length: 14 }, (_, i) => member(i + 2)),
      member(16, { isMe: true }),
    ];
    const { el } = await mount(members);
    const portraits = Array.from(
      el.querySelectorAll('.lg__portrait cdf-pet-portrait'),
    );
    expect(portraits.length).toBeGreaterThan(0);
    for (const p of portraits) {
      expect(p.getAttribute('data-variant')).toBe('badge');
      expect((p as HTMLElement).style.width).toBe('32px');
    }
    expect(el.querySelector('.lg__portrait')).not.toBeNull();
    expect(el.textContent).not.toContain('Bolota');
  });

  it('the row overflow menu (Report) is hidden on my own row', async () => {
    const members = [
      member(1),
      ...Array.from({ length: 14 }, (_, i) => member(i + 2)),
      member(16, { isMe: true }),
    ];
    const { el, reportSheet } = await mount(members);
    const pinned = el.querySelector('.cdf-board__pinned');
    expect(pinned).not.toBeNull();
    expect(pinned?.querySelector('[data-testid="member-more"]')).toBeNull();
    // No visible "Report" text link on any row: it lives in the menu.
    expect(el.querySelector('.cdf-board')?.textContent ?? '').not.toMatch(
      /\bReport\b/,
    );
    const others = Array.from(
      el.querySelectorAll<HTMLButtonElement>('[data-testid="member-more"]'),
    );
    expect(others.length).toBeGreaterThan(0);
    expect(others.every((b) => b.dataset['userId'] !== 'u16')).toBe(true);
    expect(others[0]?.getAttribute('aria-label')).toMatch(
      /^More options for User \d+$/,
    );
    expect(others[0]?.querySelector('cdf-icon')).not.toBeNull();
    others[0]?.click();
    expect(reportSheet.openOverflow).toHaveBeenCalledWith(
      others[0]?.dataset['userId'],
      expect.stringMatching(/^User \d+$/),
    );
  });

  it('the row overflow trigger is disabled offline', async () => {
    const members = [member(1), member(2), member(3, { isMe: true })];
    const { el } = await mount(members, false);
    const buttons = Array.from(
      el.querySelectorAll<HTMLButtonElement>('[data-testid="member-more"]'),
    );
    expect(buttons.length).toBeGreaterThan(0);
    expect(buttons.every((b) => b.disabled)).toBe(true);
  });
});

describe('lastWeekSeen', () => {
  const WEEK = '2026-11-30T00:00:00Z';
  const store = (data: Record<string, string>) => ({
    getItem: (k: string) => data[k] ?? null,
  });

  it('is tracked per account', () => {
    const s = store({ [lastWeekSeenKey('a')]: WEEK });
    expect(lastWeekSeen(WEEK, s, 'a')).toBe(true);
    expect(lastWeekSeen(WEEK, s, 'b')).toBe(false);
  });

  it('honours the old device-wide flag until the account has its own', () => {
    const legacy = { 'codify.league.lastWeekSeen': WEEK };
    expect(lastWeekSeen(WEEK, store(legacy), 'a')).toBe(true);
    expect(
      lastWeekSeen(
        WEEK,
        store({ ...legacy, [lastWeekSeenKey('a')]: 'old' }),
        'a',
      ),
    ).toBe(false);
  });

  it('is false when storage is unavailable', () => {
    expect(lastWeekSeen(WEEK, null, 'a')).toBe(false);
  });
});
