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
import { AppButton, Icon, ItemSprite } from '@codify/ui-ionic';
import { PetRarityChip, petChipKind } from './pet-rarity-chip.component.js';

/** An owned pet accessory (a PET_ACCESSORY item) a pet can wear. */
export interface PetAccessoryChoice {
  id: string;
  name: string;
  /** `petacc:<key>`. */
  token: string;
}

/**
 * One owned pet in "Meus pets": art, name, rarity, "Usar este" and, on pets
 * with no built-in accessory, the owned shop accessories to wear.
 */
@Component({
  selector: 'cdf-pet-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PetComponent,
    AppButton,
    Icon,
    ItemSprite,
    PetRarityChip,
    TranslatePipe,
  ],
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
        class="pet-card__use"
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
    @if (growingWith(); as who) {
      <span class="pet-card__growing" data-testid="pet-growing-with">
        {{ 'student.pets.mentor.growingWith' | translate: { name: who } }}
      </span>
    }
    @if (!active() && pet().stage !== 'adult') {
      <cdf-app-button
        class="pet-card__mentor"
        kind="ghost"
        size="sm"
        [sentence]="true"
        data-testid="pet-mentor"
        [disabled]="!canUse() || busy()"
        [attr.title]="canUse() ? null : ('student.pets.onlineOnly' | translate)"
        (buttonClick)="mentor.emit(mentored() ? null : pet().key)"
      >
        {{
          (mentored()
            ? 'student.pets.mentor.clear'
            : 'student.pets.mentor.choose'
          ) | translate
        }}
      </cdf-app-button>
    }
    @if (slotFree() && accessories().length) {
      <div
        class="pet-card__acc"
        role="group"
        data-testid="pet-accessories"
        [attr.aria-label]="
          'student.pets.accessoryFor' | translate: { name: name() }
        "
      >
        <span class="pet-card__acc-label" aria-hidden="true">
          {{ 'student.pets.accessory' | translate }}
        </span>
        <div class="pet-card__acc-row">
          <button
            type="button"
            class="pet-card__acc-btn"
            data-accessory="none"
            [attr.aria-pressed]="!pet().accessoryItemId"
            [attr.aria-label]="'student.pets.accessoryNone' | translate"
            [attr.title]="'student.pets.accessoryNone' | translate"
            [disabled]="!canWear() || wearing()"
            (click)="choose(null)"
          >
            <cdf-icon name="close" size="xs" />
          </button>
          @for (a of accessories(); track a.id) {
            <button
              type="button"
              class="pet-card__acc-btn"
              [attr.data-accessory]="a.id"
              [attr.aria-pressed]="pet().accessoryItemId === a.id"
              [attr.aria-label]="a.name"
              [attr.title]="a.name"
              [disabled]="!canWear() || wearing()"
              (click)="choose(a.id)"
            >
              <cdf-item-sprite [token]="a.token" [size]="30" />
            </button>
          }
        </div>
      </div>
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
      .pet-card__acc {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        margin-top: var(--cdf-space-1, 4px);
        width: 100%;
      }
      .pet-card__acc-label {
        font-size: var(--cdf-font-size-xs);
        color: var(--cdf-color-text-muted);
      }
      .pet-card__acc-row {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 4px;
      }
      .pet-card__acc-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        padding: 0;
        border: 1px solid var(--cdf-color-border);
        border-radius: var(--cdf-radius-md, 8px);
        background: var(--cdf-color-surface);
        color: var(--cdf-color-text-muted);
        cursor: pointer;
      }
      .pet-card__acc-btn[aria-pressed='true'] {
        border: 2px solid var(--cdf-color-primary);
        color: var(--cdf-color-primary);
      }
      .pet-card__acc-btn:disabled {
        cursor: default;
        opacity: 0.6;
      }
      .pet-card__acc-btn:focus-visible {
        outline: 2px solid var(--cdf-color-primary);
        outline-offset: 2px;
      }
      /* "Usar este" on one line, even in a 3-up grid at 430px. */
      :host ::ng-deep .pet-card__use ion-button.cdf-button--sentence {
        --padding-start: 10px;
        --padding-end: 10px;
        white-space: nowrap;
      }
      :host
        ::ng-deep
        .pet-card__use
        ion-button.cdf-button--sentence::part(native) {
        white-space: nowrap;
      }
      .pet-card__growing {
        font-size: var(--cdf-font-size-xs);
        color: var(--cdf-color-text-muted);
      }
      :host ::ng-deep .pet-card__mentor ion-button.cdf-button--sentence {
        --padding-start: 8px;
        --padding-end: 8px;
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
  /** This pet is the stored mentor choice. */
  readonly mentored = input(false);
  /**
   * Who this pet grows with now (the active adult pet's name), or null: set
   * only on the card that receives the XP while the active pet is adult.
   */
  readonly growingWith = input<string | null>(null);
  /** The pet key to mentor, or null to return to the automatic pick. */
  readonly mentor = output<string | null>();
  /** Owned pet accessories (shown only when the pet has no built-in one). */
  readonly accessories = input<PetAccessoryChoice[]>([]);
  /** False offline (online-only) or while another pet change is in flight. */
  readonly canWear = input(true);
  /** This pet's accessory change is in flight. */
  readonly wearing = input(false);
  /** The accessory item to wear, or null to take it off. */
  readonly wear = output<string | null>();

  /**
   * A shop accessory fits: the pet wears one already, or its catalog art has
   * no built-in accessory (the server applies a worn one only then).
   */
  protected readonly slotFree = computed(
    () => !!this.pet().accessoryItemId || this.pet().art.accessory === 'none',
  );

  protected readonly name = computed(
    () => this.pet().nickname ?? this.pet().names[this.locale()],
  );
  protected readonly chipKind = computed(() => petChipKind(this.pet()));

  protected choose(itemId: string | null): void {
    if (itemId === (this.pet().accessoryItemId ?? null)) return;
    this.wear.emit(itemId);
  }
}
