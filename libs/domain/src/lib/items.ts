/**
 * Pure shop/item eligibility logic — shared by the API (purchase enforcement)
 * and the client (shop affordability badges). See /docs/08-avatar-and-shop.md
 * §6–§7. Same rule both sides → the "Buy" button never lies.
 */

export type ItemSlot =
  /** Worn by the active pet (Pets 2.0), not the avatar. */
  | 'PET_ACCESSORY'
  | 'BACKGROUND'
  | 'TOP'
  | 'HAT'
  | 'HAIR'
  | 'GLASSES'
  | 'ACCESSORY'
  | 'FRAME'
  | 'EMOTE'
  | 'HELD'
  | 'BACK';

export type ItemRarity = 'COMMON' | 'UNCOMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';

export interface ItemEligibilityLike {
  costCoins: number;
  requiredLevel: number;
  isPremiumOnly: boolean;
  isLimitedDrop: boolean;
  dropStartsAt?: Date | string | null;
  dropEndsAt?: Date | string | null;
}

export type PurchaseReason =
  | 'ok'
  | 'owned'
  | 'not_available'
  | 'level_locked'
  | 'premium_required'
  | 'insufficient_coins';

export interface PurchaseEligibility {
  canBuy: boolean;
  reason: PurchaseReason;
}

export interface EvaluatePurchaseInput {
  item: ItemEligibilityLike;
  userCoins: number;
  userLevel: number;
  isPremium: boolean;
  owned: boolean;
  now?: Date;
}

function ms(d: Date | string | null | undefined): number | null {
  if (d == null) return null;
  const t = d instanceof Date ? d.getTime() : new Date(d).getTime();
  return Number.isNaN(t) ? null : t;
}

/** Whether a limited-drop item is inside its sale window (non-limited = always). */
export function isItemAvailable(
  item: Pick<
    ItemEligibilityLike,
    'isLimitedDrop' | 'dropStartsAt' | 'dropEndsAt'
  >,
  now: Date = new Date(),
): boolean {
  if (!item.isLimitedDrop) return true;
  const t = now.getTime();
  const s = ms(item.dropStartsAt);
  const e = ms(item.dropEndsAt);
  if (s != null && t < s) return false;
  if (e != null && t > e) return false;
  return true;
}

/**
 * Validate an item's limited-drop window as it will be stored. Returns
 * problems; empty = valid. A limited drop needs a start (so it can be
 * scheduled and announced); the end, when set, must be after the start.
 */
export function validateDropWindow(
  item: Pick<
    ItemEligibilityLike,
    'isLimitedDrop' | 'dropStartsAt' | 'dropEndsAt'
  > & {
    /** A seasonal item's window is its event's: no stored dates needed. */
    seasonEventKey?: string | null;
  },
): string[] {
  const errors: string[] = [];
  const s = ms(item.dropStartsAt);
  const e = ms(item.dropEndsAt);
  if (item.dropStartsAt != null && s == null)
    errors.push('dropStartsAt is not a valid date');
  if (item.dropEndsAt != null && e == null)
    errors.push('dropEndsAt is not a valid date');
  if (s != null && e != null && e <= s)
    errors.push('dropEndsAt must be after dropStartsAt');
  if (item.isLimitedDrop && item.dropStartsAt == null && !item.seasonEventKey)
    errors.push('a limited drop needs dropStartsAt');
  return errors;
}

/**
 * Can the user buy this item right now? Evaluated in priority order so the
 * surfaced reason is the most actionable one:
 *   owned → not_available (drop window) → level_locked → premium_required →
 *   insufficient_coins → ok.
 */
export function evaluatePurchase(
  input: EvaluatePurchaseInput,
): PurchaseEligibility {
  const now = input.now ?? new Date();
  if (input.owned) return { canBuy: false, reason: 'owned' };
  if (!isItemAvailable(input.item, now))
    return { canBuy: false, reason: 'not_available' };
  if (input.userLevel < input.item.requiredLevel)
    return { canBuy: false, reason: 'level_locked' };
  if (input.item.isPremiumOnly && !input.isPremium)
    return { canBuy: false, reason: 'premium_required' };
  if (input.userCoins < input.item.costCoins)
    return { canBuy: false, reason: 'insufficient_coins' };
  return { canBuy: true, reason: 'ok' };
}
