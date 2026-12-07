import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IDENTITY_COLORS,
  parseCosmeticToken,
  type IdentityColorKey,
} from '@codify/domain';
import type { IdentitySlot } from '@codify/api-client';
import { TranslatePipe } from '@codify/i18n';
import {
  ItemSprite,
  PetPortrait,
  type PortraitIdentity,
} from '@codify/ui-ionic';

/** The Look slots are the identity slots (`IDENTITY_SLOTS`). */
export type LookSlot = IdentitySlot;

export interface LookOwnedItem {
  id: string;
  name: string;
  /** `frame:<key>` / `habitat:<key>` / `trick:<key>` (or an upload ref). */
  token: string;
}

export interface LookOwned {
  slot: LookSlot;
  items: LookOwnedItem[];
}

export interface LookEquip {
  slot: LookSlot;
  itemId: string | null;
}

const COLORS = Object.entries(IDENTITY_COLORS) as [IdentityColorKey, string][];

const ORDER: { slot: LookSlot; label: string }[] = [
  { slot: 'FRAME', label: 'student.pets.look.frame' },
  { slot: 'BACKGROUND', label: 'student.pets.look.habitat' },
  { slot: 'EMOTE', label: 'student.pets.look.trick' },
];

/**
 * "Look" on Meus pets (spec §6): a portrait preview, three pickers
 * (frame, habitat, trick), "None" first, each with a link to the shop for
 * that slot, and the 12 free identity colours (spec §5.1). Presentational:
 * picking previews at once and emits `equip` / `color`; the page does the
 * write (equips online or queued; the colour is online-only, so its
 * swatches are disabled offline).
 */
@Component({
  selector: 'cdf-look-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ItemSprite, PetPortrait, TranslatePipe],
  host: { class: 'look', 'data-testid': 'look-panel' },
  template: `
    <h2 class="look__title">{{ 'student.pets.look.title' | translate }}</h2>
    @if (offline()) {
      <p class="look__muted" role="status" data-testid="look-offline">
        {{ 'student.pets.look.offline' | translate }}
      </p>
    }
    <div class="look__body">
      <cdf-pet-portrait
        class="look__preview"
        variant="card"
        [size]="120"
        [identity]="preview()"
      />
      <div class="look__pickers">
        @for (g of groups(); track g.slot) {
          <div
            class="look__group"
            role="group"
            [attr.data-slot]="g.slot"
            [attr.aria-label]="g.label | translate"
          >
            <span class="look__label">{{ g.label | translate }}</span>
            <div class="look__row">
              <button
                type="button"
                class="look__opt look__opt--none"
                data-option="none"
                [attr.aria-pressed]="g.selected === null"
                (click)="pick(g.slot, null)"
              >
                {{ 'student.pets.look.none' | translate }}
              </button>
              @for (it of g.items; track it.id) {
                <button
                  type="button"
                  class="look__opt"
                  [attr.data-option]="it.id"
                  [attr.aria-pressed]="g.selected === it.id"
                  [attr.aria-label]="it.name"
                  [attr.title]="it.name"
                  (click)="pick(g.slot, it.id)"
                >
                  <cdf-item-sprite [token]="it.token" [size]="36" />
                </button>
              }
              <a
                class="look__shop"
                routerLink="/shop"
                [queryParams]="{ slot: g.slot }"
              >
                {{ 'student.pets.look.moreInShop' | translate }}
              </a>
            </div>
          </div>
        }
        <div
          class="look__group"
          role="group"
          data-slot="COLOR"
          [attr.aria-label]="'student.pets.look.color' | translate"
        >
          <span class="look__label">{{
            'student.pets.look.color' | translate
          }}</span>
          <div class="look__row">
            @for (c of colors; track c[0]) {
              <button
                type="button"
                class="look__swatch"
                [attr.data-color]="c[0]"
                [style.background]="c[1]"
                [attr.aria-pressed]="selectedColor() === c[0]"
                [attr.aria-label]="
                  'student.pets.look.colorNames.' + c[0] | translate
                "
                [attr.title]="
                  'student.pets.look.colorNames.' + c[0] | translate
                "
                [disabled]="offline()"
                (click)="pickColor(c[0])"
              ></button>
            }
          </div>
          @if (offline()) {
            <span class="look__muted" data-testid="look-color-offline">{{
              'student.pets.look.colorOffline' | translate
            }}</span>
          }
          @if (habitatWorn()) {
            <span class="look__muted" data-testid="look-color-covered">{{
              'student.pets.look.colorCovered' | translate
            }}</span>
          }
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
        gap: var(--cdf-space-2);
        border: 1px solid var(--cdf-color-border);
        border-radius: 14px;
        padding: var(--cdf-space-3);
        background: var(--cdf-color-surface);
      }
      .look__title {
        margin: 0;
        font-size: var(--cdf-font-size-md);
      }
      .look__muted {
        margin: 0;
        color: var(--cdf-color-text-muted);
        font-size: var(--cdf-font-size-sm);
      }
      .look__body {
        display: flex;
        flex-wrap: wrap;
        gap: var(--cdf-space-3);
        align-items: flex-start;
      }
      .look__pickers {
        flex: 1 1 240px;
        display: flex;
        flex-direction: column;
        gap: var(--cdf-space-2);
        min-width: 0;
      }
      .look__group {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .look__label {
        font-size: var(--cdf-font-size-sm);
        font-weight: 600;
      }
      .look__row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .look__opt {
        min-width: 44px;
        min-height: 44px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border: 2px solid var(--cdf-color-border);
        background: var(--cdf-color-surface);
        color: var(--cdf-color-text);
        border-radius: 12px;
        padding: 2px 10px;
        font: inherit;
        font-size: var(--cdf-font-size-sm);
        cursor: pointer;
      }
      .look__opt[aria-pressed='true'] {
        border-color: var(--cdf-color-primary);
      }
      .look__opt:focus-visible,
      .look__shop:focus-visible {
        outline: 2px solid var(--cdf-color-primary);
        outline-offset: 2px;
      }
      .look__swatch {
        width: 44px;
        height: 44px;
        border-radius: 50%;
        border: 3px solid var(--cdf-color-surface);
        box-shadow: 0 0 0 2px var(--cdf-color-border);
        padding: 0;
        cursor: pointer;
      }
      .look__swatch[aria-pressed='true'] {
        box-shadow: 0 0 0 3px var(--cdf-color-text);
      }
      .look__swatch:disabled {
        cursor: not-allowed;
        opacity: 0.5;
      }
      .look__swatch:focus-visible {
        outline: 2px solid var(--cdf-color-primary);
        outline-offset: 3px;
      }
      .look__shop {
        color: var(--cdf-color-primary);
        font-size: var(--cdf-font-size-sm);
        font-weight: 600;
        margin-left: auto;
      }
    `,
  ],
})
export class LookPanel {
  readonly identity = input.required<PortraitIdentity>();
  readonly owned = input.required<LookOwned[]>();
  /** Offline: picks still emit (the page queues them). */
  readonly offline = input(false);
  readonly equip = output<LookEquip>();
  /** A colour pick (online only). */
  readonly color = output<IdentityColorKey>();

  protected readonly colors = COLORS;
  /** A colour pick not yet reflected in `identity`. */
  private readonly pickedColor = signal<IdentityColorKey | null>(null);
  protected readonly selectedColor = computed(
    () => this.pickedColor() ?? this.identity().color,
  );

  /** Picks not yet reflected in `identity` (shown at once). */
  private readonly picked = signal<Partial<Record<LookSlot, string | null>>>(
    {},
  );

  constructor() {
    // A new identity (the write landed, or the page reverted it) is the truth.
    effect(() => {
      this.identity();
      this.picked.set({});
      this.pickedColor.set(null);
    });
  }

  /**
   * A habitat fills the portrait, so the colour only shows without one:
   * say so, or a colour pick looks like it did nothing.
   */
  protected readonly habitatWorn = computed(
    () => this.selectedOf('BACKGROUND') !== null,
  );

  private itemsOf(slot: LookSlot): LookOwnedItem[] {
    return this.owned().find((o) => o.slot === slot)?.items ?? [];
  }

  /** The item id worn per `identity` (matched by sprite token). */
  private wornId(slot: LookSlot): string | null {
    const id = this.identity();
    const token =
      slot === 'FRAME'
        ? id.frame?.spriteAssetId
        : slot === 'BACKGROUND'
          ? id.background?.spriteAssetId
          : id.trick
            ? `trick:${id.trick}`
            : null;
    return token
      ? (this.itemsOf(slot).find((i) => i.token === token)?.id ?? null)
      : null;
  }

  private selectedOf(slot: LookSlot): string | null {
    const p = this.picked();
    return slot in p ? (p[slot] ?? null) : this.wornId(slot);
  }

  protected readonly groups = computed(() =>
    ORDER.map(({ slot, label }) => ({
      slot,
      label,
      items: this.itemsOf(slot),
      selected: this.selectedOf(slot),
    })),
  );

  protected readonly preview = computed<PortraitIdentity>(() => {
    const base = this.identity();
    const token = (slot: LookSlot) => {
      const sel = this.selectedOf(slot);
      return sel
        ? (this.itemsOf(slot).find((i) => i.id === sel) ?? null)
        : null;
    };
    const frame = token('FRAME');
    const bg = token('BACKGROUND');
    const trick = parseCosmeticToken(token('EMOTE')?.token);
    return {
      ...base,
      color: this.selectedColor(),
      frame: frame ? { spriteAssetId: frame.token } : null,
      background: bg ? { spriteAssetId: bg.token } : null,
      trick: trick?.kind === 'trick' ? trick.key : null,
    };
  });

  protected pickColor(key: IdentityColorKey): void {
    if (this.offline() || this.selectedColor() === key) return;
    this.pickedColor.set(key);
    this.color.emit(key);
  }

  protected pick(slot: LookSlot, itemId: string | null): void {
    if (this.selectedOf(slot) === itemId) return;
    this.picked.update((p) => ({ ...p, [slot]: itemId }));
    this.equip.emit({ slot, itemId });
  }
}
