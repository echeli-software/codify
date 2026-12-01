import { InjectionToken } from '@angular/core';

/** Something that makes the on-screen avatars react (spec §5.1). */
export interface AvatarReactions {
  cheer(): void;
}

/**
 * Optional: the app provides its avatar reaction service here (the student
 * app binds ui-ionic's `AvatarReactionService`), so `RewardOrchestrator`
 * can cheer the avatar without gamification-engine depending on ui-ionic.
 */
export const AVATAR_REACTIONS = new InjectionToken<AvatarReactions>(
  'AVATAR_REACTIONS',
);
