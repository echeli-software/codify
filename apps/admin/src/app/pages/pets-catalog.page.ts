import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { I18nService, TranslatePipe } from '@codify/i18n';
import {
  Badge,
  type BadgeVariant,
  Checkbox,
  EmptyState,
  FormField,
  Input,
  Select,
  type SelectOption,
  Skeleton,
  ToastService,
} from '@codify/ui-bootstrap';
import { PetComponent } from '@codify/avatar-art';
import type { PetAvailability, PetRarity } from '@codify/domain';
import {
  AdminPetsClient,
  type AdminPetCatalog,
  type AdminPetCatalogEntry,
} from '@codify/api-client';
import { AdminErrors } from '../core/errors';
import { LoadError } from '../core/load-error';

export const PET_RARITIES: readonly PetRarity[] = [
  'COMMON',
  'UNCOMMON',
  'RARE',
  'LEGENDARY',
];
export const PET_AVAILABILITIES: readonly PetAvailability[] = [
  'NEST',
  'TREAT_ONLY',
  'EVENT',
  'RETIRED',
];
export const PET_RARITY_VARIANT: Record<PetRarity, BadgeVariant> = {
  COMMON: 'neutral',
  UNCOMMON: 'success',
  RARE: 'info',
  LEGENDARY: 'premium',
};
const AVAILABILITY_VARIANT: Record<PetAvailability, BadgeVariant> = {
  NEST: 'success',
  TREAT_ONLY: 'premium',
  EVENT: 'info',
  RETIRED: 'neutral',
};

/**
 * Overrides the API accepts for `e` (else 400 pets.invalid_override):
 * EVENT only for an event's entry, never NEST for a LEGENDARY.
 */
export function allowedOverrides(
  e: Pick<AdminPetCatalogEntry, 'event' | 'rarity'>,
): PetAvailability[] {
  return PET_AVAILABILITIES.filter(
    (a) =>
      !(a === 'EVENT' && !e.event) &&
      !(a === 'NEST' && e.rarity === 'LEGENDARY'),
  );
}

export interface PetCatalogFilter {
  query: string;
  rarity: PetRarity | '';
  /** Effective availability. */
  availability: PetAvailability | '';
  onlyOverridden: boolean;
}

/** Entries matching `f` (name in `locale`, key or codex number). */
export function filterPetCatalog(
  entries: readonly AdminPetCatalogEntry[],
  f: PetCatalogFilter,
  locale: 'pt-BR' | 'en-US',
): AdminPetCatalogEntry[] {
  const q = f.query.trim().toLowerCase();
  return entries.filter(
    (e) =>
      (!f.rarity || e.rarity === f.rarity) &&
      (!f.availability || e.effectiveAvailability === f.availability) &&
      (!f.onlyOverridden || e.availabilityOverride !== null) &&
      (!q ||
        e.key.toLowerCase().includes(q) ||
        String(e.no) === q ||
        (e.names?.[locale] ?? '').toLowerCase().includes(q)),
  );
}

/**
 * Pets → Catalog (Pets 2.0): every codex entry rendered with `cdf-pet`, a
 * filter, and the availability override (ADMIN, audited). Rolls use
 * `override ?? availability`, so an override reaches every nest at once —
 * but retiring never takes a pet from students who have it. Odds and pity
 * are read-only here (edited on the gamification config page).
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    RouterLink,
    Badge,
    Checkbox,
    EmptyState,
    FormField,
    Input,
    LoadError,
    PetComponent,
    Select,
    Skeleton,
    TranslatePipe,
  ],
  template: `
    <div class="admin-page admin-page--wide">
      <header class="page-head">
        <div>
          <h1>{{ 'admin.pets.catalog.title' | translate }}</h1>
          <p class="muted">{{ 'admin.pets.catalog.subtitle' | translate }}</p>
        </div>
      </header>

      @if (error(); as err) {
        <cdf-admin-load-error [error]="err" (retry)="load()" />
      } @else if (data(); as d) {
        <section class="admin-card" data-testid="pet-odds">
          <header class="section-head">
            <h2>{{ 'admin.pets.catalog.oddsTitle' | translate }}</h2>
            <a routerLink="/gamification" data-testid="odds-edit-link">{{
              'admin.pets.catalog.oddsEdit' | translate
            }}</a>
          </header>
          <p class="muted small">
            {{ 'admin.pets.catalog.oddsHelp' | translate }}
          </p>
          <div class="table-scroll">
            <table class="admin-table">
              <thead>
                <tr>
                  <th scope="col">
                    {{ 'admin.pets.catalog.oddsKind' | translate }}
                  </th>
                  @for (r of rarities; track r) {
                    <th scope="col" class="num">
                      {{ 'admin.pets.rarity.' + r | translate }}
                    </th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (k of oddsKinds; track k) {
                  <tr>
                    <th scope="row">
                      {{ 'admin.pets.catalog.oddsKinds.' + k | translate }}
                    </th>
                    @for (r of rarities; track r) {
                      <td class="num">{{ percent(d.odds[k][r]) }}</td>
                    }
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <p class="small">
            {{
              'admin.pets.catalog.pity' | translate: { count: d.pityThreshold }
            }}
            {{
              'admin.pets.catalog.maxWallet'
                | translate: { invites: d.maxInvites, treats: d.maxTreats }
            }}
          </p>
        </section>

        <div class="filters">
          <cdf-form-field
            [label]="'admin.pets.catalog.search' | translate"
            controlId="pet-q"
          >
            <cdf-input
              inputId="pet-q"
              type="search"
              [placeholder]="'admin.pets.catalog.searchPlaceholder' | translate"
              [ngModel]="filter().query"
              (ngModelChange)="patchFilter({ query: $event })"
            />
          </cdf-form-field>
          <cdf-form-field
            [label]="'admin.pets.catalog.rarity' | translate"
            controlId="pet-rarity"
          >
            <cdf-select
              inputId="pet-rarity"
              [options]="rarityOptions()"
              [ngModel]="filter().rarity"
              (ngModelChange)="patchFilter({ rarity: $event })"
            />
          </cdf-form-field>
          <cdf-form-field
            [label]="'admin.pets.catalog.availability' | translate"
            controlId="pet-avail"
          >
            <cdf-select
              inputId="pet-avail"
              [options]="availabilityFilterOptions()"
              [ngModel]="filter().availability"
              (ngModelChange)="patchFilter({ availability: $event })"
            />
          </cdf-form-field>
          <cdf-checkbox
            [label]="'admin.pets.catalog.onlyOverridden' | translate"
            [ngModel]="filter().onlyOverridden"
            (ngModelChange)="patchFilter({ onlyOverridden: $event })"
          />
          <span class="muted small" aria-live="polite">{{
            'admin.pets.catalog.count' | translate: { count: shown().length }
          }}</span>
        </div>

        @if (shown().length === 0) {
          <cdf-empty-state
            icon="search"
            [title]="'admin.pets.catalog.emptyTitle' | translate"
            [description]="'admin.pets.catalog.emptyDescription' | translate"
          />
        } @else {
          <ul class="pet-grid" data-testid="pet-grid">
            <!-- Tracked by identity: a replaced entry re-renders its select. -->
            @for (e of shown(); track e) {
              <li class="admin-card pet-card" [attr.data-key]="e.key">
                <div class="pet-card__art">
                  @if (e.art) {
                    <cdf-pet [art]="e.art" [size]="72" [animate]="false" />
                  }
                </div>
                <div class="pet-card__body">
                  <strong>#{{ e.no }} {{ nameOf(e) }}</strong>
                  <span class="mono small muted">{{ e.key }}</span>
                  <span class="chips">
                    <cdf-badge
                      [variant]="rarityVariant[e.rarity]"
                      [subtle]="true"
                      >{{
                        'admin.pets.rarity.' + e.rarity | translate
                      }}</cdf-badge
                    >
                    <cdf-badge
                      [variant]="availabilityVariant[e.effectiveAvailability]"
                      >{{
                        'admin.pets.availability.' + e.effectiveAvailability
                          | translate
                      }}</cdf-badge
                    >
                    @if (e.availabilityOverride) {
                      <cdf-badge variant="warning" [subtle]="true">{{
                        'admin.pets.catalog.overridden' | translate
                      }}</cdf-badge>
                    }
                  </span>
                  <cdf-select
                    size="sm"
                    [ariaLabel]="
                      'admin.pets.catalog.overrideAria'
                        | translate: { name: nameOf(e) }
                    "
                    [options]="overrideOptions(e)"
                    [disabled]="saving() === e.key"
                    [ngModel]="e.availabilityOverride ?? ''"
                    (ngModelChange)="setOverride(e, $event)"
                  />
                  @if (e.availabilityOverride; as o) {
                    <p class="muted small hint" data-testid="override-hint">
                      {{ 'admin.pets.catalog.hints.' + o | translate }}
                    </p>
                    @if (o === 'RETIRED') {
                      <p class="warn small" role="note">
                        {{ 'admin.pets.catalog.overrideWarning' | translate }}
                      </p>
                    }
                  }
                </div>
              </li>
            }
          </ul>
        }
      } @else {
        <cdf-skeleton shape="rect" height="320px" />
      }
    </div>
  `,
  styles: [
    `
      .filters {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        gap: var(--cdf-space-3);
        margin: var(--cdf-space-3) 0;
      }
      .pet-grid {
        list-style: none;
        padding: 0;
        margin: 0;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
        gap: var(--cdf-space-3);
      }
      .pet-card {
        display: flex;
        gap: var(--cdf-space-3);
        margin: 0;
      }
      .pet-card__art {
        flex: 0 0 72px;
        height: 72px;
      }
      .pet-card__body {
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-width: 0;
        flex: 1;
      }
      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .hint {
        margin: 0;
      }
      .warn {
        border-left: 3px solid var(--cdf-color-warning);
        padding-left: var(--cdf-space-2);
        margin: 0;
      }
    `,
  ],
})
export class PetsCatalogPage {
  private readonly client = inject(AdminPetsClient);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);
  private readonly errors = inject(AdminErrors);

  protected readonly rarities = PET_RARITIES;
  protected readonly oddsKinds = ['invite', 'treat', 'starter'] as const;
  protected readonly rarityVariant = PET_RARITY_VARIANT;
  protected readonly availabilityVariant = AVAILABILITY_VARIANT;

  protected readonly data = signal<AdminPetCatalog | null>(null);
  protected readonly error = signal<unknown>(null);
  protected readonly saving = signal<string | null>(null);
  protected readonly filter = signal<PetCatalogFilter>({
    query: '',
    rarity: '',
    availability: '',
    onlyOverridden: false,
  });

  private readonly locale = computed(() =>
    this.i18n.currentLocale() === 'en-US' ? 'en-US' : 'pt-BR',
  );

  protected readonly shown = computed(() =>
    filterPetCatalog(this.data()?.entries ?? [], this.filter(), this.locale()),
  );

  protected readonly rarityOptions = computed<SelectOption<string>[]>(() => {
    this.locale();
    return [
      { value: '', label: this.i18n.t('admin.pets.catalog.all') },
      ...PET_RARITIES.map((r) => ({
        value: r,
        label: this.i18n.t(`admin.pets.rarity.${r}`),
      })),
    ];
  });

  protected readonly availabilityFilterOptions = computed<
    SelectOption<string>[]
  >(() => {
    this.locale();
    return [
      { value: '', label: this.i18n.t('admin.pets.catalog.all') },
      ...this.availabilityLabels(),
    ];
  });

  constructor() {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.error.set(null);
    try {
      this.data.set(await this.client.catalog());
    } catch (err) {
      this.data.set(null);
      this.error.set(err);
    }
  }

  protected patchFilter(patch: Partial<PetCatalogFilter>): void {
    this.filter.update((f) => ({ ...f, ...patch }));
  }

  protected nameOf(e: AdminPetCatalogEntry): string {
    return e.names?.[this.locale()] ?? e.key;
  }

  protected percent(v: number): string {
    return `${Math.round(v * 1000) / 10}%`;
  }

  /** "From code (X)" (no override) plus each override the API accepts. */
  protected overrideOptions(e: AdminPetCatalogEntry): SelectOption<string>[] {
    const allowed = allowedOverrides(e);
    return [
      {
        value: '',
        label: this.i18n.t('admin.pets.catalog.fromCode', {
          value: this.i18n.t(`admin.pets.availability.${e.availability}`),
        }),
      },
      ...this.availabilityLabels().filter((o) =>
        allowed.includes(o.value as PetAvailability),
      ),
    ];
  }

  protected async setOverride(
    e: AdminPetCatalogEntry,
    value: string,
  ): Promise<void> {
    const next = (value || null) as PetAvailability | null;
    if (next === e.availabilityOverride) return;
    this.saving.set(e.key);
    try {
      const saved = await this.client.updateCatalogEntry(e.key, {
        availabilityOverride: next,
      });
      this.data.update((d) =>
        d
          ? {
              ...d,
              entries: d.entries.map((r) => (r.key === saved.key ? saved : r)),
            }
          : d,
      );
      this.toast.success(
        this.i18n.t('admin.pets.catalog.saved', {
          name: this.nameOf(saved),
          value: this.i18n.t(
            `admin.pets.availability.${saved.effectiveAvailability}`,
          ),
        }),
      );
    } catch (err) {
      // A fresh copy re-renders the row, putting the select back.
      this.data.update((d) =>
        d
          ? {
              ...d,
              entries: d.entries.map((r) => (r.key === e.key ? { ...r } : r)),
            }
          : d,
      );
      this.errors.toast(err, 'admin.errors.saveFailed');
    } finally {
      this.saving.set(null);
    }
  }

  private availabilityLabels(): SelectOption<string>[] {
    return PET_AVAILABILITIES.map((a) => ({
      value: a,
      label: this.i18n.t(`admin.pets.availability.${a}`),
    }));
  }
}
