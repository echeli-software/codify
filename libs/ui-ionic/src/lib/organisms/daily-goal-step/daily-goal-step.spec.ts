import { GOAL_TIERS } from './daily-goal-step.js';

describe('GOAL_TIERS', () => {
  it('translates each XP tier to lesson + time effort (verbatim copy)', () => {
    expect(GOAL_TIERS).toEqual([
      { xp: 10, label: 'Casual', effort: '≈ 1 lesson · ~5 min a day' },
      { xp: 20, label: 'Regular', effort: '≈ 2 lessons · ~10 min a day' },
      { xp: 30, label: 'Serious', effort: '≈ 3 lessons · ~15 min a day' },
      { xp: 50, label: 'Intense', effort: '≈ 5 lessons · ~25 min a day' },
    ]);
  });
});
