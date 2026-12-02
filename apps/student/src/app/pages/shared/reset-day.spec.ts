import { resetWeekday } from './reset-day';

describe('resetWeekday', () => {
  const at = '2026-12-07T00:00:00Z'; // Monday 00:00 UTC

  it('names the weekday in the given zone (hard-coded expectations)', () => {
    expect(resetWeekday(at, 'en-US', 'UTC')).toBe('Monday');
    expect(resetWeekday(at, 'en-US', 'America/Sao_Paulo')).toBe('Sunday');
    expect(resetWeekday(at, 'en-US', 'Pacific/Auckland')).toBe('Monday');
  });

  it('localizes the name and has no digits', () => {
    expect(resetWeekday(at, 'pt-BR', 'UTC')).toBe('segunda-feira');
    expect(resetWeekday(at, 'pt-BR', 'America/Sao_Paulo')).toBe('domingo');
    expect(resetWeekday(at, 'en-US', 'UTC')).not.toMatch(/\d/);
  });

  it('is empty for an invalid instant', () => {
    expect(resetWeekday('nope', 'en-US', 'UTC')).toBe('');
  });
});
