import { Injectable, inject, signal } from '@angular/core';
import {
  BillingClient,
  GamificationClient,
  IDENTITY_SLOTS,
  IdentityClient,
  ItemsClient,
  MeClient,
  type BadgeView,
  type GamificationSummary,
  type InventoryItem,
  type MeIdentity,
  type MySubscriptionResponse,
} from '@codify/api-client';
import { AuthService } from '@codify/auth';
import {
  AssetCacheService,
  PERSISTENT_ASSET_CACHE,
  RETIRED_ASSET_CACHES,
} from './asset-cache.service.js';
import {
  IDENTITY_MAX_AGE_MS,
  IdentityStore,
  type CachedIdentity,
  type CachedLook,
} from './identity-store.js';
import { NativeSpriteStore } from './native-image-store.service.js';
import { NetworkStatusService } from './network-status.service.js';
import { dropRetiredResponses } from './response-cache.js';

/**
 * Keeps the offline identity bundle (docs/16 §4) in sync with the server.
 * `prime()` runs on sign-in / app boot:
 *   - Online: `/me` + gamification summary + `/me/identity` (look + active
 *     pet) + inventory + subscription + badges (in parallel; a failing part
 *     keeps its previous cached value) → IndexedDB, then prefetches the
 *     equipped/owned uploaded sprites and badge icons into the persistent
 *     asset cache — and, in the native shell (no service worker),
 *     equipped/owned sprite images into `NativeSpriteStore` on the device
 *     filesystem. The auth provider's photo is never read or cached.
 *   - Offline / server unreachable: the cached bundle for the same user.
 *
 * `identity()` is the bundle for the signed-in user (null otherwise) — the
 * shell header reads it so it renders offline.
 */
@Injectable({ providedIn: 'root' })
export class IdentityCacheService {
  private readonly meClient = inject(MeClient);
  private readonly gamification = inject(GamificationClient);
  private readonly items = inject(ItemsClient);
  private readonly identityClient = inject(IdentityClient);
  private readonly billing = inject(BillingClient);
  private readonly auth = inject(AuthService);
  private readonly network = inject(NetworkStatusService);
  private readonly assets = inject(AssetCacheService);
  private readonly sprites = inject(NativeSpriteStore);

  private readonly _identity = signal<CachedIdentity | null>(null);
  /** Cached bundle for the signed-in user. */
  readonly identity = this._identity.asReadonly();

  async prime(): Promise<CachedIdentity | null> {
    const authId = this.auth.user()?.id ?? null;
    // An earlier build's cache may still hold the provider photo.
    for (const name of RETIRED_ASSET_CACHES)
      void this.assets.clear(name).catch(() => undefined);
    dropRetiredResponses();
    const cached = await this.cachedFor(authId);
    if (cached) this._identity.set(cached);
    if (!this.network.online()) return cached;
    try {
      const me = await this.meClient.me();
      const [summary, look, inventory, subscription, badges] =
        await Promise.allSettled([
          this.gamification.summary(),
          this.identityClient.get(),
          this.items.inventory(),
          this.billing.mySubscription(),
          this.gamification.badges(),
        ]);
      const built = buildBundle(
        authId ?? me.id,
        me,
        settled(summary),
        settled(look),
        settled(inventory),
        settled(subscription),
        settled(badges),
        cached,
      );
      const bundle = withLatestPetMood(built, this._identity());
      await IdentityStore.set(bundle).catch(() => undefined);
      this._identity.set(bundle);
      void this.prefetchAssets(bundle, settled(look), settled(inventory));
      return bundle;
    } catch {
      // Server unreachable mid-fetch → keep the cache. A 401 is handled by
      // the auth interceptor (sign-in again); the cache stays for that user.
      return cached;
    }
  }

  /** The stored bundle, if it belongs to the signed-in user and isn't expired. */
  async cached(): Promise<CachedIdentity | null> {
    return this.cachedFor(this.auth.user()?.id ?? null);
  }

  /**
   * A `/me/identity` write landed (equip, colour): the look every own
   * portrait (Today, Profile, shell, shop) reads from the bundle.
   */
  async applyLook(me: MeIdentity): Promise<void> {
    await this.patch({ look: lookOf(me) });
  }

  /** Merge server-reconciled values (e.g. totals after a sync flush). */
  async patch(patch: Partial<Omit<CachedIdentity, 'userId'>>): Promise<void> {
    const current = this._identity() ?? (await this.cached());
    if (!current) return;
    const next = { ...current, ...patch };
    this._identity.set(next);
    await IdentityStore.set(next).catch(() => undefined);
  }

  async clear(): Promise<void> {
    this._identity.set(null);
    await IdentityStore.clear().catch(() => undefined);
    await this.assets.clear(PERSISTENT_ASSET_CACHE);
    await this.sprites.clear();
  }

  /** True once the offline bundle is older than the session max (30 days). */
  isExpired(bundle: CachedIdentity | null): boolean {
    return !!bundle && Date.now() - bundle.fetchedAt > IDENTITY_MAX_AGE_MS;
  }

  private async cachedFor(
    authId: string | null,
  ): Promise<CachedIdentity | null> {
    try {
      const b = await IdentityStore.get();
      if (!b || !authId || b.userId !== authId) return null;
      return b;
    } catch {
      return null;
    }
  }

  /** Equipped + owned uploaded sprites, badge icons → persistent cache. */
  private async prefetchAssets(
    bundle: CachedIdentity,
    look: MeIdentity | null,
    inventory: InventoryItem[] | null,
  ): Promise<void> {
    try {
      const refs = [
        ...Object.values(bundle.look?.equipped ?? {}).flatMap((e) => [
          e?.spriteUrl,
          e?.spriteAssetId,
        ]),
        ...(bundle.ownedItems ?? []).flatMap((i) => [
          i.spriteUrl,
          i.spriteAssetId,
        ]),
        ...(inventory ?? []).map((i) => i.item.thumbnailAssetId),
        ...(bundle.badges ?? []).map((b) => b.iconName),
      ];
      const urls = refs
        .map((r) => this.assets.assetUrl(r ?? null))
        .filter((u): u is string => !!u);
      if (urls.length > 0)
        await this.assets.cacheUrls(urls, PERSISTENT_ASSET_CACHE);
      await this.storeNativeSprites(bundle, look, inventory);
    } catch {
      /* best-effort */
    }
  }

  /**
   * Native shell: equipped + owned uploaded sprites → device filesystem
   * (rendered via `SPRITE_URL_RESOLVER`). Sprites of items no longer owned
   * are pruned, but only when both the look and inventory loaded fresh.
   */
  private async storeNativeSprites(
    bundle: CachedIdentity,
    look: MeIdentity | null,
    inventory: InventoryItem[] | null,
  ): Promise<void> {
    if (!this.sprites.supported) return;
    const urls = [
      ...new Set(
        [
          ...Object.values(bundle.look?.equipped ?? {}).map(
            (e) => e?.spriteUrl,
          ),
          ...(bundle.ownedItems ?? []).map((i) => i.spriteUrl),
        ].filter((u): u is string => !!u && /^https?:\/\//i.test(u)),
      ),
    ];
    await this.sprites.store(urls);
    if (look && inventory) await this.sprites.retainOnly(urls);
  }
}

/** `/me/identity` → the cached look (identity slots only, trimmed refs). */
export function lookOf(me: MeIdentity): CachedLook {
  const equipped = {} as CachedLook['equipped'];
  for (const slot of IDENTITY_SLOTS) {
    const e = me.equipped[slot];
    equipped[slot] = e
      ? {
          itemId: e.itemId,
          spriteAssetId: e.spriteAssetId,
          spriteUrl: e.spriteUrl ?? null,
        }
      : undefined;
  }
  return { equipped, color: me.color ?? null };
}

/**
 * GET /me/identity has no mood: keep the one GET /pets last wrote — read when
 * the bundle is written, so a refresh() that landed while prime() was in
 * flight is not clobbered.
 */
function withLatestPetMood(
  bundle: CachedIdentity,
  latest: CachedIdentity | null,
): CachedIdentity {
  const pet = latest?.userId === bundle.userId ? latest.activePet : undefined;
  if (!bundle.activePet || !pet?.mood) return bundle;
  return {
    ...bundle,
    activePet: {
      ...bundle.activePet,
      mood: pet.mood,
      ...(pet.moodDate ? { moodDate: pet.moodDate } : {}),
    },
  };
}

function settled<T>(r: PromiseSettledResult<T>): T | null {
  return r.status === 'fulfilled' ? r.value : null;
}

function buildBundle(
  userId: string,
  me: Awaited<ReturnType<MeClient['me']>>,
  summary: GamificationSummary | null,
  look: MeIdentity | null,
  inventory: InventoryItem[] | null,
  subscription: MySubscriptionResponse | null,
  badges: BadgeView[] | null,
  prev: CachedIdentity | null,
): CachedIdentity {
  const active =
    subscription?.subscriptions.find((s) => s.grantsAccess) ?? null;
  return {
    userId,
    serverUserId: me.id,
    email: me.email,
    displayName: me.displayName,
    locale: me.locale,
    role: me.role,
    totalXp: summary?.totalXp ?? me.totalXp,
    coins: summary?.coins ?? me.coins,
    level: summary?.level ?? prev?.level,
    streakDays: summary?.streak.currentDays ?? prev?.streakDays,
    longestStreakDays: summary?.streak.longestDays ?? prev?.longestStreakDays,
    freezesAvailable:
      summary?.streak.freezesAvailable ?? prev?.freezesAvailable,
    look: look ? lookOf(look) : (prev?.look ?? null),
    activePet: look ? (look.pet ?? null) : (prev?.activePet ?? null),
    ownedItems: inventory
      ? inventory.map((i) => ({
          id: i.item.id,
          slug: i.item.slug,
          name: i.item.name,
          slot: i.item.slot,
          rarity: i.item.rarity,
          spriteAssetId: i.item.spriteAssetId,
          spriteUrl: i.item.spriteUrl ?? null,
          equipped: i.equipped,
        }))
      : (prev?.ownedItems ?? []),
    subscription: subscription
      ? active
        ? {
            planId: active.planId,
            planName: active.planName,
            status: active.status,
            source: active.source,
            currentPeriodEnd: active.currentPeriodEnd,
            grantsAccess: active.grantsAccess,
          }
        : null
      : (prev?.subscription ?? null),
    activePlanIds: subscription?.activePlanIds ?? prev?.activePlanIds ?? [],
    badges: badges
      ? badges
          .filter((b) => b.earned)
          .map((b) => ({ slug: b.slug, name: b.name, iconName: b.iconName }))
      : (prev?.badges ?? []),
    fetchedAt: Date.now(),
  };
}
