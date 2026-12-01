import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';
import { AuthService } from '@codify/auth';
import {
  ItemsClient,
  PetsClient,
  type PetCatalog,
  type PetView,
  type PetsOverview,
} from '@codify/api-client';
import { PetComponent } from '@codify/avatar-art';
import type { PetLocale } from '@codify/domain';
import { I18nService, TranslatePipe } from '@codify/i18n';
import {
  AppButton,
  AppProgressBar,
  AppSkeleton,
  EmptyState,
  ErrorState,
  Icon,
} from '@codify/ui-ionic';
import { CachedDataChip } from '../../offline/cached-data-chip.component.js';
import { NetworkStatusService } from '../../offline/network-status.service.js';
import {
  saveResponse,
  withResponseCache,
} from '../../offline/response-cache.js';
import {
  AppToastService,
  errorMessageKey,
} from '../../platform/app-toast.service.js';
import { ActivePetService } from '../../pets/active-pet.service.js';
import { CodexGrid } from './codex-grid.component.js';
import { NestPanel } from './nest-panel.component.js';
import { PetCard, type PetAccessoryChoice } from './pet-card.component.js';
import { PetRarityChip, petChipKind } from './pet-rarity-chip.component.js';

export type PetsTab = 'mine' | 'codex' | 'nest';
const TABS: readonly PetsTab[] = ['mine', 'codex', 'nest'];
const NAME_MAX = 30;

/** Progress (0–100) through the current growth stage; adult is full. */
export function stageProgress(
  pet: Pick<PetView, 'xp' | 'stage'>,
  stageXp: { teen: number; adult: number },
): { pct: number; toNext: number | null } {
  if (pet.stage === 'adult') return { pct: 100, toNext: null };
  const [from, to] =
    pet.stage === 'baby' ? [0, stageXp.teen] : [stageXp.teen, stageXp.adult];
  const span = Math.max(1, to - from);
  const done = Math.min(span, Math.max(0, pet.xp - from));
  return { pct: Math.round((done / span) * 100), toNext: span - done };
}

/**
 * Pets (spec §7.6): "Meus pets" (the active pet hero with an inline
 * nickname editor, stage and XP bar, and the owned pets with "Usar este"),
 * the Códex, and the Ninho tab (wallet, nests and adoption). The
 * collection is cached for offline viewing; renaming and choosing the
 * active pet are online-only.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    AppButton,
    AppProgressBar,
    AppSkeleton,
    EmptyState,
    ErrorState,
    Icon,
    CachedDataChip,
    PetComponent,
    PetCard,
    PetRarityChip,
    CodexGrid,
    NestPanel,
    TranslatePipe,
  ],
  templateUrl: './pets.page.html',
  styleUrl: './pets.page.scss',
})
export class PetsPage {
  private readonly pets = inject(PetsClient);
  private readonly items = inject(ItemsClient);
  private readonly auth = inject(AuthService);
  private readonly network = inject(NetworkStatusService);
  private readonly toast = inject(AppToastService);
  private readonly i18n = inject(I18nService);
  private readonly activePet = inject(ActivePetService);

  protected readonly tabs = TABS;
  protected readonly nameMax = NAME_MAX;
  readonly tab = signal<PetsTab>('mine');
  /** The Códex stays mounted once opened (no rebuild on tab switches). */
  protected readonly codexVisited = signal(false);

  protected readonly online = this.network.online;
  protected readonly locale = computed<PetLocale>(() =>
    this.i18n.currentLocale(),
  );

  protected readonly loading = signal(true);
  protected readonly errorKey = signal<string | null>(null);
  /** Epoch ms of the cached collection shown offline, or null. */
  protected readonly fromCache = signal<number | null>(null);
  protected readonly overview = signal<PetsOverview | null>(null);
  protected readonly catalog = signal<PetCatalog | null>(null);

  /** Key of the pet being made active. */
  protected readonly settingKey = signal<string | null>(null);
  /** Nickname draft while editing; null = not editing. */
  protected readonly draft = signal<string | null>(null);
  protected readonly savingName = signal(false);
  /** Key of the pet whose accessory is changing. */
  protected readonly dressingKey = signal<string | null>(null);
  /** Owned pet accessories (PET_ACCESSORY items) the pets can wear. */
  protected readonly accessories = signal<PetAccessoryChoice[]>([]);
  /** A pet change (active, name, accessory) is in flight: one at a time. */
  protected readonly petBusy = computed(
    () => !!this.settingKey() || this.savingName() || !!this.dressingKey(),
  );

  protected readonly active = computed(() => this.overview()?.active ?? null);
  protected readonly owned = computed(() => this.overview()?.owned ?? []);
  protected readonly heroName = computed(() => {
    const p = this.active();
    return p ? (p.nickname ?? p.names[this.locale()]) : '';
  });
  protected readonly heroChip = computed(() => {
    const p = this.active();
    return p ? petChipKind(p) : 'COMMON';
  });
  protected readonly growth = computed(() => {
    const o = this.overview();
    return o?.active ? stageProgress(o.active, o.stageXp) : null;
  });
  protected readonly nicknames = computed(() =>
    Object.fromEntries(
      this.owned()
        .filter((p) => p.nickname)
        .map((p) => [p.key, p.nickname as string]),
    ),
  );

  constructor() {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.errorKey.set(null);
    const userId = this.auth.user()?.id;
    const online = this.network.online();
    try {
      const [o, c] = await Promise.all([
        withResponseCache(userId, 'pets.overview', online, () =>
          this.pets.overview(),
        ),
        withResponseCache(userId, 'pets.catalog', online, () =>
          this.pets.catalog(),
        ),
      ]);
      this.overview.set(o.value);
      this.catalog.set(c.value);
      this.fromCache.set(o.fromCache ?? c.fromCache);
    } catch (err) {
      this.errorKey.set(errorMessageKey(err));
    } finally {
      this.loading.set(false);
    }
    void this.loadAccessories(userId, online);
  }

  /** The owned pet accessories (GET /inventory, cached for offline). */
  private async loadAccessories(
    userId: string | undefined,
    online: boolean,
  ): Promise<void> {
    try {
      const { value } = await withResponseCache(
        userId,
        'pets.accessories',
        online,
        async () =>
          (await this.items.inventory())
            .filter((i) => i.item.slot === 'PET_ACCESSORY')
            .map(
              (i): PetAccessoryChoice => ({
                id: i.item.id,
                name: i.item.name,
                token: i.item.spriteAssetId,
              }),
            ),
      );
      this.accessories.set(value);
    } catch {
      /* none available: keep what is shown (empty at first) */
    }
  }

  private entered = false;

  /**
   * Back on Pets (Ionic keeps the page alive): reload the collection and the
   * owned accessories, e.g. one just bought in the shop. The first entry is
   * covered by the constructor's `load()`.
   */
  ionViewWillEnter(): void {
    if (this.entered) void this.reload();
    this.entered = true;
  }

  /** The nest on screen lost a race (adopted elsewhere): re-read GET /pets. */
  protected onNestStale(): void {
    void this.reload();
  }

  /** Quiet refresh (no skeleton); skipped offline or mid pet change. */
  private async reload(): Promise<void> {
    if (!this.network.online() || this.petBusy()) return;
    const userId = this.auth.user()?.id;
    try {
      const o = await this.pets.overview();
      // A pet change started meanwhile owns the state: keep its result.
      if (!this.petBusy()) {
        this.overview.set(o);
        this.fromCache.set(null);
        saveResponse(userId, 'pets.overview', o);
      }
    } catch {
      /* keep what is shown */
    }
    await this.loadAccessories(userId, true);
  }

  protected selectTab(tab: PetsTab): void {
    this.tab.set(tab);
    if (tab === 'codex') this.codexVisited.set(true);
  }

  /** Roving focus between the tabs (WAI-ARIA tabs pattern). */
  protected onTabKey(ev: KeyboardEvent): void {
    const i = TABS.indexOf(this.tab());
    const next =
      ev.key === 'ArrowRight'
        ? (i + 1) % TABS.length
        : ev.key === 'ArrowLeft'
          ? (i - 1 + TABS.length) % TABS.length
          : ev.key === 'Home'
            ? 0
            : ev.key === 'End'
              ? TABS.length - 1
              : -1;
    if (next < 0) return;
    ev.preventDefault();
    this.selectTab(TABS[next]);
    document.getElementById(`pets-tab-${TABS[next]}`)?.focus();
  }

  /** PUT /pets/:key/active, then the hero and the avatar everywhere. */
  protected async setActive(key: string): Promise<void> {
    // One pet change at a time.
    if (!this.network.online() || this.petBusy()) return;
    this.settingKey.set(key);
    try {
      const { active } = await this.pets.setActive(key);
      this.patchOverview((o) => ({
        ...o,
        active,
        owned: o.owned.map((p) => (p.key === active.key ? active : p)),
      }));
      this.draft.set(null);
      await this.activePet.set(active);
    } catch (err) {
      this.toast.error(err);
    } finally {
      this.settingKey.set(null);
    }
  }

  protected startRename(): void {
    if (!this.network.online()) return;
    this.draft.set(this.active()?.nickname ?? '');
  }

  protected cancelRename(): void {
    this.draft.set(null);
  }

  /** PUT /pets/:key/name with the trimmed draft; blank clears the name. */
  protected async saveName(): Promise<void> {
    const pet = this.active();
    const draft = this.draft();
    if (!pet || draft === null || !this.network.online()) return;
    // One pet change at a time.
    if (this.petBusy()) return;
    const name = draft.trim() || null;
    this.savingName.set(true);
    try {
      const renamed = await this.pets.rename(pet.key, name);
      this.patchOverview((o) => ({
        ...o,
        active: o.active?.key === renamed.key ? renamed : o.active,
        owned: o.owned.map((p) => (p.key === renamed.key ? renamed : p)),
      }));
      this.draft.set(null);
      // Only the active pet is renamed here: the avatar shows the new name.
      await this.activePet.set(renamed);
    } catch (err) {
      this.toast.error(err);
    } finally {
      this.savingName.set(false);
    }
  }

  /**
   * PUT /pets/:key/accessory (online-only). On the active pet the avatar's
   * pet wears it too.
   */
  protected async wearAccessory(
    key: string,
    itemId: string | null,
  ): Promise<void> {
    if (!this.network.online() || this.petBusy()) return;
    this.dressingKey.set(key);
    try {
      const pet = await this.pets.setAccessory(key, itemId);
      const isActive = this.active()?.key === pet.key;
      this.patchOverview((o) => ({
        ...o,
        active: o.active?.key === pet.key ? pet : o.active,
        owned: o.owned.map((p) => (p.key === pet.key ? pet : p)),
      }));
      if (isActive) await this.activePet.set(pet);
    } catch (err) {
      this.toast.error(err);
    } finally {
      this.dressingKey.set(null);
    }
  }

  protected onDraft(ev: Event): void {
    this.draft.set((ev.target as HTMLInputElement).value);
  }

  /** The nest panel opened a nest or rerolled. */
  protected onNestOverview(next: PetsOverview): void {
    this.patchOverview(() => next);
  }

  /**
   * A pet was adopted: it joins the collection and the Códex, the nest is
   * closed, and it becomes the active pet when there was none (the server
   * does the same).
   */
  protected async onAdopted(pet: PetView): Promise<void> {
    const wasActive = this.active();
    const entry = this.catalog()?.entries.find((e) => e.key === pet.key);
    const isNew = !!entry && !entry.owned;
    this.patchOverview((o) => ({
      ...o,
      owned: [...o.owned.filter((p) => p.key !== pet.key), pet],
      active: o.active ?? pet,
      openNest: null,
      codex: isNew
        ? {
            ...o.codex,
            owned: o.codex.owned + 1,
            families: o.codex.families.map((f) =>
              f.family === pet.family ? { ...f, owned: f.owned + 1 } : f,
            ),
          }
        : o.codex,
    }));
    const c = this.catalog();
    if (c && isNew) {
      const next = {
        ...c,
        entries: c.entries.map((e) =>
          e.key === pet.key ? { ...e, owned: true } : e,
        ),
      };
      this.catalog.set(next);
      saveResponse(this.auth.user()?.id, 'pets.catalog', next);
    }
    if (!wasActive) await this.activePet.set(pet);
  }

  /** Updates the overview and its offline copy. */
  private patchOverview(fn: (o: PetsOverview) => PetsOverview): void {
    const o = this.overview();
    if (!o) return;
    const next = fn(o);
    this.overview.set(next);
    saveResponse(this.auth.user()?.id, 'pets.overview', next);
  }
}
