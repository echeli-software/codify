import { Injectable, signal } from '@angular/core';
import type {
  BadgeRef,
  LeaguePromotionRef,
  LevelUpInfo,
  PetGrownRef,
  StreakMilestoneRef,
} from '../types.js';

export type OverlayKind =
  | 'level-up'
  | 'badge-unlock'
  | 'streak-milestone'
  | 'league-promotion'
  | 'pet-growth';

export interface LevelUpOverlay {
  kind: 'level-up';
  info: LevelUpInfo;
}

export interface BadgeUnlockOverlay {
  kind: 'badge-unlock';
  badge: BadgeRef;
}

export interface StreakMilestoneOverlay {
  kind: 'streak-milestone';
  milestone: StreakMilestoneRef;
}

export interface LeaguePromotionOverlay {
  kind: 'league-promotion';
  promotion: LeaguePromotionRef;
  xp: number;
  coins: number;
}

export interface PetGrowthOverlay {
  kind: 'pet-growth';
  pet: PetGrownRef;
}

export type OverlayState =
  | LevelUpOverlay
  | BadgeUnlockOverlay
  | StreakMilestoneOverlay
  | LeaguePromotionOverlay
  | PetGrowthOverlay
  | null;

interface Pending {
  state: Exclude<OverlayState, null>;
  resolve: () => void;
}

/**
 * Mediates between `RewardOrchestrator` (which decides *when* a level-up
 * or badge overlay should show) and the LevelUpModal / BadgeUnlockOverlay
 * components (which render it).
 *
 * The student app mounts a single overlay host inside the AppShell that
 * subscribes to `current()` and renders the matching overlay. Overlays are
 * queued: a second `show*()` waits until the first is dismissed, and each
 * returned promise resolves when *its* overlay is dismissed.
 */
@Injectable({ providedIn: 'root' })
export class OverlayHostService {
  private readonly currentSig = signal<OverlayState>(null);
  readonly current = this.currentSig.asReadonly();

  private active: Pending | null = null;
  private readonly waiting: Pending[] = [];

  /** Number of overlays waiting behind the current one. */
  get queued(): number {
    return this.waiting.length;
  }

  showLevelUp(info: LevelUpInfo): Promise<void> {
    return this.show({ kind: 'level-up', info });
  }

  showBadgeUnlock(badge: BadgeRef): Promise<void> {
    return this.show({ kind: 'badge-unlock', badge });
  }

  showStreakMilestone(milestone: StreakMilestoneRef): Promise<void> {
    return this.show({ kind: 'streak-milestone', milestone });
  }

  showLeaguePromotion(
    promotion: LeaguePromotionRef,
    reward: { xp: number; coins: number },
  ): Promise<void> {
    return this.show({ kind: 'league-promotion', promotion, ...reward });
  }

  showPetGrowth(pet: PetGrownRef): Promise<void> {
    return this.show({ kind: 'pet-growth', pet });
  }

  /** Called by the host component when the user dismisses the overlay. */
  dismiss(): void {
    const done = this.active;
    this.active = null;
    this.currentSig.set(null);
    done?.resolve();
    this.next();
  }

  /** Dismiss everything (e.g. on sign-out / route teardown). */
  clear(): void {
    const all = [
      ...this.waiting.splice(0),
      ...(this.active ? [this.active] : []),
    ];
    this.active = null;
    this.currentSig.set(null);
    for (const p of all) p.resolve();
  }

  private show(state: Exclude<OverlayState, null>): Promise<void> {
    return new Promise<void>((resolve) => {
      this.waiting.push({ state, resolve });
      if (!this.active) this.next();
    });
  }

  private next(): void {
    const p = this.waiting.shift();
    if (!p) return;
    this.active = p;
    this.currentSig.set(p.state);
  }
}
