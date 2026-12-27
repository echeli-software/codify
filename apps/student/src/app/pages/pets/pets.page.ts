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
  IDENTITY_SLOTS,
  IdentityClient,
  ItemsClient,
  PetsClient,
  type InventoryItem,
  type MeIdentity,
  type PetCatalog,
  type PetView,
  type PetsOverview,
} from '@codify/api-client';
import { PetComponent } from '@codify/avatar-art';
import {
  checkName,
  NICKNAME_MAX_LENGTH,
  type IdentityColorKey,
  type PetLocale,
} from '@codify/domain';
import {
  PET_STAGE_RATE,
  SoundService,
  petVoiceCue,
} from '@codify/gamification-engine';
import { I18nService, TranslatePipe } from '@codify/i18n';
import {
  AppButton,
  AppProgressBar,
  AppSkeleton,
  EmptyState,
  ErrorState,
  Icon,
} from '@codify/ui-ionic';
import { OfflineSyncService } from '../../offline/offline-sync.service.js';
import { CachedDataChip } from '../../offline/cached-data-chip.component.js';
import { NetworkStatusService } from '../../offline/network-status.service.js';
import { IdentityCacheService } from '../../offline/identity-cache.service.js';
import type { CachedLook } from '../../offline/identity-store.js';
import { TelemetryService } from '../../telemetry/telemetry.service.js';
import {
  saveResponse,
  withResponseCache,
} from '../../offline/response-cache.js';
import {
  AppToastService,
  errorMessageKey,
} from '../../platform/app-toast.service.js';
import { ActivePetService } from '../../pets/active-pet.service.js';
import { toPortraitIdentity } from '../../pets/portrait-identity.js';
import {
  LookPanel,
  type LookEquip,
  type LookOwned,
  type LookSlot,
} from './look-panel.component.js';
import { CodexGrid } from './codex-grid.component.js';
import { petsErrorCode } from './nest-candidates.component.js';
import { NestPanel } from './nest-panel.component.js';
import { PetCard, type PetAccessoryChoice } from './pet-card.component.js';
import { PetRarityChip, petChipKind } from './pet-rarity-chip.component.js';

export type PetsTab = 'mine' | 'codex' | 'nest';
const TABS: readonly PetsTab[] = ['mine', 'codex', 'nest'];

/** The owned frames, habitats and tricks, and which are worn (`pets.look`). */
export interface LookState {
  owned: LookOwned[];
  equipped: Partial<
    Record<
      LookSlot,
      { itemId: string; spriteAssetId: string; spriteUrl?: string | null }
    >
  >;
}

function lookFrom(inv: InventoryItem[]): LookState {
  const state: LookState = {
    owned: IDENTITY_SLOTS.map((slot) => ({ slot, items: [] })),
    equipped: {},
  };
  for (const row of inv) {
    const slot = row.item.slot as LookSlot;
    const group = state.owned.find((o) => o.slot === slot);
    if (!group) continue;
    group.items.push({
      id: row.item.id,
      name: row.item.name,
      token: row.item.spriteAssetId,
    });
    if (row.equipped)
      state.equipped[slot] = {
        itemId: row.item.id,
        spriteAssetId: row.item.spriteAssetId,
        spriteUrl: row.item.spriteUrl ?? null,
      };
  }
  return state;
}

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
    LookPanel,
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
  private readonly sound = inject(SoundService);
  private readonly i18n = inject(I18nService);
  private readonly activePet = inject(ActivePetService);
  private readonly offlineSync = inject(OfflineSyncService);
  private readonly identityClient = inject(IdentityClient);
  private readonly identityCache = inject(IdentityCacheService);
  private readonly telemetry = inject(TelemetryService);

  protected readonly tabs = TABS;
  protected readonly nameMax = NICKNAME_MAX_LENGTH;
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
  /** Key of the pet whose mentor choice is being saved. */
  protected readonly mentorKey = signal<string | null>(null);
  /** Nickname draft while editing; null = not editing. */
  protected readonly draft = signal<string | null>(null);
  protected readonly savingName = signal(false);
  /** The draft failed the name filter (here or on the server): inline error. */
  protected readonly nameError = signal(false);
  /** Key of the pet whose accessory is changing. */
  protected readonly dressingKey = signal<string | null>(null);
  /** Owned pet accessories (PET_ACCESSORY items) the pets can wear. */
  protected readonly accessories = signal<PetAccessoryChoice[]>([]);
  /** Owned frames/habitats/tricks and what is worn (the Look section). */
  protected readonly look = signal<LookState>({ owned: [], equipped: {} });
  protected readonly lookIdentity = computed(() => {
    const user = this.auth.user();
    if (!user?.id) return null;
    const bundle = this.identityCache.identity();
    return toPortraitIdentity(
      {
        displayName: user.displayName ?? '',
        activePet: this.active(),
        // What is worn: the bundle's look (GET /me/identity, kept current by
        // equips and offline picks); the inventory only before a first prime.
        equipped: bundle?.look ? bundle.look.equipped : this.look().equipped,
        color: bundle?.look?.color ?? null,
      },
      // The colour default hashes the server id, as the API does.
      bundle?.serverUserId ?? user.id,
      { own: true },
    );
  });
  /** A pet change (active, name, accessory) is in flight: one at a time. */
  protected readonly petBusy = computed(
    () =>
      !!this.settingKey() ||
      this.savingName() ||
      !!this.dressingKey() ||
      !!this.mentorKey(),
  );

  protected readonly active = computed(() => this.overview()?.active ?? null);
  protected readonly owned = computed(() => this.overview()?.owned ?? []);
  /** Who receives the XP while the active pet is adult (else null). */
  protected readonly growingKey = computed(() => {
    const o = this.overview();
    return o?.active?.stage === 'adult' ? o.growingKey : null;
  });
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

  /**
   * The owned pet accessories and Look items (one GET /inventory, each
   * cached for offline as `pets.accessories` / `pets.look`).
   */
  private async loadAccessories(
    userId: string | undefined,
    online: boolean,
  ): Promise<void> {
    let inv: Promise<InventoryItem[]> | null = null;
    const inventory = () => (inv ??= this.items.inventory());
    const [acc, look] = await Promise.allSettled([
      withResponseCache(userId, 'pets.accessories', online, async () =>
        (await inventory())
          .filter((i) => i.item.slot === 'PET_ACCESSORY')
          .map(
            (i): PetAccessoryChoice => ({
              id: i.item.id,
              name: i.item.name,
              token: i.item.spriteAssetId,
            }),
          ),
      ),
      withResponseCache(userId, 'pets.look', online, async () =>
        lookFrom(await inventory()),
      ),
    ]);
    // On failure keep what is shown (empty at first).
    if (acc.status === 'fulfilled') this.accessories.set(acc.value.value);
    if (look.status === 'fulfilled') this.look.set(look.value.value);
  }

  /**
   * A Look pick: online PUT /me/identity/equip, offline a queued
   * `identity_equip` applied to the local state. Either way the offline bundle's look follows, so Today, Profile
   * and the shop show it.
   */
  protected async equipLook(ev: LookEquip): Promise<void> {
    const userId = this.auth.user()?.id;
    const before = this.look();
    try {
      if (this.network.online()) {
        const res = await this.identityClient.equip(ev.slot, ev.itemId);
        const equipped = { ...before.equipped };
        const ref = res.equipped[ev.slot];
        if (ref)
          equipped[ev.slot] = {
            itemId: ref.itemId,
            spriteAssetId: ref.spriteAssetId,
            spriteUrl: ref.spriteUrl ?? null,
          };
        else delete equipped[ev.slot];
        this.setLook({ ...before, equipped }, userId);
        await this.identityCache.applyLook(res);
      } else {
        await this.offlineSync.queueIdentityEquip([
          { slot: ev.slot, itemId: ev.itemId },
        ]);
        const equipped = { ...before.equipped };
        const item = before.owned
          .find((o) => o.slot === ev.slot)
          ?.items.find((i) => i.id === ev.itemId);
        if (item)
          equipped[ev.slot] = { itemId: item.id, spriteAssetId: item.token };
        else delete equipped[ev.slot];
        this.setLook({ ...before, equipped }, userId);
        await this.patchBundleLook(equipped);
      }
      this.sound.playCue('toggle');
    } catch (err) {
      this.toast.error(err);
      // A fresh object: the panel drops its optimistic pick.
      this.look.set({ ...before });
    }
  }

  /** Offline: the bundle's look follows the queued pick. */
  private async patchBundleLook(
    equipped: LookState['equipped'],
  ): Promise<void> {
    const prev = this.identityCache.identity()?.look;
    const look: CachedLook = {
      color: prev?.color ?? null,
      equipped: {
        FRAME: equipped.FRAME,
        BACKGROUND: equipped.BACKGROUND,
        EMOTE: equipped.EMOTE,
      },
    };
    await this.identityCache.patch({ look });
  }

  /** The identity colour: PUT /me/identity/color (online-only). */
  protected async setColor(color: IdentityColorKey): Promise<void> {
    if (!this.network.online()) return;
    let res: MeIdentity;
    try {
      res = await this.identityClient.setColor(color);
    } catch (err) {
      this.toast.error(err);
      // A fresh look: the panel drops its optimistic pick.
      this.look.set({ ...this.look() });
      return;
    }
    this.telemetry.track('identity_color_set', { color });
    this.sound.playCue('toggle');
    await this.identityCache.applyLook(res);
  }

  private setLook(next: LookState, userId: string | undefined): void {
    this.look.set(next);
    saveResponse(userId, 'pets.look', next);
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

  /** PUT /pets/:key/active, then the hero and the pet everywhere. */
  protected async setActive(key: string): Promise<void> {
    // One pet change at a time.
    if (!this.network.online() || this.petBusy()) return;
    this.settingKey.set(key);
    try {
      const { active } = await this.pets.setActive(key);
      this.speak(active);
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

  /**
   * PUT /pets/mentored (online-only): the non-adult pet that grows once the
   * active pet is adult; null returns to the automatic pick.
   */
  protected async setMentored(
    cardKey: string,
    key: string | null,
  ): Promise<void> {
    if (!this.network.online() || this.petBusy()) return;
    this.mentorKey.set(cardKey);
    try {
      const o = await this.pets.setMentored(key);
      this.overview.set(o);
      saveResponse(this.auth.user()?.id, 'pets.overview', o);
      this.telemetry.track('pet_mentor_set', { cleared: key === null });
      this.sound.playCue('toggle');
    } catch (err) {
      this.toast.error(err);
    } finally {
      this.mentorKey.set(null);
    }
  }

  /** The pet answers what was just done for it. */
  private speak(pet: PetView): void {
    this.sound.playCue(petVoiceCue(pet.art), {
      rate: PET_STAGE_RATE[pet.stage],
    });
  }

  protected startRename(): void {
    if (!this.network.online()) return;
    this.nameError.set(false);
    this.draft.set(this.active()?.nickname ?? '');
  }

  protected cancelRename(): void {
    this.nameError.set(false);
    this.draft.set(null);
  }

  /**
   * PUT /pets/:key/name with the normalised draft; blank clears the name.
   * The name filter runs here first (same rules as the server); a name it
   * rejects, or the server's 400 `pets.name_not_allowed`, shows inline.
   */
  protected async saveName(): Promise<void> {
    const pet = this.active();
    const draft = this.draft();
    if (!pet || draft === null || !this.network.online()) return;
    // One pet change at a time.
    if (this.petBusy()) return;
    const check = checkName(draft, { maxLength: NICKNAME_MAX_LENGTH });
    if (!check.ok) {
      this.nameError.set(true);
      return;
    }
    const name = check.value;
    this.savingName.set(true);
    try {
      const renamed = await this.pets.rename(pet.key, name);
      this.speak(renamed);
      this.patchOverview((o) => ({
        ...o,
        active: o.active?.key === renamed.key ? renamed : o.active,
        owned: o.owned.map((p) => (p.key === renamed.key ? renamed : p)),
      }));
      this.draft.set(null);
      // Only the active pet is renamed here: the pet shows the new name.
      await this.activePet.set(renamed);
    } catch (err) {
      if (petsErrorCode(err) === 'pets.name_not_allowed')
        this.nameError.set(true);
      else this.toast.error(err);
    } finally {
      this.savingName.set(false);
    }
  }

  /**
   * PUT /pets/:key/accessory (online-only). On the active pet the hero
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
      if (itemId) this.speak(pet);
      else this.sound.playCue('toggle');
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
    this.nameError.set(false);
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
