import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import type { PetView } from '@codify/api-client';
import { PetComponent } from '@codify/avatar-art';
import type { PetLocale } from '@codify/domain';
import { TranslatePipe } from '@codify/i18n';
import { AppButton } from '@codify/ui-ionic';
import { PetRarityChip, petChipKind } from './pet-rarity-chip.component.js';

/** One owned pet in "Meus pets": art, name, rarity and "Usar este". */
@Component({
  selector: 'cdf-pet-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PetComponent, AppButton, PetRarityChip, TranslatePipe],
  host: {
    class: 'pet-card',
    '[class.pet-card--active]': 'active()',
    '[attr.data-key]': 'pet().key',
  },
  template: `
    <cdf-pet
      [art]="pet().art"
      [stage]="pet().stage"
      [size]="72"
      [animate]="false"
    />
    <strong class="pet-card__name">{{ name() }}</strong>
    @if (pet().nickname) {
      <span class="pet-card__species">{{ pet().names[locale()] }}</span>
    }
    <cdf-pet-rarity-chip [kind]="chipKind()" />
    @if (active()) {
      <span class="pet-card__active" data-testid="pet-active-mark">
        {{ 'student.pets.active' | translate }}
      </span>
    } @else {
      <cdf-app-button
        kind="secondary"
        size="sm"
        [sentence]="true"
        data-testid="pet-use"
        [disabled]="!canUse() || busy()"
        [loading]="busy()"
        (buttonClick)="use.emit(pet().key)"
      >
        {{ 'student.pets.use' | translate }}
      </cdf-app-button>
    }
  `,
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        padding: var(--cdf-space-3) var(--cdf-space-2);
        border: 1px solid var(--cdf-color-border);
        border-radius: var(--cdf-radius-lg);
        background: var(--cdf-color-surface);
        text-align: center;
        min-width: 0;
      }
      :host(.pet-card--active) {
        border: 2px solid var(--cdf-color-primary);
      }
      .pet-card__name {
        font-size: var(--cdf-font-size-sm);
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .pet-card__species {
        font-size: var(--cdf-font-size-xs);
        color: var(--cdf-color-text-muted);
      }
      .pet-card__active {
        font-size: var(--cdf-font-size-xs);
        font-weight: 600;
        color: var(--cdf-color-primary-text, var(--cdf-color-primary));
        min-height: 32px;
        display: inline-flex;
        align-items: center;
      }
    `,
  ],
})
export class PetCard {
  readonly pet = input.required<PetView>();
  readonly locale = input.required<PetLocale>();
  readonly active = input(false);
  /** False offline (online-only) or while another pet change is in flight. */
  readonly canUse = input(true);
  readonly busy = input(false);
  /** The pet key to make active. */
  readonly use = output<string>();

  protected readonly name = computed(
    () => this.pet().nickname ?? this.pet().names[this.locale()],
  );
  protected readonly chipKind = computed(() => petChipKind(this.pet()));
}
