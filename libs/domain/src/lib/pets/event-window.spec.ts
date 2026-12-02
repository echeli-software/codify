import { eventWindowAt, nextEventWindow } from './event-window.js';

describe('eventWindowAt', () => {
  const ev = {
    startsAt: new Date('2026-12-30T00:00:00Z'),
    endsAt: new Date('2027-01-07T00:00:00Z'),
  };
  it('is half-open and recurs yearly from the seeded window (never before it)', () => {
    expect(eventWindowAt(ev, new Date('2026-12-30T00:00:00Z'))).toEqual({
      startsAt: new Date('2026-12-30T00:00:00Z'),
      endsAt: new Date('2027-01-07T00:00:00Z'),
      year: 2026,
    });
    expect(eventWindowAt(ev, new Date('2027-01-06T23:59:59Z'))?.year).toBe(
      2026,
    );
    expect(eventWindowAt(ev, new Date('2027-01-07T00:00:00Z'))).toBeNull();
    // Next year's occurrence, across the new year: still keyed by its start.
    expect(eventWindowAt(ev, new Date('2028-01-03T00:00:00Z'))).toEqual({
      startsAt: new Date('2027-12-30T00:00:00Z'),
      endsAt: new Date('2028-01-07T00:00:00Z'),
      year: 2027,
    });
    expect(eventWindowAt(ev, new Date('2025-12-31T00:00:00Z'))).toBeNull();
  });

  it('cartola window contains Jan 3 of the following year', () => {
    expect(eventWindowAt(ev, new Date('2027-01-03T12:00:00Z'))?.year).toBe(
      2026,
    );
    expect(eventWindowAt(ev, new Date('2029-01-03T12:00:00Z'))?.year).toBe(
      2028,
    );
  });
});

describe('nextEventWindow', () => {
  const ev = {
    startsAt: new Date('2026-10-25T00:00:00Z'),
    endsAt: new Date('2026-11-02T00:00:00Z'),
  };
  it('is the current occurrence while open, else the next', () => {
    expect(nextEventWindow(ev, new Date('2026-10-30T00:00:00Z')).year).toBe(
      2026,
    );
    expect(nextEventWindow(ev, new Date('2026-11-02T00:00:00Z')).year).toBe(
      2027,
    );
    expect(nextEventWindow(ev, new Date('2020-01-01T00:00:00Z')).year).toBe(
      2026,
    );
  });
});
