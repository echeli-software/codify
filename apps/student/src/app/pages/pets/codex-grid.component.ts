import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  signal,
} from '@angular/core';
import type { PetCatalogEntry } from '@codify/api-client';
import { PetComponent } from '@codify/avatar-art';
import {
  PET_EVENT_NAMES,
  PET_FAMILY_NAMES,
  PET_FAMILY_ORDER,
  type PetFamily,
  type PetLocale,
} from '@codify/domain';
import { TranslatePipe } from '@codify/i18n';
import { Icon } from '@codify/ui-ionic';
import {
  PetRarityChip,
  petChipKind,
  type PetChipKind,
} from './pet-rarity-chip.component.js';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Entries released this recently get the "Novo" badge. */
export const CODEX_NEW_DAYS = 14;

const CHIP_FILTERS: readonly PetChipKind[] = [
  'COMMON',
  'UNCOMMON',
  'RARE',
  'LEGENDARY',
  'EVENT',
];

interface CodexHint {
  key: string;
  params?: Record<string, string>;
}

interface CodexCell {
  entry: PetCatalogEntry;
  no: string;
  chip: PetChipKind;
  /** Owned: species name; missing: null ("???"). */
  name: string | null;
  nickname: string | null;
  /** Missing entries only: where the pet comes from. */
  hint: CodexHint | null;
  isNew: boolean;
}

interface FamilyRow {
  family: PetFamily;
  name: string;
  owned: number;
  total: number;
  pct: number;
  complete: boolean;
}

/** `capivara.color.Neve` → `capivara.base`; null for other keys. */
function colorVariantBase(key: string): string | null {
  const [species, kind] = key.split('.');
  return kind === 'color' ? `${species}.base` : null;
}

function hintFor(
  e: PetCatalogEntry,
  owned: ReadonlySet<string>,
  locale: PetLocale,
): CodexHint {
  if (e.availability === 'EVENT') {
    const name = e.event ? PET_EVENT_NAMES[locale][e.event] : null;
    return name
      ? { key: 'student.pets.hint.event', params: { name } }
      : { key: 'student.pets.hint.eventAny' };
  }
  if (e.availability === 'TREAT_ONLY') return { key: 'student.pets.hint.treat' };
  const base = colorVariantBase(e.key);
  if (base && owned.has(base)) return { key: 'student.pets.hint.color' };
  return { key: 'student.pets.hint.nest' };
}

/**
 * "Novo": released in the last 14 days, after the launch batch (every
 * entry shipped with the catalog shares the first release date, and a
 * brand-new Códex should not badge all 200 entries).
 */
export function isNewEntry(
  releasedAt: string,
  launchAt: number,
  now: number,
): boolean {
  const t = Date.parse(releasedAt);
  return t - launchAt > DAY_MS && now - t < CODEX_NEW_DAYS * DAY_MS;
}

/**
 * The Pet Códex (spec §7.6): every catalog entry in codex order, owned
 * ones in colour and missing ones as silhouettes with "???", the rarity
 * chip and a hint. Family completion bars double as the family filter.
 * All cells render once (static pets, `content-visibility: auto`); the
 * filters only hide cells, so each pet's SVG is built once per entry.
 */
@Component({
  selector: 'cdf-codex-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PetComponent, PetRarityChip, Icon, TranslatePipe],
  template: `
    <p class="codex__count" data-testid="codex-count">
      {{
        'student.pets.codex.count'
          | translate: { owned: ownedCount(), total: entries().length }
      }}
    </p>

    <div
      class="codex__families"
      role="group"
      [attr.aria-label]="'student.pets.codex.families' | translate"
    >
      <button
        type="button"
        class="codex__family codex__family--all"
        data-testid="codex-family-all"
        [attr.aria-pressed]="family() === null"
        (click)="family.set(null)"
      >
        {{ 'student.pets.codex.allFamilies' | translate }}
      </button>
      @for (f of families(); track f.family) {
        <button
          type="button"
          class="codex__family"
          data-testid="codex-family"
          [attr.data-family]="f.family"
          [attr.aria-pressed]="family() === f.family"
          (click)="family.set(family() === f.family ? null : f.family)"
        >
          <span class="codex__family-head">
            <span class="codex__family-name">{{ f.name }}</span>
            <span class="codex__family-count">{{ f.owned }}/{{ f.total }}</span>
            <span
              class="codex__family-badge"
              [class.codex__family-badge--done]="f.complete"
              [attr.title]="
                (f.complete
                  ? 'student.pets.codex.badgeEarned'
                  : 'student.pets.codex.badgeGoal'
                ) | translate
              "
            >
              <cdf-icon name="ribbon" size="xs" />
            </span>
          </span>
          <span class="codex__bar" aria-hidden="true">
            <span class="codex__bar-fill" [style.width.%]="f.pct"></span>
          </span>
          <span class="codex__sr">
            {{
              (f.complete
                ? 'student.pets.codex.badgeEarned'
                : 'student.pets.codex.badgeGoal'
              ) | translate
            }}
          </span>
        </button>
      }
    </div>

    <div
      class="codex__chips"
      role="group"
      [attr.aria-label]="'student.pets.codex.rarity' | translate"
    >
      <button
        type="button"
        class="codex__chip"
        [attr.aria-pressed]="chip() === null"
        (click)="chip.set(null)"
      >
        {{ 'student.pets.codex.allRarities' | translate }}
      </button>
      @for (k of chipFilters; track k) {
        <button
          type="button"
          class="codex__chip"
          data-testid="codex-rarity"
          [attr.data-kind]="k"
          [attr.aria-pressed]="chip() === k"
          (click)="chip.set(chip() === k ? null : k)"
        >
          <cdf-pet-rarity-chip [kind]="k" />
        </button>
      }
    </div>

    <p class="codex__shown" role="status" data-testid="codex-shown">
      {{ 'student.pets.codex.shown' | translate: { count: visible().size } }}
    </p>

    <ul class="codex__grid">
      @for (c of cells(); track c.entry.key) {
        <li
          class="codex__cell"
          data-testid="codex-cell"
          [class.codex__cell--owned]="c.entry.owned"
          [attr.data-key]="c.entry.key"
          [attr.data-owned]="c.entry.owned"
          [hidden]="!visible().has(c.entry.key)"
        >
          @if (c.isNew) {
            <span class="codex__new" data-testid="codex-new">
              {{ 'student.pets.codex.new' | translate }}
            </span>
          }
          <cdf-pet
            [art]="c.entry.art"
            [size]="64"
            [animate]="false"
            [silhouette]="!c.entry.owned"
          />
          <span class="codex__no">#{{ c.no }}</span>
          @if (c.name) {
            <strong class="codex__name" data-testid="codex-name">
              {{ c.name }}
            </strong>
          } @else {
            <strong
              class="codex__name"
              data-testid="codex-name"
              aria-hidden="true"
              >???</strong
            >
            <span class="codex__sr" data-testid="codex-undiscovered">
              {{ 'student.pets.codex.undiscovered' | translate }}
            </span>
          }
          @if (c.nickname) {
            <span class="codex__nick">“{{ c.nickname }}”</span>
          }
          <cdf-pet-rarity-chip [kind]="c.chip" />
          @if (c.hint; as h) {
            <span class="codex__hint" data-testid="codex-hint">
              {{ h.key | translate: h.params }}
            </span>
          }
        </li>
      }
    </ul>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      :host([hidden]) {
        display: none;
      }
      .codex__count {
        margin: 0 0 var(--cdf-space-2);
        font-size: var(--cdf-font-size-lg);
        font-weight: 700;
      }
      .codex__families {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
        gap: var(--cdf-space-1);
        margin-bottom: var(--cdf-space-2);
      }
      .codex__family,
      .codex__chip {
        font: inherit;
        color: var(--cdf-color-text);
        background: var(--cdf-color-surface);
        border: 1px solid var(--cdf-color-border);
        cursor: pointer;
      }
      .codex__family {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 6px 10px;
        border-radius: var(--cdf-radius-md, 10px);
        text-align: left;
        min-height: 44px;
        font-size: var(--cdf-font-size-xs);
      }
      .codex__family--all {
        justify-content: center;
        font-size: var(--cdf-font-size-sm);
      }
      .codex__family[aria-pressed='true'],
      .codex__chip[aria-pressed='true'] {
        border-color: var(--cdf-color-primary);
        box-shadow: 0 0 0 1px var(--cdf-color-primary);
      }
      .codex__family:focus-visible,
      .codex__chip:focus-visible {
        outline: 2px solid var(--cdf-color-primary);
        outline-offset: 2px;
      }
      .codex__family-head {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .codex__family-name {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-weight: 600;
      }
      .codex__family-count {
        color: var(--cdf-color-text-muted);
        font-variant-numeric: tabular-nums;
      }
      .codex__family-badge {
        display: inline-flex;
        color: var(--cdf-color-text-subtle);
        opacity: 0.6;
      }
      .codex__family-badge--done {
        color: var(--cdf-color-premium);
        opacity: 1;
      }
      .codex__bar {
        display: block;
        height: 4px;
        border-radius: 999px;
        background: color-mix(in srgb, var(--cdf-color-border) 70%, transparent);
        overflow: hidden;
      }
      .codex__bar-fill {
        display: block;
        height: 100%;
        background: var(--cdf-color-success);
      }
      .codex__chips {
        display: flex;
        flex-wrap: wrap;
        gap: var(--cdf-space-1);
        margin-bottom: var(--cdf-space-2);
      }
      .codex__chip {
        display: inline-flex;
        align-items: center;
        padding: 4px 10px;
        border-radius: 999px;
        min-height: 36px;
        font-size: var(--cdf-font-size-sm);
      }
      .codex__shown {
        margin: 0 0 var(--cdf-space-2);
        color: var(--cdf-color-text-muted);
        font-size: var(--cdf-font-size-xs);
      }
      .codex__grid {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
        gap: var(--cdf-space-2);
      }
      .codex__cell {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        padding: var(--cdf-space-2) 4px;
        border: 1px solid var(--cdf-color-border);
        border-radius: var(--cdf-radius-lg);
        background: var(--cdf-color-surface);
        text-align: center;
        min-width: 0;
        /* 200 cells: skip layout and paint of the off-screen ones. */
        content-visibility: auto;
        contain-intrinsic-size: auto 170px;
      }
      .codex__cell[hidden] {
        display: none;
      }
      .codex__cell:not(.codex__cell--owned) {
        background: color-mix(in srgb, var(--cdf-color-border) 25%, var(--cdf-color-surface));
      }
      .codex__no {
        font-size: var(--cdf-font-size-xs);
        color: var(--cdf-color-text-muted);
        font-variant-numeric: tabular-nums;
      }
      .codex__name {
        font-size: var(--cdf-font-size-sm);
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .codex__nick {
        font-size: var(--cdf-font-size-xs);
        color: var(--cdf-color-text-muted);
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .codex__hint {
        font-size: var(--cdf-font-size-xs);
        color: var(--cdf-color-text-muted);
        line-height: 1.3;
      }
      .codex__new {
        position: absolute;
        top: 6px;
        right: 6px;
        padding: 0 6px;
        border-radius: 999px;
        background: var(--cdf-color-primary);
        color: var(--cdf-color-primary-on);
        font-size: var(--cdf-font-size-xs);
        font-weight: 700;
      }
      .codex__sr {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip: rect(0 0 0 0);
        white-space: nowrap;
      }
    `,
  ],
})
export class CodexGrid {
  /** GET /pets/catalog entries, in codex order. */
  readonly entries = input.required<readonly PetCatalogEntry[]>();
  readonly locale = input.required<PetLocale>();
  /** Nicknames of owned pets, by catalog key. */
  readonly nicknames = input<Readonly<Record<string, string>>>({});
  /** Epoch ms used for the "Novo" badge (tests pin it). */
  readonly now = input<number>(Date.now());

  protected readonly chipFilters = CHIP_FILTERS;
  /** Family filter; null = every family. */
  readonly family = signal<PetFamily | null>(null);
  /** Rarity (or EVENT) filter; null = all. */
  readonly chip = signal<PetChipKind | null>(null);

  private readonly ownedKeys = computed(
    () => new Set(this.entries().filter((e) => e.owned).map((e) => e.key)),
  );

  protected readonly ownedCount = computed(() => this.ownedKeys().size);

  protected readonly cells = computed<CodexCell[]>(() => {
    const entries = this.entries();
    const locale = this.locale();
    const owned = this.ownedKeys();
    const nicknames = this.nicknames();
    const now = this.now();
    const launchAt = Math.min(...entries.map((e) => Date.parse(e.releasedAt)));
    return entries.map((entry) => ({
      entry,
      no: String(entry.no).padStart(3, '0'),
      chip: petChipKind(entry),
      name: entry.owned ? entry.names[locale] : null,
      nickname: entry.owned ? (nicknames[entry.key] ?? null) : null,
      hint: entry.owned ? null : hintFor(entry, owned, locale),
      isNew: isNewEntry(entry.releasedAt, launchAt, now),
    }));
  });

  protected readonly visible = computed(() => {
    const family = this.family();
    const chip = this.chip();
    return new Set(
      this.cells()
        .filter(
          (c) =>
            (!family || c.entry.family === family) &&
            (!chip || c.chip === chip),
        )
        .map((c) => c.entry.key),
    );
  });

  protected readonly families = computed<FamilyRow[]>(() => {
    const entries = this.entries();
    const names = PET_FAMILY_NAMES[this.locale()];
    return PET_FAMILY_ORDER.map((family) => {
      const inFamily = entries.filter((e) => e.family === family);
      const owned = inFamily.filter((e) => e.owned).length;
      const total = inFamily.length;
      return {
        family,
        name: names[family],
        owned,
        total,
        pct: total ? Math.round((owned / total) * 100) : 0,
        complete: total > 0 && owned === total,
      };
    }).filter((f) => f.total > 0);
  });
}
