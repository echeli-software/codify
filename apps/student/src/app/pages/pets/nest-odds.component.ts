import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import type { NestKind } from '@codify/api-client';
import type { PetLocale, PetOdds, PetRarity } from '@codify/domain';
import { TranslatePipe } from '@codify/i18n';

export interface NestOddsColumn {
  kind: NestKind;
  odds: PetOdds;
}

const RARITIES: readonly PetRarity[] = [
  'COMMON',
  'UNCOMMON',
  'RARE',
  'LEGENDARY',
];

/**
 * The nest odds table (spec §7.3: odds are always visible): one row per
 * rarity, one column per nest kind, plus the pity line when it applies.
 */
@Component({
  selector: 'cdf-nest-odds',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  template: `
    <table class="odds" data-testid="nest-odds">
      <caption class="odds__caption">
        {{
          'student.pets.nest.odds.title' | translate
        }}
      </caption>
      <thead>
        <tr>
          <th scope="col">{{ 'student.pets.nest.odds.rarity' | translate }}</th>
          @for (c of columns(); track c.kind) {
            <th
              scope="col"
              [attr.data-kind]="c.kind"
              [class.odds--on]="c.kind === highlight()"
            >
              {{ 'student.pets.nest.odds.' + c.kind | translate }}
            </th>
          }
        </tr>
      </thead>
      <tbody>
        @for (r of rarities; track r) {
          <tr [attr.data-rarity]="r">
            <th scope="row">{{ 'ui.item.rarity.' + r | translate }}</th>
            @for (c of columns(); track c.kind) {
              <td [class.odds--on]="c.kind === highlight()">
                {{ pct(c.odds[r]) }}
              </td>
            }
          </tr>
        }
      </tbody>
    </table>
    @if (pityThreshold(); as n) {
      <p class="odds__pity" data-testid="nest-pity">
        {{ 'student.pets.nest.odds.pity' | translate: { count: n } }}
      </p>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .odds {
        width: 100%;
        border-collapse: collapse;
        font-size: var(--cdf-font-size-sm);
        font-variant-numeric: tabular-nums;
      }
      .odds__caption {
        text-align: start;
        font-weight: 700;
        padding-bottom: var(--cdf-space-2);
      }
      th,
      td {
        padding: 6px 8px;
        border-bottom: 1px solid var(--cdf-color-border);
        text-align: end;
      }
      th:first-child {
        text-align: start;
        font-weight: 600;
      }
      thead th {
        font-size: var(--cdf-font-size-xs);
        color: var(--cdf-color-text-muted);
        font-weight: 600;
      }
      .odds--on {
        background: color-mix(
          in srgb,
          var(--cdf-color-primary) 10%,
          transparent
        );
        color: var(--cdf-color-text);
      }
      .odds__pity {
        margin: var(--cdf-space-2) 0 0;
        font-size: var(--cdf-font-size-xs);
        color: var(--cdf-color-text-muted);
      }
    `,
  ],
})
export class NestOdds {
  readonly columns = input.required<readonly NestOddsColumn[]>();
  readonly locale = input.required<PetLocale>();
  /** The column the next nest would use (the treat toggle). */
  readonly highlight = input<NestKind | null>(null);
  /** Pity threshold; null hides the line (the starter nest has no pity). */
  readonly pityThreshold = input<number | null>(null);

  protected readonly rarities = RARITIES;
  private readonly fmt = computed(
    () =>
      new Intl.NumberFormat(this.locale(), {
        style: 'percent',
        maximumFractionDigits: 1,
      }),
  );

  protected pct(v: number): string {
    return this.fmt().format(v);
  }
}
