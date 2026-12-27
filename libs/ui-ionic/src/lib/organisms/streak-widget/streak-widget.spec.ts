import { TestBed } from '@angular/core/testing';
import { provideI18n } from '@codify/i18n';
import { StreakWidget, type StreakDay } from './streak-widget.js';

// 2026-12-21 is a Monday.
const WEEK: StreakDay[] = [
  { date: '2026-12-21', completed: true },
  { date: '2026-12-22', completed: false, frozen: true },
  { date: '2026-12-23', completed: false },
  { date: '2026-12-24', completed: false },
];

describe('StreakWidget', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [StreakWidget],
      providers: [provideI18n()],
    }).compileComponents(),
  );

  function render(inputs: Record<string, unknown>): HTMLElement {
    const f = TestBed.createComponent(StreakWidget);
    for (const [k, v] of Object.entries({ week: WEEK, ...inputs }))
      f.componentRef.setInput(k, v);
    f.detectChanges();
    return f.nativeElement;
  }
  const message = (el: HTMLElement) =>
    el.querySelector('.cdf-streak-widget__msg')?.textContent?.trim();

  it('labels each day with its weekday and state; today is open, not missed', () => {
    const el = render({ currentDays: 2 });
    const days = Array.from(el.querySelectorAll('.cdf-streak-widget__day'));
    expect(
      days.map((d) =>
        d.querySelector('.cdf-streak-widget__day-label')?.textContent?.trim(),
      ),
    ).toEqual(['Mon', 'Tue', 'Wed', 'Thu']);
    expect(days.map((d) => d.getAttribute('aria-label'))).toEqual([
      'Monday: completed',
      'Tuesday: saved by a freeze',
      'Wednesday: no lesson',
      'Thursday, today: no lesson yet',
    ]);
  });

  it('names the next invite, and offers no freeze button', () => {
    const el = render({ currentDays: 5, freezes: 2, nextInviteAt: 7 });
    expect(message(el)).toBe('2 more days to an adoption invite.');
    expect(el.querySelector('cdf-app-button')).toBeNull();
  });

  it('without the count it still shows the freezes, to screen readers too', () => {
    const chip = (freezes: number) =>
      render({ currentDays: 5, freezes, showCount: false }).querySelector(
        '.cdf-streak-widget__freezes',
      );
    expect(chip(2)?.textContent?.trim()).toBe('❄ 2');
    expect(chip(2)?.getAttribute('aria-label')).toBe('2 freezes available');
    expect(chip(0)).toBeNull();
  });

  it('without a streak it says how to start one', () => {
    expect(message(render({ currentDays: 0, nextInviteAt: 7 }))).toBe(
      'Start a streak today — finish one lesson.',
    );
  });
});
