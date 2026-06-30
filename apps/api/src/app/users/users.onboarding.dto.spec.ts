import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { CompleteOnboardingDto } from './users.dto.js';

async function errorsFor(obj: unknown) {
  return validate(plainToInstance(CompleteOnboardingDto, obj));
}

describe('CompleteOnboardingDto', () => {
  it('accepts a valid payload', async () => {
    expect(await errorsFor({ dailyXpGoal: 20, startingLevel: 'SOME', interests: ['frontend'] })).toHaveLength(0);
  });
  it('rejects a non-tier goal', async () => {
    expect((await errorsFor({ dailyXpGoal: 17, startingLevel: 'NEW', interests: [] })).length).toBeGreaterThan(0);
  });
  it('rejects an unknown level', async () => {
    expect((await errorsFor({ dailyXpGoal: 10, startingLevel: 'WIZARD', interests: [] })).length).toBeGreaterThan(0);
  });
  it('rejects more than 8 interests', async () => {
    const interests = Array.from({ length: 9 }, (_, i) => `c${i}`);
    expect((await errorsFor({ dailyXpGoal: 10, startingLevel: 'NEW', interests })).length).toBeGreaterThan(0);
  });
});
