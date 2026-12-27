import { recapSeen, saveRecapSeen, showRecapCard } from './recap-seen';

const MONDAY = '2026-12-28';

describe('the Monday recap card', () => {
  beforeEach(() => localStorage.clear());

  it('shows on Mondays to someone who studied last week', () => {
    expect(showRecapCard(MONDAY, true, null)).toBe(true);
    expect(showRecapCard('2026-12-29', true, null)).toBe(false);
    expect(showRecapCard(MONDAY, false, null)).toBe(false);
    expect(showRecapCard(undefined, true, null)).toBe(false);
  });

  it('stays away once opened or closed, until the next Monday', () => {
    saveRecapSeen('u1', MONDAY);
    expect(showRecapCard(MONDAY, true, recapSeen('u1'))).toBe(false);
    expect(showRecapCard(MONDAY, true, recapSeen('u2'))).toBe(true);
    expect(showRecapCard('2027-01-04', true, recapSeen('u1'))).toBe(true);
  });
});
