import {
  Component,
  ChangeDetectionStrategy,
  computed,
  input,
  signal,
} from '@angular/core';
import { TranslatePipe } from '@codify/i18n';
import {
  DEFAULT_SCENE_PET,
  SPECIES_KEYS,
  type MonstroArt,
  type PetAccessory,
  type PetArt,
  type PetStage,
  type SpeciesKey,
} from '@codify/avatar-art';
import {
  parseCosmeticToken,
  type IdentityColorKey,
  type TrickKey,
} from '@codify/domain';
import { ItemSprite } from '@codify/ui-ionic/item-sprite';
import {
  PetPortrait,
  type PortraitIdentity,
} from '@codify/ui-ionic/pet-portrait';
import { Badge, type BadgeVariant } from '../../atoms/badge/badge.js';

export type ItemRarity = 'COMMON' | 'UNCOMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
export type PreviewSlot =
  | 'BACKGROUND'
  | 'FRAME'
  | 'PET_ACCESSORY'
  | 'EMOTE'
  | (string & {});

/** The parts of an `Item` the preview needs (admin form state or API row). */
export interface PreviewItem {
  name: string;
  slot: PreviewSlot;
  rarity?: ItemRarity;
  /**
   * `Item.spriteAssetId`: "habitat:sky", "frame:leaves", "trick:spin",
   * "petacc:laco", "color:#hex" (BACKGROUND/FRAME) or an uploaded Asset
   * id / URL.
   */
  spriteAssetId: string;
  /** Resolved URL of an uploaded sprite (BACKGROUND/FRAME). */
  spriteUrl?: string | null;
  costCoins?: number;
  requiredLevel?: number;
  isPremiumOnly?: boolean;
}

/** The body choices of the preview: the species plus the 4 monster bodies. */
export const PREVIEW_BODIES: readonly string[] = [
  ...SPECIES_KEYS,
  'monstro:round',
  'monstro:egg',
  'monstro:blob',
  'monstro:pear',
];
export const PREVIEW_STAGES: readonly PetStage[] = ['baby', 'teen', 'adult'];

const MONSTRO_BASE: Omit<MonstroArt, 'body'> = {
  kind: 'monstro',
  c1: '#8e7cc3',
  c2: '#5d4a96',
  material: 'none',
  rarePart: 'none',
  accessory: 'none',
  eyes: 'two',
  mouth: 'smile',
  top: 'none',
  pattern: 'none',
};

const RARITY_VARIANT: Record<ItemRarity, BadgeVariant> = {
  COMMON: 'neutral',
  UNCOMMON: 'success',
  RARE: 'info',
  EPIC: 'primary',
  LEGENDARY: 'premium',
};

/** The sample pet for a picker value (`capivara`, `monstro:egg`, ...). */
export function previewPetArt(body: string): PetArt {
  if (body.startsWith('monstro:'))
    return {
      ...MONSTRO_BASE,
      body: body.slice(8) as MonstroArt['body'],
    };
  return { ...DEFAULT_SCENE_PET, species: body as SpeciesKey };
}

/**
 * Admin preview of an `Item` on a sample pet: the same `cdf-pet-portrait`
 * the student app draws, so what the author sees is what students see.
 * Pick the species / stage, or toggle to "item only".
 *
 *   <cdf-item-sprite-preview [item]="form.value" />
 */
@Component({
  selector: 'cdf-item-sprite-preview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ItemSprite, PetPortrait, Badge, TranslatePipe],
  template: `
    <figure class="cdf-item-preview">
      <div class="cdf-item-preview__stage" [style.--stage-size.px]="size()">
        @if (onPet()) {
          <cdf-pet-portrait
            [identity]="identity()"
            variant="scene"
            [size]="size()"
            [own]="true"
          />
        } @else {
          <cdf-item-sprite
            [token]="item().spriteAssetId"
            [url]="item().spriteUrl"
            [size]="size()"
            [rarity]="item().rarity"
          />
        }
      </div>
      <figcaption class="cdf-item-preview__caption">
        <strong class="cdf-item-preview__name">{{
          item().name || ('ui.item.untitled' | translate)
        }}</strong>
        <span class="cdf-item-preview__meta">
          {{ 'ui.item.slot.' + item().slot | translate }}
          @if (item().rarity; as r) {
            <cdf-badge [variant]="rarityVariant(r)" [subtle]="true">{{
              'ui.item.rarity.' + r | translate
            }}</cdf-badge>
          }
          @if (item().isPremiumOnly) {
            <cdf-badge variant="premium">{{
              'billing.premiumOnly' | translate
            }}</cdf-badge>
          }
        </span>
        @if (
          item().costCoins !== undefined || item().requiredLevel !== undefined
        ) {
          <span class="cdf-item-preview__meta">
            @if (item().costCoins !== undefined) {
              {{ 'ui.item.cost' | translate: { value: item().costCoins } }}
            }
            @if (item().requiredLevel !== undefined) {
              ·
              {{
                'gamification.level.label'
                  | translate: { level: item().requiredLevel }
              }}
            }
          </span>
        }
      </figcaption>
      <div
        class="cdf-item-preview__toggle"
        role="group"
        [attr.aria-label]="'ui.item.previewMode' | translate"
      >
        <button
          type="button"
          [attr.aria-pressed]="onPet()"
          (click)="onPet.set(true)"
        >
          {{ 'ui.item.onPet' | translate }}
        </button>
        <button
          type="button"
          [attr.aria-pressed]="!onPet()"
          (click)="onPet.set(false)"
        >
          {{ 'ui.item.itemOnly' | translate }}
        </button>
      </div>
      @if (onPet()) {
        <div class="cdf-item-preview__pickers">
          <select
            class="form-select form-select-sm"
            data-testid="preview-species"
            [attr.aria-label]="'ui.item.previewSpecies' | translate"
            (change)="body.set($any($event.target).value)"
          >
            @for (b of bodies; track b) {
              <option [value]="b" [selected]="b === body()">
                {{ 'ui.item.body.' + bodyKey(b) | translate }}
              </option>
            }
          </select>
          <select
            class="form-select form-select-sm"
            data-testid="preview-stage"
            [attr.aria-label]="'ui.item.previewStage' | translate"
            (change)="stage.set($any($event.target).value)"
          >
            @for (g of stages; track g) {
              <option [value]="g" [selected]="g === stage()">
                {{ 'ui.item.stage.' + g | translate }}
              </option>
            }
          </select>
        </div>
      }
    </figure>
  `,
  styleUrl: './item-sprite-preview.scss',
})
export class ItemSpritePreview {
  readonly item = input.required<PreviewItem>();
  readonly size = input(200);

  protected readonly bodies = PREVIEW_BODIES;
  protected readonly stages = PREVIEW_STAGES;
  protected readonly onPet = signal(true);
  protected readonly body = signal<string>('capivara');
  protected readonly stage = signal<PetStage>('adult');

  /** The sample pet wearing / standing in the item, or the item alone. */
  protected readonly identity = computed<PortraitIdentity>(() => {
    const it = this.item();
    const ref = { spriteAssetId: it.spriteAssetId, spriteUrl: it.spriteUrl };
    const token = parseCosmeticToken(it.spriteAssetId);
    const onPet = this.onPet();
    let art = onPet ? previewPetArt(this.body()) : null;
    if (art && it.slot === 'PET_ACCESSORY' && token?.kind === 'petacc')
      art = { ...art, accessory: token.key as PetAccessory };
    return {
      displayName: it.name,
      pet: art ? { art, stage: this.stage() } : null,
      frame: it.slot === 'FRAME' ? ref : null,
      background: it.slot === 'BACKGROUND' ? ref : null,
      color: 'c12' as IdentityColorKey,
      trick:
        it.slot === 'EMOTE' && token?.kind === 'trick'
          ? (token.key as TrickKey)
          : null,
    };
  });

  protected bodyKey(b: string): string {
    return b.replace(':', '_');
  }

  protected rarityVariant(r: ItemRarity): BadgeVariant {
    return RARITY_VARIANT[r];
  }
}
