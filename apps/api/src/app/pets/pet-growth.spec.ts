import { PET_CATALOG } from '@codify/domain';
import { petGrowth } from './pet-growth.js';
import type { PetInstanceRow } from './pet-views.js';

const stageXp = { teen: 500, adult: 2000 };
const pet = (id: string, xp: number, n = 0): PetInstanceRow => ({
  id,
  entryKey: PET_CATALOG[n]!.key,
  nickname: null,
  adoptedAt: new Date('2026-12-01'),
  source: 'STARTER',
  xp,
  accessoryItemId: null,
});

describe('petGrowth', () => {
  it('reports the gain and the way to the next stage', () => {
    expect(petGrowth([pet('a', 100)], [pet('a', 115)], stageXp)).toMatchObject({
      gained: 15,
      xp: 115,
      stage: 'baby',
      stageStartXp: 0,
      nextStageXp: 500,
      grewFrom: null,
    });
  });

  it('says which stage it grew from', () => {
    expect(petGrowth([pet('a', 495)], [pet('a', 505)], stageXp)).toMatchObject({
      stage: 'teen',
      stageStartXp: 500,
      nextStageXp: 2000,
      grewFrom: 'baby',
    });
  });

  it('an adult has no next stage', () => {
    expect(
      petGrowth([pet('a', 1990)], [pet('a', 2010)], stageXp),
    ).toMatchObject({ stage: 'adult', nextStageXp: null, grewFrom: 'teen' });
  });

  it('prefers the pet that changed stage when a reward fed two', () => {
    const g = petGrowth(
      [pet('a', 1995), pet('b', 0, 1)],
      [pet('a', 2005), pet('b', 40, 1)],
      stageXp,
    );
    expect(g?.key).toBe(PET_CATALOG[0]!.key);
  });

  it('is null when no pet gained XP', () => {
    expect(petGrowth([pet('a', 10)], [pet('a', 10)], stageXp)).toBeNull();
    expect(petGrowth([], [], stageXp)).toBeNull();
  });
});
