import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '@codify/auth';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
} from '@ionic/angular/standalone';
import {
  AppButton,
  AppSkeleton,
  BottomSheet,
  CoinCounter,
  EmptyState,
  ErrorState,
  Icon,
  ItemSprite,
  PetPortrait,
  ShopGrid,
  type PortraitIdentity,
  type ShopItem as UiShopItem,
  Stagger,
} from '@codify/ui-ionic';
import {
  BillingClient,
  GamificationClient,
  IdentityClient,
  ItemsClient,
  ProblemDetailsError,
  isIdentitySlot,
  type ItemRarity,
  type ItemSlot,
  type MeIdentity,
  type ShopItem,
} from '@codify/api-client';
import {
  PET_CATALOG,
  SHOP_ACCESSORY_WEARERS,
  petCanWearShopAccessory,
} from '@codify/domain';
import {
  CoinService,
  RewardOrchestrator,
  SoundService,
} from '@codify/gamification-engine';
import { I18nService, TranslatePipe } from '@codify/i18n';
import {
  AppToastService,
  errorMessageKey,
} from '../platform/app-toast.service.js';
import { OfflineGate } from '../platform/offline-gate.component.js';
import { TelemetryService } from '../telemetry/telemetry.service.js';
import { ActivePetService } from '../pets/active-pet.service.js';
import { toUiItem } from './shared/shop-items.js';
import { ownPortrait } from '../pets/portrait-identity.js';
import { IdentityCacheService } from '../offline/identity-cache.service.js';
import type { CachedIdentity } from '../offline/identity-store.js';
import { StaleGuard } from './shared/stale-guard.js';

const SLOT_FILTERS: (ItemSlot | null)[] = [
  null,
  'PET_ACCESSORY',
  'BACKGROUND',
  'FRAME',
  'EMOTE',
];

const RARITY_FILTERS: ItemRarity[] = [
  'COMMON',
  'UNCOMMON',
  'RARE',
  'EPIC',
  'LEGENDARY',
];

const REASON_KEYS: Record<string, string> = {
  owned: 'ui.shop.owned',
  insufficient_coins: 'student.shop.reason.coins',
  level_locked: 'student.shop.reason.level',
  premium_required: 'billing.premiumOnly',
  not_available: 'student.shop.reason.unavailable',
};

/**
 * Shop (docs/08 §7): limited drops pinned with a plain "available until" date, filter chips by
 * slot (incl. EMOTE, preselected by `?slot=` from the dressing room),
 * category, rarity, "can afford", premium-only and limited-only (the
 * first five are API params), and the virtualized `ShopGrid`. Tapping an item
 * opens its detail sheet with a live try-on over my own pet portrait, a
 * link to my look (/pets), and Buy / Buy & wear (`{ equip: true }`, atomic
 * server-side). Pet accessories show a pet wearing them and are put on a
 * pet in Meus pets.
 * Every API error is surfaced; online-only.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Stagger,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    AppButton,
    AppSkeleton,
    BottomSheet,
    ItemSprite,
    CoinCounter,
    EmptyState,
    ErrorState,
    Icon,
    PetPortrait,
    ShopGrid,
    OfflineGate,
    TranslatePipe,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ 'student.shop.title' | translate }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <div class="sh">
        <cdf-offline-gate capability="shop">
          <div class="sh__top">
            <div class="sh__balance" data-testid="coin-balance">
              <span class="sh__label">{{
                'student.shop.balance' | translate
              }}</span>
              <cdf-coin-counter [value]="coins()" size="md" />
            </div>
            <a routerLink="/pets" class="sh__link">{{
              'student.shop.dressingRoom' | translate
            }}</a>
          </div>

          <div
            class="sh__filters"
            role="group"
            [attr.aria-label]="'student.shop.filterSlot' | translate"
            data-testid="slot-filters"
          >
            @for (s of slotFilters; track s ?? 'all') {
              <button
                type="button"
                class="sh__chip"
                [attr.aria-pressed]="slot() === s"
                (click)="setSlot(s)"
              >
                {{ (s ? 'ui.item.slot.' + s : 'ui.shop.all') | translate }}
              </button>
            }
          </div>

          @if (categories().length > 1) {
            <div
              class="sh__filters"
              role="group"
              [attr.aria-label]="'student.shop.filterCategory' | translate"
              data-testid="category-filters"
            >
              <button
                type="button"
                class="sh__chip"
                [attr.aria-pressed]="category() === null"
                (click)="setCategory(null)"
              >
                {{ 'ui.shop.all' | translate }}
              </button>
              @for (c of categories(); track c.slug) {
                <button
                  type="button"
                  class="sh__chip"
                  [attr.aria-pressed]="category() === c.slug"
                  [attr.data-category]="c.slug"
                  (click)="setCategory(c.slug)"
                >
                  {{ c.name }}
                </button>
              }
            </div>
          }

          <div
            class="sh__filters"
            role="group"
            [attr.aria-label]="'student.shop.filterMore' | translate"
            data-testid="more-filters"
          >
            <label class="sh__select">
              <span class="sh__sr">{{
                'student.shop.rarity' | translate
              }}</span>
              <select
                data-testid="rarity-filter"
                (change)="setRarity($any($event.target).value)"
              >
                <option value="" [selected]="!rarity()">
                  {{ 'student.shop.anyRarity' | translate }}
                </option>
                @for (r of rarityFilters; track r) {
                  <option [value]="r" [selected]="rarity() === r">
                    {{ 'ui.item.rarity.' + r | translate }}
                  </option>
                }
              </select>
            </label>
            <button
              type="button"
              class="sh__chip"
              [attr.aria-pressed]="affordableOnly()"
              (click)="toggleAffordable()"
              data-testid="affordable-filter"
            >
              {{ 'student.shop.canAfford' | translate }}
            </button>
            <button
              type="button"
              class="sh__chip"
              [attr.aria-pressed]="premiumOnly()"
              (click)="togglePremium()"
              data-testid="premium-filter"
            >
              {{ 'student.shop.premiumOnly' | translate }}
            </button>
            <button
              type="button"
              class="sh__chip"
              [attr.aria-pressed]="limitedOnly()"
              (click)="limitedOnly.set(!limitedOnly())"
              data-testid="limited-filter"
            >
              {{ 'student.shop.limitedOnly' | translate }}
            </button>
          </div>

          @if (loading()) {
            <cdf-app-skeleton shape="rect" [height]="320" />
          } @else if (loadFailed(); as e) {
            <cdf-error-state
              scene="error"
              data-testid="shop-error"
              [title]="'student.shop.loadError' | translate"
              [description]="e | translate"
              (retry)="retry()"
            />
          } @else if (
            items().length === 0 || (limitedOnly() && limited().length === 0)
          ) {
            <cdf-empty-state
              scene="empty"
              [title]="'student.shop.emptyTitle' | translate"
              [description]="'student.shop.emptyBody' | translate"
            />
          } @else {
            <div class="cdf-fade-in" cdfStagger>
              @if (limited().length > 0) {
                <section
                  class="sh__limited"
                  aria-labelledby="sh-limited"
                  data-testid="limited-section"
                >
                  <h2 id="sh-limited">
                    <cdf-icon name="flame" size="sm" />
                    {{ 'student.shop.limitedTitle' | translate }}
                  </h2>
                  <cdf-shop-grid
                    [items]="limitedUi()"
                    [rarityFilter]="false"
                    [balance]="coins()"
                    [level]="level()"
                    [isPremium]="isPremium()"
                    [height]="260"
                    (buy)="open($event)"
                    (preview)="open($event)"
                  />
                </section>
              }
              @if (!limitedOnly()) {
                <section aria-labelledby="sh-all">
                  <h2 id="sh-all" class="sh__sr">
                    {{ 'student.shop.allItems' | translate }}
                  </h2>
                  <cdf-shop-grid
                    data-testid="shop-grid"
                    [items]="regularUi()"
                    [rarityFilter]="false"
                    [balance]="coins()"
                    [level]="level()"
                    [isPremium]="isPremium()"
                    (buy)="open($event)"
                    (preview)="open($event)"
                  />
                </section>
              }
            </div>
          }
        </cdf-offline-gate>
      </div>

      @if (selected(); as it) {
        <cdf-bottom-sheet
          [open]="sheetOpen()"
          (openChange)="sheetOpen.set($event)"
          [title]="it.name"
        >
          <div
            class="sh__detail"
            data-testid="item-sheet"
            [attr.data-item-id]="it.id"
          >
            @if (isPetAccessory(it)) {
              <cdf-item-sprite
                data-testid="pet-accessory-preview"
                [token]="it.spriteAssetId"
                [size]="160"
              />
              <p class="sh__muted">
                {{ 'student.shop.petAccessoryHint' | translate }}
              </p>
              @if (activeCantWear() && !it.owned) {
                <p class="sh__warn" role="note" data-testid="cant-wear">
                  {{ 'student.shop.cantWear' | translate }}
                </p>
              }
            } @else {
              @if (preview(); as id) {
                <cdf-pet-portrait
                  data-testid="try-on-portrait"
                  variant="card"
                  [size]="160"
                  [own]="true"
                  [identity]="id"
                />
              }
              <p class="sh__muted">
                {{ 'student.shop.tryingOn' | translate }}
              </p>
            }
            @if (it.description) {
              <p>{{ it.description }}</p>
            }
            <p class="sh__meta">
              {{ 'ui.item.rarity.' + it.rarity | translate }} ·
              {{ 'ui.item.slot.' + it.slot | translate }} ·
              {{ 'ui.item.cost' | translate: { value: it.costCoins } }}
            </p>
            @if (!it.canBuy && !it.owned) {
              <p class="sh__warn" role="note">
                {{
                  reasonKey(it.reason) | translate: { level: it.requiredLevel }
                }}
              </p>
            }
          </div>
          <div sheetFooter class="sh__actions">
            @if (isPetAccessory(it)) {
              @if (it.owned) {
                <cdf-app-button
                  kind="primary"
                  (buttonClick)="goToPets()"
                  data-testid="put-on-pet"
                >
                  {{ 'student.shop.putOnPet' | translate }}
                </cdf-app-button>
              } @else {
                <cdf-app-button
                  kind="primary"
                  [disabled]="!it.canBuy"
                  [loading]="buying() === 'plain'"
                  (buttonClick)="buy(it, false)"
                  data-testid="buy-btn"
                >
                  {{ 'student.shop.buy' | translate: { cost: it.costCoins } }}
                </cdf-app-button>
              }
            } @else {
              <cdf-app-button
                kind="ghost"
                (buttonClick)="openLook()"
                data-testid="try-on-room"
              >
                {{ 'student.shop.tryInRoom' | translate }}
              </cdf-app-button>
              @if (it.owned) {
                <cdf-app-button
                  kind="secondary"
                  (buttonClick)="equip(it)"
                  data-testid="equip-owned"
                >
                  {{ 'student.shop.wear' | translate }}
                </cdf-app-button>
              } @else {
                <cdf-app-button
                  kind="secondary"
                  [disabled]="!it.canBuy"
                  [loading]="buying() === 'plain'"
                  (buttonClick)="buy(it, false)"
                  data-testid="buy-btn"
                >
                  {{ 'student.shop.buy' | translate: { cost: it.costCoins } }}
                </cdf-app-button>
                <cdf-app-button
                  kind="primary"
                  [disabled]="!it.canBuy"
                  [loading]="buying() === 'equip'"
                  (buttonClick)="buy(it, true)"
                  data-testid="buy-equip-btn"
                >
                  {{ 'student.shop.buyAndWear' | translate }}
                </cdf-app-button>
              }
            }
          </div>
        </cdf-bottom-sheet>
      }
    </ion-content>
  `,
  styles: [
    `
      .sh {
        max-width: 1280px;
        margin: 0 auto;
      }
      .sh__top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--cdf-space-2);
        margin-bottom: var(--cdf-space-2);
      }
      .sh__balance {
        display: flex;
        align-items: center;
        gap: var(--cdf-space-2);
      }
      .sh__label,
      .sh__muted {
        color: var(--cdf-color-text-muted);
        font-size: var(--cdf-font-size-sm);
      }
      .sh__link {
        color: var(--cdf-color-primary);
        font-weight: 600;
      }
      .sh__filters {
        display: flex;
        gap: 6px;
        overflow-x: auto;
        padding-bottom: var(--cdf-space-2);
        margin-bottom: var(--cdf-space-2);
      }
      /* Chip rows scroll sideways by touch; no scrollbar under them. */
      .sh__filters {
        scrollbar-width: none;
      }
      .sh__filters::-webkit-scrollbar {
        display: none;
      }
      .sh__chip {
        flex: 0 0 auto;
        border: 1px solid var(--cdf-color-border);
        background: var(--cdf-color-surface);
        color: var(--cdf-color-text);
        border-radius: 999px;
        padding: 6px 14px;
        font: inherit;
        font-size: var(--cdf-font-size-sm);
        cursor: pointer;
        min-height: 36px;
      }
      .sh__chip[aria-pressed='true'] {
        background: var(--cdf-color-primary);
        color: var(--cdf-color-on-primary, #fff);
        border-color: transparent;
      }
      .sh__chip:focus-visible {
        outline: 2px solid var(--cdf-color-primary);
        outline-offset: 2px;
      }
      .sh__select select {
        min-height: 36px;
        border-radius: 999px;
        border: 1px solid var(--cdf-color-border);
        background: var(--cdf-color-surface);
        color: var(--cdf-color-text);
        font: inherit;
        font-size: var(--cdf-font-size-sm);
        padding: 4px 12px;
      }
      .sh__select select:focus-visible {
        outline: 2px solid var(--cdf-color-primary);
        outline-offset: 2px;
      }
      .sh__limited {
        border: 1px solid var(--cdf-color-warning);
        border-radius: 14px;
        padding: var(--cdf-space-3);
        margin-bottom: var(--cdf-space-3);
      }
      .sh__limited h2 {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
        margin: 0 0 var(--cdf-space-2);
        font-size: var(--cdf-font-size-md);
      }
      .sh__sr {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip: rect(0 0 0 0);
      }
      .sh__detail {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        gap: 4px;
      }
      .sh__meta {
        font-weight: 600;
      }
      .sh__warn {
        color: var(--cdf-color-warning);
      }
      .sh__actions {
        display: flex;
        flex-wrap: wrap;
        gap: var(--cdf-space-2);
        justify-content: flex-end;
      }
    `,
  ],
})
export class ShopPage {
  private readonly itemsClient = inject(ItemsClient);
  private readonly identityClient = inject(IdentityClient);
  private readonly identityCache = inject(IdentityCacheService);
  private readonly auth = inject(AuthService);
  protected readonly activePet = inject(ActivePetService);
  private readonly gamification = inject(GamificationClient);
  private readonly billing = inject(BillingClient);
  private readonly orchestrator = inject(RewardOrchestrator);
  private readonly sound = inject(SoundService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(AppToastService);
  private readonly telemetry = inject(TelemetryService);
  private readonly i18n = inject(I18nService);
  private readonly guard = new StaleGuard();

  protected readonly slotFilters = SLOT_FILTERS;
  protected readonly rarityFilters = RARITY_FILTERS;
  protected readonly loading = signal(true);
  protected readonly items = signal<ShopItem[]>([]);
  /** GET /me/identity: what I wear now (the try-on base). */
  protected readonly me = signal<MeIdentity | null>(null);
  /** Starts at the app-wide balance, so a failed load never reads 0. */
  protected readonly coins = signal(inject(CoinService).displayed());
  /** Error key when the items could not be loaded and none are showing. */
  protected readonly loadFailed = signal<string | null>(null);
  protected readonly level = signal(1);
  protected readonly isPremium = signal(false);
  protected readonly slot = signal<ItemSlot | null>(null);
  protected readonly affordableOnly = signal(false);
  protected readonly premiumOnly = signal(false);
  protected readonly limitedOnly = signal(false);
  protected readonly category = signal<string | null>(null);
  protected readonly rarity = signal<ItemRarity | null>(null);
  /** Categories seen in any load (filtering keeps the chips stable). */
  private readonly seenCategories = signal<ReadonlyMap<string, string>>(
    new Map(),
  );
  protected readonly categories = computed(() =>
    [...this.seenCategories()]
      .map(([slug, name]) => ({ slug, name }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  );
  protected readonly selected = signal<ShopItem | null>(null);
  protected readonly sheetOpen = signal(false);
  protected readonly buying = signal<'plain' | 'equip' | null>(null);
  protected readonly limited = computed(() =>
    this.items().filter((i) => i.isLimitedDrop),
  );
  protected readonly limitedUi = computed(() =>
    this.limited().map((i) => this.toTile(i)),
  );
  /** What you can buy now comes first; what you already own goes last. */
  protected readonly regularUi = computed(() =>
    this.items()
      .filter((i) => !i.isLimitedDrop)
      .map((item, at) => ({ item, at, rank: shopRank(item) }))
      .sort((a, b) => a.rank - b.rank || a.at - b.at)
      .map(({ item }) => this.toTile(item)),
  );
  /** Try-on: my own portrait with the selected frame/habitat/trick in. */
  protected readonly preview = computed<PortraitIdentity | null>(() => {
    const me = this.me();
    const u = this.auth.user();
    // Before the first prime: the auth id, so the colour default is mine.
    const bundle: CachedIdentity | null =
      this.identityCache.identity() ??
      (u
        ? ({
            userId: u.id,
            displayName: u.displayName,
            fetchedAt: 0,
          } as CachedIdentity)
        : null);
    const equipped: Partial<
      Record<string, { spriteAssetId: string; spriteUrl?: string | null }>
    > = { ...(me?.equipped ?? bundle?.look?.equipped ?? {}) };
    const it = this.selected();
    if (it && isIdentitySlot(it.slot))
      equipped[it.slot] = {
        spriteAssetId: it.spriteAssetId,
        spriteUrl: it.spriteUrl ?? null,
      };
    return ownPortrait(bundle, {
      displayName: me?.displayName,
      pet: this.activePet.pet() ?? me?.pet ?? undefined,
      equipped,
      color: me ? me.color : undefined,
    });
  });
  /** The active pet can't wear a shop accessory when it has its own. */
  protected readonly activeCantWear = computed(() => {
    const pet = this.activePet.pet();
    return !!pet && !petCanWearShopAccessory(pet);
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.guard.cancel());
    const slot = this.route.snapshot.queryParamMap.get('slot');
    if (slot && (SLOT_FILTERS as (string | null)[]).includes(slot))
      this.slot.set(slot as ItemSlot);
    void this.load();
  }

  /** A grid tile: the plain date of a limited drop, or how many pets an accessory fits. */
  private toTile(i: ShopItem): UiShopItem {
    return {
      ...toUiItem(i, { owned: i.owned }),
      note: this.noteFor(i),
    };
  }

  private noteFor(i: ShopItem): string | null {
    if (i.slot === 'PET_ACCESSORY')
      return this.i18n.t('student.shop.fitsPets', {
        n: SHOP_ACCESSORY_WEARERS,
        total: PET_CATALOG.length,
      });
    const until = i.availableUntil ?? (i.isLimitedDrop ? i.dropEndsAt : null);
    if (!until) return null;
    // The window end is exclusive and windows are defined in UTC: show the
    // last inclusive UTC day, the same for every viewer.
    const date = new Intl.DateTimeFormat(this.i18n.currentLocale(), {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    })
      .format(new Date(new Date(until).getTime() - 1))
      // pt-BR abbreviates as "dez.": the sentence adds its own full stop.
      .replace(/\.$/, '');
    return this.i18n.t(
      i.returnsYearly
        ? 'student.shop.returnsYearly'
        : 'student.shop.availableUntil',
      { date },
    );
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    const [, me, summary, mine] = await Promise.allSettled([
      this.loadItems(),
      this.identityClient.get(),
      this.gamification.summary(),
      this.billing.mySubscription(),
    ]);
    if (me.status === 'fulfilled') this.me.set(me.value);
    if (summary.status === 'fulfilled') {
      this.coins.set(summary.value.coins);
      this.level.set(summary.value.level);
    }
    if (mine.status === 'fulfilled')
      this.isPremium.set(mine.value.activePlanIds.length > 0);
    this.loading.set(false);
    this.telemetry.track('shop_view');
  }

  /** Filter-driven loads go through a StaleGuard (latest filter wins). */
  private async loadItems(): Promise<void> {
    const res = await this.guard.run(() =>
      this.itemsClient.shop({
        slot: this.slot() ?? undefined,
        categorySlug: this.category() ?? undefined,
        rarity: this.rarity() ?? undefined,
        affordableOnly: this.affordableOnly() || undefined,
        premiumOnly: this.premiumOnly() || undefined,
      }),
    );
    if (res.stale) return;
    if (res.ok) {
      this.items.set(res.value);
      this.seenCategories.update((m) => {
        const next = new Map(m);
        for (const i of res.value)
          next.set(i.categorySlug, i.categoryName ?? i.categorySlug);
        return next;
      });
      this.loadFailed.set(null);
    } else if (this.items().length === 0) {
      // Nothing to show: an error state, not "nothing here yet".
      this.loadFailed.set(errorMessageKey(res.error));
    } else this.toast.error(res.error);
  }

  protected retry(): void {
    void this.load();
  }

  protected setCategory(slug: string | null): void {
    if (this.category() === slug) return;
    this.category.set(slug);
    void this.loadItems();
  }

  protected setRarity(v: string): void {
    this.rarity.set(
      (RARITY_FILTERS as string[]).includes(v) ? (v as ItemRarity) : null,
    );
    void this.loadItems();
  }

  protected togglePremium(): void {
    this.premiumOnly.update((v) => !v);
    void this.loadItems();
  }

  protected setSlot(s: ItemSlot | null): void {
    if (this.slot() === s) return;
    this.slot.set(s);
    void this.loadItems();
  }

  protected toggleAffordable(): void {
    this.affordableOnly.update((v) => !v);
    void this.loadItems();
  }

  protected open(ui: UiShopItem): void {
    const it = this.items().find((i) => i.id === ui.id) ?? null;
    this.selected.set(it);
    this.sheetOpen.set(!!it);
  }

  protected reasonKey(reason: string): string {
    return REASON_KEYS[reason] ?? 'student.shop.reason.unavailable';
  }

  protected isPetAccessory(it: ShopItem): boolean {
    return it.slot === 'PET_ACCESSORY';
  }

  protected goToPets(): void {
    this.sheetOpen.set(false);
    void this.router.navigate(['/pets']);
  }

  protected openLook(): void {
    this.sheetOpen.set(false);
    void this.router.navigate(['/pets']);
  }

  protected async buy(it: ShopItem, equip: boolean): Promise<void> {
    if (this.buying()) return;
    this.sound.playCue('tap');
    this.buying.set(equip ? 'equip' : 'plain');
    try {
      const res = await this.itemsClient.purchase(it.id, { equip });
      this.sound.playCue('coin');
      // Coin debit: snap the engine counters to the server's balance.
      this.orchestrator.reconcile({ coins: res.coins });
      this.coins.set(res.coins);
      this.telemetry.track('item_purchase', {
        itemId: it.id,
        rarity: it.rarity,
        costCoins: it.costCoins,
        equipOnPurchase: equip,
      });
      if (res.equipped) this.telemetry.track('item_equip', { itemId: it.id });
      this.sheetOpen.set(false);
      // A pet accessory is put on a pet in Meus pets, not on the portrait.
      const action = res.equipped
        ? null
        : this.isPetAccessory(it)
          ? {
              label: 'student.shop.putOnPet',
              handler: () => this.goToPets(),
            }
          : {
              label: 'student.shop.wear',
              handler: () => void this.equip(it),
            };
      this.toast.show({
        message: res.equipped
          ? 'student.shop.boughtAndWearing'
          : 'student.shop.bought',
        kind: 'success',
        params: { name: it.name },
        ...(action ? { action } : {}),
      });
      const [, me] = await Promise.all([
        this.loadItems(),
        this.identityClient.get(),
      ]);
      this.me.set(me);
      if (res.equipped) await this.identityCache.applyLook(me);
    } catch (err) {
      if (err instanceof ProblemDetailsError && err.status === 409) {
        this.toast.show({
          message: 'student.shop.alreadyOwned',
          kind: 'info',
          params: { name: it.name },
        });
        void this.loadItems();
      } else {
        this.toast.error(err);
      }
    } finally {
      this.buying.set(null);
    }
  }

  protected async equip(it: ShopItem): Promise<void> {
    // A pet accessory is put on a pet in Meus pets, not on the portrait.
    if (!isIdentitySlot(it.slot)) {
      this.goToPets();
      return;
    }
    try {
      const me = await this.identityClient.equip(it.slot, it.id);
      this.sound.playCue('toggle');
      this.me.set(me);
      await this.identityCache.applyLook(me);
      this.telemetry.track('item_equip', { itemId: it.id });
      this.sheetOpen.set(false);
      this.toast.show({
        message: 'student.shop.wearing',
        kind: 'success',
        params: { name: it.name },
      });
    } catch (err) {
      this.toast.error(err);
    }
  }
}

/** Buyable (0), not yet (1), owned (2). The server order holds inside each. */
export function shopRank(i: Pick<ShopItem, 'owned' | 'canBuy'>): number {
  return i.owned ? 2 : i.canBuy ? 0 : 1;
}
