import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
} from '@ionic/angular/standalone';
import {
  AppButton,
  AppCard,
  AppSkeleton,
  AvatarBuilder,
  AvatarOptionGrid,
  AvatarRenderer,
  Icon,
  Inventory,
  type AvatarOptionField,
  type AvatarSlot,
  type EquippedMap,
  type ShopItem as UiShopItem,
} from '@codify/ui-ionic';
import {
  ADVENTURER,
  HAIR_COLORS,
  SHIRT_COLORS,
  SKIN_COLORS,
  normalizeAvatarConfig,
  type AvatarConfig,
} from '@codify/ui-core';
import {
  ItemsClient,
  type AvatarResponse,
  type ItemSlot,
  type InventoryItem,
  type PetNameResponse,
  type ShopItem,
} from '@codify/api-client';
import { MotionAndSoundService } from '@codify/gamification-engine';
import { I18nService, TranslatePipe } from '@codify/i18n';
import { DownloadService } from '../offline/download.service.js';
import { NetworkStatusService } from '../offline/network-status.service.js';
import { AppToastService } from '../platform/app-toast.service.js';
import { TelemetryService } from '../telemetry/telemetry.service.js';
import {
  changedSlots,
  equippedMap,
  equippedSprites,
  toUiItem,
} from './shared/avatar.js';
import { OfflineSyncService } from '../offline/offline-sync.service.js';
import { PetNames } from '../components/pet-names.component.js';

/** Look changes are saved 3 s after the last tap (docs/08 §9). */
const LOOK_AUTOSAVE_MS = 3000;

/** i18n names of `SKIN_COLORS`, in order. */
const TONE_NAMES = [
  'porcelain',
  'fair',
  'light',
  'tan',
  'olive',
  'brown',
  'dark',
  'deep',
];

interface LookSection {
  field: AvatarOptionField;
  title: string;
  options: readonly string[];
  /** Accessible name of one option. */
  optionLabel: (t: Translate, value: string, i: number) => string;
}

type Translate = (key: string, params?: Record<string, unknown>) => string;

/** Styles are numbered in display order ("Hair 3"); `none` is "None". */
function numbered(title: string, options: readonly string[]) {
  const styles = options.filter((o) => o !== 'none');
  return (t: Translate, value: string): string =>
    value === 'none'
      ? t('student.avatar.none')
      : t('student.avatar.option', {
          field: t(title),
          n: styles.indexOf(value) + 1,
        });
}

/** The dressing-room look sections, in display order (spec §8). */
const LOOK_SECTIONS: readonly LookSection[] = [
  {
    field: 'skinColor',
    title: 'student.avatar.sections.skin',
    options: SKIN_COLORS,
    optionLabel: (t, _, i) => t(`student.avatar.tones.${TONE_NAMES[i]}`),
  },
  {
    field: 'hair',
    title: 'student.avatar.sections.hair',
    options: ADVENTURER.hair,
    optionLabel: numbered('student.avatar.sections.hair', ADVENTURER.hair),
  },
  {
    field: 'hairColor',
    title: 'student.avatar.sections.hairColor',
    options: HAIR_COLORS,
    optionLabel: (t, _, i) => t(`student.avatar.hairColors.c${i}`),
  },
  ...(['eyes', 'eyebrows', 'mouth', 'glasses', 'earrings'] as const).map(
    (field): LookSection => ({
      field,
      title: `student.avatar.sections.${field}`,
      options: ADVENTURER[field],
      optionLabel: numbered(
        `student.avatar.sections.${field}`,
        ADVENTURER[field],
      ),
    }),
  ),
  {
    field: 'features',
    title: 'student.avatar.sections.features',
    options: ADVENTURER.features,
    optionLabel: (t, v) => t(`student.avatar.featureNames.${v}`),
  },
  {
    field: 'shirtColor',
    title: 'student.avatar.sections.shirt',
    options: SHIRT_COLORS,
    optionLabel: (t, _, i) => t(`student.avatar.shirtColors.c${i}`),
  },
];

/**
 * Dressing room (docs/08 §9–10): `AvatarBuilder` (every slot browsable,
 * live preview, 3 s auto-save + Save, Random, "Browse shop for [slot]"),
 * the free Adventurer base look (skin, hair + colour, eyes, eyebrows,
 * mouth, glasses, earrings, details, shirt colour — option grids, also
 * auto-saved, plus "Shuffle look"), pet naming, the grouped
 * `Inventory` with rarity filter / search / bulk equip, and try-on of a
 * shop item (`?tryOn=<itemId>`). Renders from the offline asset cache when
 * there's no connection (editing needs one).
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    AppButton,
    AppCard,
    AppSkeleton,
    AvatarBuilder,
    AvatarOptionGrid,
    AvatarRenderer,
    Icon,
    Inventory,
    PetNames,
    TranslatePipe,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ 'student.avatar.title' | translate }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <div class="av">
        @if (loading()) {
          <cdf-app-skeleton shape="rect" [height]="280" />
        } @else {
          @if (!online()) {
            <p class="av__muted" role="status">
              <cdf-icon name="cloud-offline" size="xs" />
              {{ 'student.avatar.offline' | translate }}
            </p>
          }

          @if (tryOn(); as t) {
            <cdf-app-card
              padding="normal"
              class="av__tryon"
              data-testid="try-on-panel"
            >
              <div class="av__tryon-row">
                <cdf-avatar-renderer
                  [config]="look()"
                  [equipped]="tryOnSprites()"
                  [size]="140"
                />
                <div>
                  <h2>
                    {{
                      'student.avatar.tryingOn' | translate: { name: t.name }
                    }}
                  </h2>
                  <p class="av__muted">
                    {{ 'student.avatar.tryOnHint' | translate }}
                  </p>
                  <div class="av__actions">
                    <cdf-app-button
                      kind="primary"
                      size="sm"
                      [routerLink]="['/shop']"
                      data-testid="try-on-shop"
                    >
                      {{ 'student.avatar.backToShop' | translate }}
                    </cdf-app-button>
                    <cdf-app-button
                      kind="ghost"
                      size="sm"
                      (buttonClick)="clearTryOn()"
                    >
                      {{ 'student.avatar.stopTryOn' | translate }}
                    </cdf-app-button>
                  </div>
                </div>
              </div>
            </cdf-app-card>
          }

          <section aria-labelledby="av-builder">
            <h2 id="av-builder" class="av__sr">
              {{ 'student.avatar.builderTitle' | translate }}
            </h2>
            <cdf-avatar-builder
              data-testid="avatar-builder"
              [items]="owned()"
              [equipped]="equipped()"
              [config]="look()"
              [saving]="saving()"
              [randomizing]="randomizing()"
              [animate]="!reducedMotion()"
              [autosaveMs]="3000"
              (save)="save($event)"
              (randomize)="randomize()"
              (browseShop)="browseShop($event)"
            />
          </section>

          <section
            aria-labelledby="av-look"
            class="av__section"
            data-testid="look-editor"
          >
            <div class="av__head">
              <h2 id="av-look">{{ 'student.avatar.look' | translate }}</h2>
              <span class="av__muted" role="status" aria-live="polite">
                @if (lookSaving()) {
                  {{ 'student.avatar.lookSaving' | translate }}
                } @else if (lookDirty()) {
                  {{ 'student.avatar.lookPending' | translate }}
                }
              </span>
              <cdf-app-button
                kind="ghost"
                size="sm"
                [disabled]="!online() || lookSaving()"
                [loading]="lookShuffling()"
                (buttonClick)="shuffleLook()"
                data-testid="look-shuffle"
              >
                <cdf-icon name="sparkles" size="xs" />
                {{ 'student.avatar.shuffleLook' | translate }}
              </cdf-app-button>
            </div>

            <div class="av__look">
              @for (s of lookSections; track s.field) {
                <div class="av__look-field">
                  <h3 [id]="'av-look-' + s.field">
                    {{ s.title | translate }}
                  </h3>
                  @if (hiddenByItem()[s.field]) {
                    <!-- spec §8a: the shop item replaces the base option. -->
                    <p
                      class="av__hint"
                      [attr.data-testid]="'look-hidden-' + s.field"
                    >
                      {{ 'student.avatar.lookHidden.' + s.field | translate }}
                    </p>
                  }
                  <cdf-avatar-option-grid
                    [config]="look()"
                    [field]="s.field"
                    [options]="s.options"
                    [labels]="lookLabels()[s.field] ?? null"
                    [label]="s.title | translate"
                    (pick)="setLook($event)"
                  />
                </div>
              }
            </div>
          </section>

          <cdf-pet-names
            class="av__section"
            [inventory]="inventory()"
            [disabled]="!online()"
            (renamed)="onPetRenamed($event)"
          />

          <section aria-labelledby="av-inventory" class="av__section">
            <div class="av__head">
              <h2 id="av-inventory">
                {{ 'student.avatar.inventory' | translate }}
              </h2>
              <a routerLink="/shop" class="av__link">{{
                'student.avatar.browseShop' | translate
              }}</a>
            </div>
            <cdf-inventory
              data-testid="inventory"
              [items]="owned()"
              [busyId]="busyId()"
              [bulk]="true"
              (equip)="equipOne($event, true)"
              (unequip)="equipOne($event, false)"
              (bulkEquip)="bulkEquip($event)"
            />
          </section>
        }
      </div>
    </ion-content>
  `,
  styles: [
    `
      .av {
        max-width: 1024px;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: var(--cdf-space-4);
      }
      h2 {
        margin: 0 0 var(--cdf-space-2);
        font-size: var(--cdf-font-size-md);
      }
      h3 {
        margin: var(--cdf-space-3) 0 var(--cdf-space-1);
        font-size: var(--cdf-font-size-sm);
        color: var(--cdf-color-text-muted);
      }
      .av__sr {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip: rect(0 0 0 0);
      }
      .av__muted {
        color: var(--cdf-color-text-muted);
        font-size: var(--cdf-font-size-sm);
        display: inline-flex;
        gap: 4px;
        align-items: center;
      }
      .av__tryon-row {
        display: flex;
        gap: var(--cdf-space-3);
        align-items: center;
        flex-wrap: wrap;
      }
      .av__actions {
        display: flex;
        gap: var(--cdf-space-2);
        flex-wrap: wrap;
      }
      .av__head {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: var(--cdf-space-2);
        flex-wrap: wrap;
      }
      .av__link {
        color: var(--cdf-color-primary);
        font-weight: 600;
        font-size: var(--cdf-font-size-sm);
      }
      .av__hint {
        margin: 0 0 var(--cdf-space-1);
        color: var(--cdf-color-text-muted);
        font-size: var(--cdf-font-size-sm);
      }
      .av__look {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: var(--cdf-space-1) var(--cdf-space-4);
      }
      @media (min-width: 768px) {
        .av__look {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
    `,
  ],
})
export class AvatarPage {
  private readonly items = inject(ItemsClient);
  /** Offline edits queue here and sync last-write-wins (docs/16 §3, §8). */
  private readonly offline = inject(OfflineSyncService);
  private readonly downloads = inject(DownloadService);
  private readonly network = inject(NetworkStatusService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(AppToastService);
  private readonly telemetry = inject(TelemetryService);
  protected readonly reducedMotion = inject(MotionAndSoundService)
    .reducedMotion;

  private readonly i18n = inject(I18nService);

  protected readonly lookSections = LOOK_SECTIONS;
  /** Accessible option names per look field, in the current locale. */
  protected readonly lookLabels = computed(() => {
    this.i18n.currentLocale();
    const t: Translate = (key, params) => this.i18n.t(key, params);
    const out: Partial<Record<AvatarOptionField, string[]>> = {};
    for (const s of LOOK_SECTIONS)
      out[s.field] = s.options.map((v, i) => s.optionLabel(t, v, i));
    return out;
  });
  protected readonly online = this.network.online;
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly randomizing = signal(false);
  protected readonly busyId = signal<string | null>(null);
  protected readonly avatar = signal<AvatarResponse | null>(null);
  protected readonly inventory = signal<InventoryItem[]>([]);
  protected readonly tryOn = signal<ShopItem | null>(null);
  /** Unsaved look edits (auto-saved after 3 s). */
  private readonly lookDraft = signal<Partial<AvatarConfig>>({});
  protected readonly lookSaving = signal(false);
  protected readonly lookShuffling = signal(false);
  private lookTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly owned = computed<UiShopItem[]>(() =>
    this.inventory().map((i) =>
      toUiItem(i.item, { owned: true, equipped: i.equipped }),
    ),
  );
  protected readonly equipped = computed<EquippedMap>(() =>
    equippedMap(this.avatar()),
  );
  protected readonly look = computed<AvatarConfig>(() => ({
    ...normalizeAvatarConfig(this.avatar()?.config ?? null),
    ...this.lookDraft(),
  }));
  /**
   * Base look fields an equipped shop item replaces (spec §8a): picking a
   * base hair / glasses changes nothing visible until it is unequipped.
   */
  protected readonly hiddenByItem = computed<
    Partial<Record<AvatarOptionField, boolean>>
  >(() => {
    const eq = this.equipped();
    return { hair: !!eq.HAIR, glasses: !!eq.GLASSES };
  });
  protected readonly lookDirty = computed(
    () => Object.keys(this.lookDraft()).length > 0,
  );
  protected readonly tryOnSprites = computed(() =>
    equippedSprites(this.avatar(), this.tryOn()),
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      if (this.lookTimer) {
        clearTimeout(this.lookTimer);
        void this.flushLook();
      }
    });
    void this.load();
  }

  /**
   * Offline equip: queue the slot changes and apply them to the local
   * avatar from the owned inventory, so the dressing room shows them now.
   */
  private async queueEquips(
    changes: { slot: ItemSlot; itemId: string | null }[],
  ): Promise<void> {
    if (changes.length === 0) return;
    try {
      await this.offline.queueAvatarEquip(changes);
    } catch (err) {
      this.toast.error(err);
      return;
    }
    const owned = new Map(this.inventory().map((i) => [i.item.id, i.item]));
    this.avatar.update((a) => {
      if (!a) return a;
      const equipped = { ...a.equipped };
      for (const c of changes) {
        const item = c.itemId ? owned.get(c.itemId) : undefined;
        if (!item) {
          delete equipped[c.slot];
          continue;
        }
        equipped[c.slot] = {
          itemId: item.id,
          slug: item.slug,
          name: item.name,
          slot: item.slot,
          rarity: item.rarity,
          spriteAssetId: item.spriteAssetId,
          spriteUrl: item.spriteUrl ?? null,
        };
      }
      return { ...a, equipped };
    });
    this.inventory.update((list) =>
      list.map((i) => {
        const c = changes.find((ch) => ch.slot === i.item.slot);
        return c ? { ...i, equipped: c.itemId === i.item.id } : i;
      }),
    );
    this.toast.show({ message: 'student.avatar.savedOffline', kind: 'info' });
  }

  private setAvatar(av: AvatarResponse): void {
    this.avatar.set(av);
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    if (!this.network.online()) {
      await this.loadFromCache();
      this.loading.set(false);
      return;
    }
    try {
      const [av, inv] = await Promise.all([
        this.items.avatar(),
        this.items.inventory(),
      ]);
      this.setAvatar(av);
      this.inventory.set(inv);
      void this.downloads.prefetchAssets({ avatar: av, inventory: inv });
      await this.loadTryOn();
    } catch (err) {
      if (!(await this.loadFromCache())) this.toast.error(err);
    } finally {
      this.loading.set(false);
    }
  }

  private async loadFromCache(): Promise<boolean> {
    const cached = await this.downloads.getCachedAssets().catch(() => null);
    if (!cached) return false;
    this.setAvatar(cached.avatar as AvatarResponse);
    this.inventory.set((cached.inventory as InventoryItem[]) ?? []);
    return true;
  }

  /** `?tryOn=<itemId>` from the shop: preview without buying. */
  private async loadTryOn(): Promise<void> {
    const id = this.route.snapshot.queryParamMap.get('tryOn');
    if (!id) return;
    try {
      const shop = await this.items.shop();
      this.tryOn.set(shop.find((i) => i.id === id) ?? null);
    } catch (err) {
      this.toast.error(err);
    }
  }

  protected clearTryOn(): void {
    this.tryOn.set(null);
    void this.router.navigate([], { queryParams: {}, replaceUrl: true });
  }

  protected browseShop(slot: AvatarSlot): void {
    void this.router.navigate(['/shop'], { queryParams: { slot } });
  }

  /** AvatarBuilder save / auto-save: apply every changed slot. */
  protected async save(next: EquippedMap): Promise<void> {
    const changes = changedSlots(this.equipped(), next);
    if (changes.length === 0 || this.saving()) return;
    if (!this.online()) {
      await this.queueEquips(changes);
      return;
    }
    this.saving.set(true);
    try {
      for (const c of changes) {
        this.setAvatar(await this.items.equip(c.slot, c.itemId));
        if (c.itemId) this.telemetry.track('item_equip', { itemId: c.itemId });
      }
      await this.refreshInventory();
      this.toast.show({ message: 'student.avatar.saved', kind: 'success' });
    } catch (err) {
      this.toast.error(err);
      await this.refreshInventory();
    } finally {
      this.saving.set(false);
    }
  }

  /** "Random": the server shuffles equipment from the owned set. */
  protected async randomize(): Promise<void> {
    if (!this.online() || this.randomizing()) return;
    this.randomizing.set(true);
    try {
      this.setAvatar(await this.items.randomize());
      this.telemetry.track('avatar_randomize');
      await this.refreshInventory();
    } catch (err) {
      this.toast.error(err);
    } finally {
      this.randomizing.set(false);
    }
  }

  /**
   * "Shuffle look": the server picks a random base look (keeping the skin
   * tone) and leaves equipment alone (`lookOnly`). Pending look edits are
   * dropped, the shuffle replaces them.
   */
  protected async shuffleLook(): Promise<void> {
    if (!this.online() || this.lookShuffling() || this.lookSaving()) return;
    if (this.lookTimer) clearTimeout(this.lookTimer);
    this.lookTimer = null;
    this.lookDraft.set({});
    this.lookShuffling.set(true);
    try {
      this.setAvatar(
        await this.items.randomize({ look: true, lookOnly: true }),
      );
      this.telemetry.track('avatar_randomize');
    } catch (err) {
      this.toast.error(err);
    } finally {
      this.lookShuffling.set(false);
    }
  }

  protected async equipOne(item: UiShopItem, on: boolean): Promise<void> {
    if (!this.online()) {
      await this.queueEquips([
        { slot: item.slot as ItemSlot, itemId: on ? item.id : null },
      ]);
      return;
    }
    this.busyId.set(item.id);
    try {
      this.setAvatar(await this.items.equip(item.slot, on ? item.id : null));
      if (on) this.telemetry.track('item_equip', { itemId: item.id });
      await this.refreshInventory();
    } catch (err) {
      this.toast.error(err);
    } finally {
      this.busyId.set(null);
    }
  }

  /** Inventory multi-select: one item per slot, applied in turn. */
  protected async bulkEquip(chosen: UiShopItem[]): Promise<void> {
    if (!this.online()) {
      await this.queueEquips(
        chosen.map((it) => ({ slot: it.slot as ItemSlot, itemId: it.id })),
      );
      return;
    }
    this.saving.set(true);
    try {
      for (const it of chosen) {
        this.setAvatar(await this.items.equip(it.slot, it.id));
        this.telemetry.track('item_equip', { itemId: it.id });
      }
      await this.refreshInventory();
      this.toast.show({
        message: 'student.avatar.bulkEquipped',
        kind: 'success',
        params: { count: chosen.length },
      });
    } catch (err) {
      this.toast.error(err);
      await this.refreshInventory();
    } finally {
      this.saving.set(false);
    }
  }

  /** Base-look edit: preview now, save 3 s after the last change. */
  protected setLook(patch: Partial<AvatarConfig>): void {
    this.lookDraft.update((d) => ({ ...d, ...patch }));
    if (this.lookTimer) clearTimeout(this.lookTimer);
    this.lookTimer = setTimeout(() => {
      this.lookTimer = null;
      void this.flushLook();
    }, LOOK_AUTOSAVE_MS);
  }

  private async flushLook(): Promise<void> {
    const patch = this.lookDraft();
    if (Object.keys(patch).length === 0) return;
    if (!this.online()) {
      // Queue the patch (merged with earlier offline edits) and show it now.
      try {
        await this.offline.queueAvatarConfig(patch);
        this.avatar.update((a) =>
          a ? { ...a, config: { ...(a.config ?? {}), ...patch } } : a,
        );
        this.lookDraft.set({});
        this.toast.show({
          message: 'student.avatar.savedOffline',
          kind: 'info',
        });
      } catch (err) {
        this.toast.error(err);
      }
      return;
    }
    this.lookSaving.set(true);
    try {
      this.setAvatar(await this.items.saveConfig(patch));
      // Keep edits made while the save was in flight.
      this.lookDraft.update((d) => {
        const rest = { ...d };
        for (const [k, v] of Object.entries(patch))
          if (rest[k as keyof AvatarConfig] === v)
            delete rest[k as keyof AvatarConfig];
        return rest;
      });
    } catch (err) {
      this.lookDraft.set({});
      this.toast.error(err);
    } finally {
      this.lookSaving.set(false);
    }
  }

  /** A pet was (re)named: keep the avatar and the inventory row in step. */
  protected onPetRenamed(res: PetNameResponse): void {
    this.setAvatar(res.avatar);
    this.inventory.update((list) =>
      list.map((i) =>
        i.item.id === res.itemId ? { ...i, nickname: res.nickname } : i,
      ),
    );
  }

  private async refreshInventory(): Promise<void> {
    try {
      this.inventory.set(await this.items.inventory());
    } catch (err) {
      this.toast.error(err);
    }
  }
}
