import { Injectable, signal, type WritableSignal } from '@angular/core';
import type { RewardKind, RewardToastEvent } from '@codify/gamification-engine';

/** Where a completion card receives the reward it draws. */
export type RewardSlot = WritableSignal<RewardToastEvent | null>;

/** Reward kinds a lesson completion card stands for. */
const LESSON_KINDS: ReadonlySet<RewardKind> = new Set<RewardKind>([
  'lessonComplete',
  'quizPass',
  'exercisePass',
  'aiPromptComplete',
  'scenarioComplete',
]);

/**
 * Who draws a lesson reward (docs/07 §11). The lesson page claims it when
 * its completion card appears; `RewardOverlays` then hands the reward over
 * instead of covering the card with the toast.
 */
@Injectable({ providedIn: 'root' })
export class RewardAnchorService {
  private readonly slot = signal<RewardSlot | null>(null);
  /** The card on screen (compared by identity). */
  readonly active = this.slot.asReadonly();

  claim(slot: RewardSlot): void {
    this.slot.set(slot);
  }

  /** The card is leaving the screen; a later claim by another card stays. */
  release(slot: RewardSlot): void {
    if (this.slot() === slot) this.slot.set(null);
  }

  /** Give a lesson reward to the card. Null when a toast must show it. */
  take(t: RewardToastEvent): RewardSlot | null {
    const slot = this.slot();
    if (!slot || !t.kinds.some((k) => LESSON_KINDS.has(k))) return null;
    slot.set(t);
    return slot;
  }
}
