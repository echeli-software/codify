import { Injectable, signal, type Signal } from '@angular/core';

/** A short avatar reaction (spec §5.1). */
export type AvatarReaction = 'none' | 'cheer' | 'wave';

/** How long each reaction plays: a 400ms hop, a 600ms double tilt. */
export const AVATAR_REACTION_MS: Record<
  Exclude<AvatarReaction, 'none'>,
  number
> = { cheer: 400, wave: 600 };

/**
 * App-wide avatar reactions: every mounted `cdf-avatar-renderer` whose own
 * `reaction` input is `'none'` follows `reaction()`. `cheer()` / `wave()`
 * play once and reset to `'none'` after the animation. The renderers skip
 * the animation under reduced motion.
 *
 * Kept free of other imports so the student app can provide it as the
 * gamification-engine `AVATAR_REACTIONS` token from its root config
 * (`@codify/ui-ionic/avatar-reactions`) without pulling in ui-ionic.
 */
@Injectable({ providedIn: 'root' })
export class AvatarReactionService {
  private readonly state = signal<AvatarReaction>('none');
  private timer: ReturnType<typeof setTimeout> | null = null;

  readonly reaction: Signal<AvatarReaction> = this.state.asReadonly();

  cheer(): void {
    this.play('cheer');
  }

  wave(): void {
    this.play('wave');
  }

  private play(r: Exclude<AvatarReaction, 'none'>): void {
    if (this.timer) clearTimeout(this.timer);
    this.state.set(r);
    this.timer = setTimeout(() => {
      this.timer = null;
      this.state.set('none');
    }, AVATAR_REACTION_MS[r]);
  }
}
