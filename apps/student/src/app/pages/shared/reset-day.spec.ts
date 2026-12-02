import { resetWeekday } from './reset-day';

describe('resetWeekday', () => {
  // Noon UTC avoids timezone day-rollover in any CI zone.
  const at = '2026-12-07T12:00:00Z'; // a Monday

  it('is a plain localized weekday name, no time units', () => {
    expect(resetWeekday(at, 'en-US')).toBe('Monday');
    expect(resetWeekday(at, 'pt-BR').toLowerCase()).toContain('segunda');
    expect(resetWeekday(at, 'en-US')).not.toMatch(/\d/);
  });

  it('is empty for an invalid instant', () => {
    expect(resetWeekday('nope', 'en-US')).toBe('');
  });
});
