import type { Item } from '@codify/api-client';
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
