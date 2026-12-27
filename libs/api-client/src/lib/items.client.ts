import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_CLIENT_CONFIG } from './api-config.js';
import { withIdempotency } from './idempotency.js';

/** The 4 pet-identity slots. */
export type ItemSlot = 'PET_ACCESSORY' | 'BACKGROUND' | 'FRAME' | 'EMOTE';
export type ItemRarity = 'COMMON' | 'UNCOMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';

export interface Item {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  slot: ItemSlot;
  categorySlug: string;
  rarity: ItemRarity;
  costCoins: number;
  requiredLevel: number;
  isPremiumOnly: boolean;
  isLimitedDrop: boolean;
  dropStartsAt: string | null;
  dropEndsAt: string | null;
  /** Seasonal habitat: sold during that pet event's window each year. */
  seasonEventKey?: string | null;
  spriteAssetId: string;
  /**
   * Resolved image URL when the sprite is an uploaded Asset (or a URL);
   * null for inline tokens (`color:`, `habitat:`…). Optional for older APIs.
   */
  spriteUrl?: string | null;
  thumbnailAssetId: string | null;
  isActive: boolean;
  /** Category name in the caller's locale (shop + inventory). */
  categoryName?: string;
}

export interface ShopItem extends Item {
  /** End of the current/next sale window (ISO); null when open-ended. */
  availableUntil: string | null;
  /** Seasonal: the item comes back every year. */
  returnsYearly: boolean;
  owned: boolean;
  canBuy: boolean;
  reason: string;
}

/** The one item being saved for (docs/08 §7), in the gamification summary. */
export interface SavingsGoal {
  itemId: string;
  name: string;
  slot: ItemSlot;
  spriteAssetId: string;
  spriteUrl: string | null;
  costCoins: number;
  /** End of a limited or seasonal sale (ISO, exclusive); null when open-ended. */
  availableUntil: string | null;
  returnsYearly: boolean;
}

export interface InventoryItem {
  item: Item;
  equipped: boolean;
  acquiredAt: string;
  source: string;
}

export interface EquippedRef {
  itemId: string;
  slug: string;
  name: string;
  slot: ItemSlot;
  rarity: ItemRarity;
  spriteAssetId: string;
  /**
   * Resolved image URL when the sprite is an uploaded Asset (or a URL);
   * null for inline tokens (`color:`, `habitat:`…). Optional for older APIs.
   */
  spriteUrl?: string | null;
}

export interface ItemCategory {
  slug: string;
  name: string;
  sortOrder: number;
}

export interface ShopQuery {
  slot?: ItemSlot;
  categorySlug?: string;
  rarity?: ItemRarity;
  affordableOnly?: boolean;
  premiumOnly?: boolean;
}

export interface PurchaseResponse {
  item: Item;
  /** Coin balance after the purchase. */
  coins: number;
  /** True when the purchase also equipped the item. */
  equipped: boolean;
}

export interface CreateItemBody {
  slug: string;
  name: string;
  description?: string;
  slot: ItemSlot;
  categorySlug: string;
  rarity?: ItemRarity;
  costCoins?: number;
  requiredLevel?: number;
  isPremiumOnly?: boolean;
  isLimitedDrop?: boolean;
  dropStartsAt?: string | null;
  dropEndsAt?: string | null;
  seasonEventKey?: string | null;
  spriteAssetId: string;
  thumbnailAssetId?: string;
  isActive?: boolean;
}

/** Typed client for /api/shop, /api/inventory and admin items. */
@Injectable({ providedIn: 'root' })
export class ItemsClient {
  private readonly http = inject(HttpClient);
  private readonly config = inject(API_CLIENT_CONFIG);
  private get base() {
    return this.config.baseUrl;
  }

  shop(query: ShopQuery = {}): Promise<ShopItem[]> {
    let params = new HttpParams();
    if (query.slot) params = params.set('slot', query.slot);
    if (query.categorySlug)
      params = params.set('categorySlug', query.categorySlug);
    if (query.rarity) params = params.set('rarity', query.rarity);
    if (query.affordableOnly) params = params.set('affordableOnly', 'true');
    if (query.premiumOnly) params = params.set('premiumOnly', 'true');
    return firstValueFrom(
      this.http.get<ShopItem[]>(`${this.base}/shop`, { params }),
    );
  }

  /** Buy an item; `{ equip: true }` also wears it, atomically. */
  purchase(
    itemId: string,
    opts: { equip?: boolean } = {},
  ): Promise<PurchaseResponse> {
    return firstValueFrom(
      this.http.post<PurchaseResponse>(
        `${this.base}/shop/${encodeURIComponent(itemId)}/purchase`,
        opts.equip ? { equip: true } : {},
        { context: withIdempotency() },
      ),
    );
  }

  /** Save for this item; replaces the goal before it. */
  setGoal(itemId: string): Promise<SavingsGoal> {
    return firstValueFrom(
      this.http.put<SavingsGoal>(`${this.base}/shop/goal`, { itemId }),
    );
  }

  /** Stop saving for `itemId`; any other goal stays. */
  clearGoal(itemId: string): Promise<void> {
    return firstValueFrom(
      this.http.delete<void>(`${this.base}/shop/goal/${itemId}`),
    );
  }

  inventory(): Promise<InventoryItem[]> {
    return firstValueFrom(
      this.http.get<InventoryItem[]>(`${this.base}/inventory`),
    );
  }

  // ─── Admin ───────────────────────────────────────────────────────────

  listItems(): Promise<Item[]> {
    return firstValueFrom(this.http.get<Item[]>(`${this.base}/items`));
  }

  createItem(body: CreateItemBody): Promise<Item> {
    return firstValueFrom(
      this.http.post<Item>(`${this.base}/items`, body, {
        context: withIdempotency(),
      }),
    );
  }

  updateItem(id: string, body: Partial<CreateItemBody>): Promise<Item> {
    return firstValueFrom(
      this.http.patch<Item>(
        `${this.base}/items/${encodeURIComponent(id)}`,
        body,
        { context: withIdempotency() },
      ),
    );
  }

  deleteItem(id: string): Promise<void> {
    return firstValueFrom(
      this.http.delete<void>(`${this.base}/items/${encodeURIComponent(id)}`),
    );
  }

  listCategories(): Promise<ItemCategory[]> {
    return firstValueFrom(
      this.http.get<ItemCategory[]>(`${this.base}/item-categories`),
    );
  }

  createCategory(body: {
    slug: string;
    name: string;
    sortOrder?: number;
  }): Promise<ItemCategory> {
    return firstValueFrom(
      this.http.post<ItemCategory>(`${this.base}/item-categories`, body, {
        context: withIdempotency(),
      }),
    );
  }

  /** ADMIN: announce limited drops that just went live (the job does this every 15 min). */
  announceDrops(): Promise<{ drops: number; pushed: number }> {
    return firstValueFrom(
      this.http.post<{ drops: number; pushed: number }>(
        `${this.base}/admin/items/drops/announce`,
        {},
        { context: withIdempotency() },
      ),
    );
  }
}
