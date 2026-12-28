import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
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
  CoinBadge,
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
import { CapabilityService } from '../platform/capability.service.js';
import { OfflineGate } from '../platform/offline-gate.component.js';
import { TelemetryService } from '../telemetry/telemetry.service.js';
import { ActivePetService } from '../pets/active-pet.service.js';
import { saleEndNote, toUiItem, withinReach } from './shared/shop-items.js';
import { SavingsProgress } from './shared/savings-progress.component.js';
import {
  MutationTracker,
  staleOnReentry,
} from '../platform/mutation-tracker.js';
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
 * "Within reach" comes first (three cheapest a learner could get with coins),
 * and one item can be saved for (docs/08 §7).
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
    CoinBadge,
    CoinCounter,
    SavingsProgress,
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
              @if (reach().length > 0) {
                <section
                  class="sh__reach"
                  aria-labelledby="sh-reach"
                  data-testid="within-reach"
                >
                  <h2 id="sh-reach">
                    {{ 'student.savings.withinReach' | translate }}
                  </h2>
                  <ul>
                    @for (i of reach(); track i.id) {
                      <li>
                        <button type="button" (click)="show(i)">
                          <cdf-item-sprite
                            [token]="i.spriteAssetId"
                            [url]="i.spriteUrl"
                            [rarity]="i.rarity"
                            [size]="48"
                          />
                          <span>{{ i.name }}</span>
                          <cdf-coin-badge [value]="i.costCoins" size="sm" />
                        </button>
                      </li>
                    }
                  </ul>
                </section>
              }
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
                    [rowHeight]="256"
                    [height]="272"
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
            @if (!it.canBuy && !it.owned && goalId() !== it.id) {
              <p class="sh__warn" role="note">
                {{
                  reasonKey(it.reason) | translate: { level: it.requiredLevel }
                }}
              </p>
            }
            <div aria-live="polite">
              @if (goalId() === it.id && !it.owned) {
                <div class="sh__goal" data-testid="sheet-goal">
                  <cdf-savings-progress
                    [coins]="coins()"
                    [cost]="it.costCoins"
                  />
                  @if (!it.canBuy) {
                    <p class="sh__muted">
                      {{ 'student.savings.onToday' | translate }}
                    </p>
                  }
                </div>
              }
            </div>
          </div>
          <div sheetFooter class="sh__actions">
            @if (canSave(it)) {
              <cdf-app-button
                [kind]="goalId() === it.id ? 'ghost' : 'primary'"
                [loading]="pinning()"
                (buttonClick)="toggleGoal(it)"
                data-testid="save-for"
              >
                {{
                  (goalId() === it.id
                    ? 'student.savings.stop'
                    : 'student.savings.start'
                  ) | translate
                }}
              </cdf-app-button>
            }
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
                @if (it.reason !== 'insufficient_coins') {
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
      .sh__reach {
        margin-bottom: var(--cdf-space-3);
      }
      .sh__reach h2 {
        margin: 0 0 var(--cdf-space-2);
        font-size: var(--cdf-font-size-md);
      }
      .sh__reach ul {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: var(--cdf-space-2);
        max-width: 640px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .sh__reach button {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        width: 100%;
        height: 100%;
        padding: var(--cdf-space-2);
        border: 1px solid var(--cdf-color-border);
        border-radius: var(--cdf-radius-lg);
        background: var(--cdf-color-surface);
        color: inherit;
        font: inherit;
        font-size: var(--cdf-font-size-sm);
        cursor: pointer;
      }
      .sh__reach button:focus-visible {
        outline: 2px solid var(--cdf-color-primary);
        outline-offset: 2px;
      }
      .sh__reach cdf-coin-badge {
        margin-top: auto;
      }
      .sh__goal {
        width: 100%;
        max-width: 320px;
      }
      .sh__goal p {
        margin: 4px 0 0;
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
  private readonly picked = signal<ShopItem | null>(null);
  /** The open item, as fresh as the grid. */
  protected readonly selected = computed(() => {
    const it = this.picked();
    return it && (this.items().find((i) => i.id === it.id) ?? it);
  });
  protected readonly sheetOpen = signal(false);
  protected readonly buying = signal<'plain' | 'equip' | null>(null);
  protected readonly limited = computed(() =>
    this.items().filter((i) => i.isLimitedDrop),
  );
  protected readonly limitedUi = computed(() =>
    this.limited().map((i) => this.toTile(i)),
  );
  /** Something realistic first, on the unfiltered shop only. */
  protected readonly reach = computed(() =>
    this.filtering() ? [] : withinReach(this.items()),
  );
  private readonly filtering = computed(
    () =>
      !!this.slot() ||
      !!this.category() ||
      !!this.rarity() ||
      this.affordableOnly() ||
      this.premiumOnly() ||
      this.limitedOnly(),
  );
  /** The item being saved for (docs/08 §7). */
  protected readonly goalId = signal<string | null>(null);
  protected readonly pinning = signal(false);
  private readonly mutations = inject(MutationTracker);
  private readonly wrote = staleOnReentry(this.mutations);
  private readonly caps = inject(CapabilityService);
  private readonly cdr = inject(ChangeDetectorRef);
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

  /**
   * Kept mounted: coins earned in a lesson since change what is in reach. A
   * tap on the goal in Today asks again too: another device may have moved it.
   */
  ionViewWillEnter(): void {
    const wrote = this.wrote();
    if (wrote || (this.linkedId() && !this.loading())) void this.load();
  }

  /**
   * Back with an item open: its sheet lives on the body, and Ionic stops
   * updating a page it hides, so close it now.
   */
  ionViewWillLeave(): void {
    if (!this.sheetOpen()) return;
    this.sheetOpen.set(false);
    this.cdr.detectChanges();
  }

  private linkedId(): string | null {
    return this.router.parseUrl(this.router.url).queryParamMap.get('item');
  }

  /** `?item=` (from the goal on Today) opens that item, once, when online. */
  private openLinked(): void {
    const id = this.linkedId();
    if (!id || !this.caps.available('shop')()) return;
    const it = this.items().find((i) => i.id === id);
    if (!it && this.filtering()) {
      // Hidden by filters left from the last visit.
      this.slot.set(null);
      this.category.set(null);
      this.rarity.set(null);
      this.affordableOnly.set(false);
      this.premiumOnly.set(false);
      this.limitedOnly.set(false);
      void this.loadItems().then((ok) => ok && this.openLinked());
      return;
    }
    void this.router.navigate(['/shop'], { replaceUrl: true });
    if (it) this.show(it);
    else
      this.toast.show({
        message: 'student.shop.reason.unavailable',
        kind: 'info',
      });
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
    return saleEndNote(this.i18n, {
      availableUntil:
        i.availableUntil ?? (i.isLimitedDrop ? i.dropEndsAt : null),
      returnsYearly: i.returnsYearly,
    });
  }

  private async load(): Promise<void> {
    // A quiet refresh keeps the grid (and its scroll) on screen.
    this.loading.set(this.items().length === 0);
    const writes = this.mutations.count;
    const [items, me, summary, mine] = await Promise.allSettled([
      this.loadItems(),
      this.identityClient.get(),
      this.gamification.summary(),
      this.billing.mySubscription(),
    ]);
    if (me.status === 'fulfilled') this.me.set(me.value);
    if (summary.status === 'fulfilled') {
      this.level.set(summary.value.level);
      // Bought or pinned meanwhile: what is on screen is newer.
      if (writes === this.mutations.count) {
        this.coins.set(summary.value.coins);
        this.goalId.set(summary.value.savingsGoal?.itemId ?? null);
      }
    }
    if (mine.status === 'fulfilled')
      this.isPremium.set(mine.value.activePlanIds.length > 0);
    this.loading.set(false);
    this.telemetry.track('shop_view');
    if (items.status === 'fulfilled' && items.value) this.openLinked();
  }

  /** Filter-driven loads go through a StaleGuard (latest filter wins). */
  private async loadItems(): Promise<boolean> {
    const res = await this.guard.run(() =>
      this.itemsClient.shop({
        slot: this.slot() ?? undefined,
        categorySlug: this.category() ?? undefined,
        rarity: this.rarity() ?? undefined,
        affordableOnly: this.affordableOnly() || undefined,
        premiumOnly: this.premiumOnly() || undefined,
      }),
    );
    if (res.stale) return false;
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
    return res.ok;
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
    const it = this.items().find((i) => i.id === ui.id);
    if (it) this.show(it);
  }

  protected show(it: ShopItem): void {
    this.picked.set(it);
    this.sheetOpen.set(true);
  }

  /** Only coins are missing, or it is the goal already. */
  protected canSave(it: ShopItem): boolean {
    return (
      !it.owned &&
      (it.reason === 'insufficient_coins' || this.goalId() === it.id)
    );
  }

  /** Save for this item instead of the one before, or stop saving. */
  protected async toggleGoal(it: ShopItem): Promise<void> {
    if (this.pinning()) return;
    this.pinning.set(true);
    try {
      if (this.goalId() === it.id) {
        await this.itemsClient.clearGoal(it.id);
        this.goalId.set(null);
      } else {
        await this.itemsClient.setGoal(it.id);
        this.goalId.set(it.id);
      }
    } catch (err) {
      this.toast.error(err);
    } finally {
      this.pinning.set(false);
    }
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
      if (this.goalId() === it.id) this.goalId.set(null);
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
