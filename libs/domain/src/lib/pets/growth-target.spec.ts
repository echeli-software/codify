import { pickGrowthTarget, type GrowthPet } from './growth-target.js';

const ADULT = 2000;
const pet = (id: string, xp: number, day = 1): GrowthPet => ({
  id,
  xp,
  adoptedAt: new Date(Date.UTC(2026, 10, day)),
});

describe('pickGrowthTarget', () => {
  it('active below adult gets the share', () => {
    const a = pet('a', 100);
    expect(
      pickGrowthTarget({
        active: a,
        owned: [a, pet('b', 50)],
        mentoredId: 'b',
        adultXp: ADULT,
      }),
    ).toEqual({ targetId: 'a', clearMentored: false });
  });

  it('active adult, no choice → the non-adult pet with most XP, ties by adoptedAt', () => {
    const a = pet('a', ADULT);
    const owned = [a, pet('b', 300, 5), pet('c', 300, 2), pet('d', 100, 1)];
    expect(
      pickGrowthTarget({ active: a, owned, mentoredId: null, adultXp: ADULT }),
    ).toEqual({ targetId: 'c', clearMentored: false });
  });

  it('active adult with a chosen pet → the chosen pet', () => {
    const a = pet('a', ADULT);
    const owned = [a, pet('b', 900), pet('c', 10)];
    expect(
      pickGrowthTarget({ active: a, owned, mentoredId: 'c', adultXp: ADULT }),
    ).toEqual({ targetId: 'c', clearMentored: false });
  });

  it('a chosen pet that is adult or not owned is cleared, automatic pick', () => {
    const a = pet('a', ADULT);
    const owned = [a, pet('b', ADULT), pet('c', 10)];
    expect(
      pickGrowthTarget({ active: a, owned, mentoredId: 'b', adultXp: ADULT }),
    ).toEqual({ targetId: 'c', clearMentored: true });
    expect(
      pickGrowthTarget({
        active: a,
        owned,
        mentoredId: 'gone',
        adultXp: ADULT,
      }),
    ).toEqual({ targetId: 'c', clearMentored: true });
  });

  it('all adult → nobody', () => {
    const a = pet('a', ADULT);
    expect(
      pickGrowthTarget({
        active: a,
        owned: [a, pet('b', ADULT + 5)],
        mentoredId: null,
        adultXp: ADULT,
      }),
    ).toEqual({ targetId: null, clearMentored: false });
  });

  it('no active pet → nobody', () => {
    expect(
      pickGrowthTarget({
        active: null,
        owned: [pet('b', 1)],
        mentoredId: null,
        adultXp: ADULT,
      }),
    ).toEqual({ targetId: null, clearMentored: false });
  });
});
