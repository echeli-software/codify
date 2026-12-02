import { InjectionToken } from '@angular/core';

/** Something that makes the on-screen pet portraits react. */
export interface PetReactions {
  /** `lesson` hops; `levelUp` plays the trick. */
  cheer(kind?: 'lesson' | 'levelUp'): void;
}

/**
 * Optional: the app provides its pet reaction service here (the student app
 * binds ui-ionic's `PetReactionService`), so `RewardOrchestrator` can cheer
 * the pet without gamification-engine depending on ui-ionic.
 */
export const PET_REACTIONS = new InjectionToken<PetReactions>('PET_REACTIONS');
