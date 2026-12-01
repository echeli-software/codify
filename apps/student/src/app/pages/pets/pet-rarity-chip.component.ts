import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { PetAvailability, PetFamily, PetRarity } from '@codify/domain';
import { TranslatePipe } from '@codify/i18n';

/** What a pet's chip shows: its rarity, or EVENT for event entries. */
export type PetChipKind = PetRarity | 'EVENT';

/** Event entries (availability EVENT, or the events family once owned). */
export function petChipKind(e: {
  rarity: PetRarity;
  family: PetFamily;
  availability?: PetAvailability;
}): PetChipKind {
  return e.availability === 'EVENT' || e.family === 'events'
    ? 'EVENT'
    : e.rarity;
}

/**
 * The pet rarity pill, in the shop's rarity colours (COMMON gray, UNCOMMON
 * green, RARE blue, LEGENDARY gold) plus EVENT pink.
 */
@Component({
  selector: 'cdf-pet-rarity-chip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  host: { class: 'pet-chip', '[attr.data-kind]': 'kind()' },
  template: `{{
    (kind() === 'EVENT' ? 'student.pets.event' : 'ui.item.rarity.' + kind())
      | translate
  }}`,
  styles: [
    `
      :host {
        --chip: var(--cdf-color-text-muted);
        display: inline-block;
        padding: 1px 8px;
        border-radius: 999px;
        border: 1px solid color-mix(in srgb, var(--chip) 55%, transparent);
        background: color-mix(in srgb, var(--chip) 12%, transparent);
        color: var(--cdf-color-text);
        font-size: var(--cdf-font-size-xs);
        font-weight: 600;
        line-height: 1.5;
        white-space: nowrap;
      }
      :host([data-kind='UNCOMMON']) {
        --chip: var(--cdf-color-success);
      }
      :host([data-kind='RARE']) {
        --chip: var(--cdf-color-info);
      }
      :host([data-kind='LEGENDARY']) {
        --chip: var(--cdf-color-premium);
      }
      :host([data-kind='EVENT']) {
        --chip: #ec4899;
      }
    `,
  ],
})
export class PetRarityChip {
  readonly kind = input.required<PetChipKind>();
}
