import type { Item, ShopItem as ApiShopItem } from '@codify/api-client';
import type { I18nService } from '@codify/i18n';
import type { ShopItem } from '@codify/ui-ionic';

/** API item → the ui-ionic ShopItem shape. */
export function toUiItem(
  item: Item,
  extra: { owned?: boolean; equipped?: boolean } = {},
): ShopItem {
  return {
    id: item.id,
    name: item.name,
    slot: item.slot,
    rarity: item.rarity,
    spriteAssetId: item.spriteAssetId,
    spriteUrl: item.spriteUrl ?? null,
    costCoins: item.costCoins,
    requiredLevel: item.requiredLevel,
    isPremiumOnly: item.isPremiumOnly,
    owned: extra.owned,
    equipped: extra.equipped,
  };
}

/**
 * The three cheapest items a learner can buy, or could with more coins:
 * something realistic to see first (docs/08 §7).
 */
export function withinReach(items: readonly ApiShopItem[]): ApiShopItem[] {
  return items
    .filter((i) => i.canBuy || i.reason === 'insufficient_coins')
    .sort((a, b) => a.costCoins - b.costCoins)
    .slice(0, 3);
}

/** "Available until 31 Dec." for a sale that ends; never a countdown. */
export function saleEndNote(
  i18n: I18nService,
  sale: { availableUntil: string | null; returnsYearly: boolean },
): string | null {
  if (!sale.availableUntil) return null;
  // The window end is exclusive and windows are defined in UTC: show the
  // last inclusive UTC day, the same for every viewer.
  const date = new Intl.DateTimeFormat(i18n.currentLocale(), {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
    .format(new Date(new Date(sale.availableUntil).getTime() - 1))
    // pt-BR abbreviates as "dez.": the sentence adds its own full stop.
    .replace(/\.$/, '');
  return i18n.t(
    sale.returnsYearly
      ? 'student.shop.returnsYearly'
      : 'student.shop.availableUntil',
    { date },
  );
}
