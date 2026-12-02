import {
  eventWindowAt,
  isItemAvailable,
  nextEventWindow,
} from '@codify/domain';

/** The `PetEvent` fields a seasonal item's window is computed from. */
export interface SeasonEvent {
  key: string;
  startsAt: Date;
  endsAt: Date;
  isActive: boolean;
}

export interface EffectiveDropWindow {
  /** What responses carry: the current or next occurrence for a seasonal item. */
  dropStartsAt: Date | null;
  dropEndsAt: Date | null;
  /** End of the sale window; null when open-ended. */
  availableUntil: Date | null;
  returnsYearly: boolean;
  /** Buyable/shown at `now`. */
  available: boolean;
  /** The open occurrence's year (the announce key), seasonal + open only. */
  year: number | null;
}

type DropItem = {
  isLimitedDrop: boolean;
  dropStartsAt: Date | null;
  dropEndsAt: Date | null;
  seasonEventKey?: string | null;
};

/**
 * The one rule for an item's sale window (shop, purchase, announce, admin
 * responses). A plain item uses its stored drop window. A seasonal item
 * (`seasonEventKey`) uses its `PetEvent`'s yearly occurrence, computed with
 * `eventWindowAt`/`nextEventWindow`: stored dates are never consulted. A
 * missing or inactive event means never shown, sold or announced.
 */
export function effectiveDropWindow(
  item: DropItem,
  eventByKey: ReadonlyMap<string, SeasonEvent>,
  now: Date,
): EffectiveDropWindow {
  if (!item.seasonEventKey)
    return {
      dropStartsAt: item.dropStartsAt,
      dropEndsAt: item.dropEndsAt,
      availableUntil: item.isLimitedDrop ? item.dropEndsAt : null,
      returnsYearly: false,
      available: isItemAvailable(item, now),
      year: null,
    };
  const ev = eventByKey.get(item.seasonEventKey);
  if (!ev || !ev.isActive)
    return {
      dropStartsAt: null,
      dropEndsAt: null,
      availableUntil: null,
      returnsYearly: true,
      available: false,
      year: null,
    };
  const open = eventWindowAt(ev, now);
  const w = open ?? nextEventWindow(ev, now);
  return {
    dropStartsAt: w.startsAt,
    dropEndsAt: w.endsAt,
    availableUntil: w.endsAt,
    returnsYearly: true,
    available: open !== null,
    year: open ? open.year : null,
  };
}

/** The item as `evaluatePurchase` should see it: dates = the effective window. */
export function withEffectiveWindow<T extends DropItem>(
  item: T,
  eff: EffectiveDropWindow,
): T {
  if (!item.seasonEventKey) return item;
  // Outside the occurrence (or no active event): an already-closed window.
  const closed = new Date(0);
  return {
    ...item,
    isLimitedDrop: true,
    dropStartsAt: eff.available ? eff.dropStartsAt : closed,
    dropEndsAt: eff.available ? eff.dropEndsAt : closed,
  };
}
