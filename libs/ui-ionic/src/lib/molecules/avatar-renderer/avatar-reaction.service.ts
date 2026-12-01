import { Injectable, signal, type Signal } from '@angular/core';

/** A short avatar reaction (spec §5.1). */
export type AvatarReaction = 'none' | 'cheer' | 'wave';

/** How long each reaction plays: a 400ms hop, a 600ms double tilt. */
export const AVATAR_REACTION_MS: Record<
  Exclude<AvatarReaction, 'none'>,
  number
> = { cheer: 400, wave: 600 };

/**
 * A renderer that mounts (or comes back into view) this long after a cheer
 * still plays it once: lessons have no avatar on screen, so the cheer for
 * finishing one shows on Today when the learner gets back there.
 */
export const AVATAR_CHEER_REPLAY_MS = 4000;

/**
 * App-wide avatar reactions: every mounted `cdf-avatar-renderer` whose own
 * `reaction` input is `'none'` follows `reaction()`. `cheer()` / `wave()`
 * play once and reset to `'none'` after the animation. The renderers skip
 * the animation under reduced motion. `lastCheerAt()` remembers the latest
 * cheer so a renderer that wasn't visible for it can replay it (see
 * `AVATAR_CHEER_REPLAY_MS`).
 *
 * Kept free of other imports so the student app can provide it as the
 * gamification-engine `AVATAR_REACTIONS` token from its root config
 * (`@codify/ui-ionic/avatar-reactions`) without pulling in ui-ionic.
 */
@Injectable({ providedIn: 'root' })
export class AvatarReactionService {
  private readonly state = signal<AvatarReaction>('none');
  private timer: ReturnType<typeof setTimeout> | null = null;

  private readonly cheerAt = signal<number | null>(null);

  readonly reaction: Signal<AvatarReaction> = this.state.asReadonly();
  /** `Date.now()` of the latest cheer, or null before the first one. */
  readonly lastCheerAt: Signal<number | null> = this.cheerAt.asReadonly();

  cheer(): void {
    this.cheerAt.set(Date.now());
    this.play('cheer');
  }

  /** Whether the latest cheer is recent enough to replay at `now`. */
  isCheerRecent(now = Date.now()): boolean {
    const at = this.cheerAt();
    return at !== null && now - at <= AVATAR_CHEER_REPLAY_MS;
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
