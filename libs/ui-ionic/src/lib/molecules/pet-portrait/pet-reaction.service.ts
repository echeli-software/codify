import { Injectable, InjectionToken, signal, type Signal } from '@angular/core';

/**
 * A short pet reaction: `hop` for a lesson cheer, `trick` for a level-up
 * (the portrait plays the equipped trick, `spin` by default).
 */
export type PetReaction = 'none' | 'hop' | 'trick';
export type PetCheerKind = 'lesson' | 'levelUp';

/** Lets a pet be heard; `art` / `stage` are the portrait's. */
export interface PetVoice {
  speak(art: { kind: string; species?: string }, stage: string): void;
}

/**
 * Optional: the student app binds this to the gamification-engine
 * `SoundService`; without it (admin, Storybook) pets are silent.
 */
export const PET_VOICE = new InjectionToken<PetVoice>('PET_VOICE');

/** How long the hop plays (mirrors `cdf-pet`'s 400ms hop). */
export const PET_HOP_MS = 400;
/** The longest trick (`dance`, in avatar-art's `TRICK_MS`); import-free copy. */
export const PET_TRICK_MS = 1200;

/**
 * A portrait that mounts (or comes back into view) this long after a cheer
 * still plays it once: lessons have no pet on screen, so the cheer for
 * finishing one shows on Today when the learner gets back there. Long
 * enough to sit through the reward screens and the completion card first
 * (4 s was not: the hop was never seen).
 */
export const PET_CHEER_REPLAY_MS = 90_000;

/**
 * App-wide pet reactions: every mounted own `cdf-pet-portrait` follows
 * `reaction()`. `cheer()` plays once and resets to `'none'` after the
 * animation; portraits skip it under reduced motion. `lastCheerAt()` /
 * `lastCheerKind()` remember the latest cheer so a portrait that wasn't
 * visible for it can replay it (see `PET_CHEER_REPLAY_MS`).
 *
 * Kept free of other imports so the student app can provide it as the
 * gamification-engine `PET_REACTIONS` token from its root config
 * (`@codify/ui-ionic/pet-reactions`) without pulling in ui-ionic.
 */
@Injectable({ providedIn: 'root' })
export class PetReactionService {
  private readonly state = signal<PetReaction>('none');
  private timer: ReturnType<typeof setTimeout> | null = null;

  private readonly cheerAt = signal<number | null>(null);
  private readonly cheerKind = signal<PetCheerKind>('lesson');

  readonly reaction: Signal<PetReaction> = this.state.asReadonly();
  /** `Date.now()` of the latest cheer, or null before the first one. */
  readonly lastCheerAt: Signal<number | null> = this.cheerAt.asReadonly();
  readonly lastCheerKind: Signal<PetCheerKind> = this.cheerKind.asReadonly();

  cheer(kind: PetCheerKind = 'lesson'): void {
    this.cheerAt.set(Date.now());
    this.cheerKind.set(kind);
    this.play(kind === 'levelUp' ? 'trick' : 'hop');
  }

  /** Whether the latest cheer is recent enough to replay at `now`. */
  isCheerRecent(now = Date.now()): boolean {
    const at = this.cheerAt();
    return at !== null && now - at <= PET_CHEER_REPLAY_MS;
  }

  private play(r: Exclude<PetReaction, 'none'>): void {
    if (this.timer) clearTimeout(this.timer);
    this.state.set(r);
    this.timer = setTimeout(
      () => {
        this.timer = null;
        this.state.set('none');
      },
      r === 'trick' ? PET_TRICK_MS : PET_HOP_MS,
    );
  }
}
