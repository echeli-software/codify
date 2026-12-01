import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import { renderAvatarSvg } from '@codify/avatar-art';
import { normalizeAvatarConfig, type AvatarConfig } from '@codify/ui-core';
import type { AvatarConfigLike } from '../avatar-renderer/avatar-renderer.js';

/** A look field the grid can edit (everything but the version and seed). */
export type AvatarOptionField = Exclude<keyof AvatarConfig, 'v' | 'seed'>;

const COLOUR_FIELDS: ReadonlySet<AvatarOptionField> = new Set([
  'skinColor',
  'hairColor',
  'shirtColor',
]);

/**
 * Thumbnail crop of the 256-unit composite: hair needs the whole head
 * box, face details read better zoomed in, and the (small) Adventurer
 * earrings get a close-up of the visible ear.
 */
const FACE_VIEWBOX = '68 52 120 120';
const CROP: Partial<Record<AvatarOptionField, string>> = {
  hair: '44 14 168 168',
  earrings: '140 84 64 64',
};

/** Thumbnails kept per grid before the memo is flushed. */
const MEMO_LIMIT = 256;

let gridSeq = 0;

/**
 * One look field of the dressing room (spec §8): a grid of 56px
 * thumbnails, each the user's current avatar with only `field` set to that
 * option (`renderAvatarSvg`, cropped to the head). Colour fields show
 * swatches instead. `features` is a multi-toggle; every other field is a
 * radio group. Tiles use `content-visibility:auto`, so long grids (45
 * hairs) only paint what's on screen. Thumbnails are memoised per option
 * and look.
 *
 *   <cdf-avatar-option-grid [config]="look" field="mouth"
 *     [options]="ADVENTURER.mouth" [label]="'Mouth'" (pick)="setLook($event)" />
 */
@Component({
  selector: 'cdf-avatar-option-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-field]': 'field()' },
  template: `
    <div
      class="cdf-optgrid"
      [class.cdf-optgrid--swatches]="isColour()"
      [attr.role]="multi() ? 'group' : 'radiogroup'"
      [attr.aria-label]="label() || null"
    >
      @for (o of tiles(); track o.value) {
        <button
          type="button"
          class="cdf-optgrid__option"
          [class.cdf-optgrid__swatch]="isColour()"
          [attr.role]="multi() ? null : 'radio'"
          [attr.aria-checked]="multi() ? null : o.selected"
          [attr.aria-pressed]="multi() ? o.selected : null"
          [attr.aria-label]="o.label"
          [attr.data-value]="o.value"
          [style.background]="isColour() ? o.value : null"
          [disabled]="disabled()"
          (click)="choose(o.value)"
        >
          @if (o.thumb) {
            <span
              class="cdf-optgrid__thumb"
              aria-hidden="true"
              [innerHTML]="o.thumb"
            ></span>
          }
        </button>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .cdf-optgrid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(56px, 1fr));
        gap: 8px;
        max-width: 100%;
      }
      .cdf-optgrid--swatches {
        grid-template-columns: repeat(auto-fill, 44px);
        gap: 6px;
      }
      .cdf-optgrid__option {
        content-visibility: auto;
        contain-intrinsic-size: 56px 56px;
        justify-self: center;
        width: 56px;
        height: 56px;
        padding: 0;
        border-radius: 14px;
        border: 2px solid transparent;
        background: var(--cdf-color-surface-2, #eef1f6);
        box-shadow: 0 0 0 1px var(--cdf-color-border, #d9dce3);
        cursor: pointer;
        overflow: hidden;
        line-height: 0;
      }
      .cdf-optgrid__swatch {
        contain-intrinsic-size: 44px 44px;
        width: 44px;
        height: 44px;
        border-radius: 50%;
        border: 3px solid var(--cdf-color-surface, #fff);
      }
      .cdf-optgrid__option[aria-checked='true'],
      .cdf-optgrid__option[aria-pressed='true'] {
        border-color: var(--cdf-color-surface, #fff);
        box-shadow: 0 0 0 3px var(--cdf-color-primary, #5b8def);
      }
      .cdf-optgrid__option:focus-visible {
        outline: 2px solid var(--cdf-color-primary, #5b8def);
        outline-offset: 3px;
      }
      .cdf-optgrid__option:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
      .cdf-optgrid__thumb {
        display: block;
        width: 100%;
        height: 100%;
      }
      .cdf-optgrid__thumb ::ng-deep svg {
        display: block;
        width: 100%;
        height: 100%;
      }
    `,
  ],
})
export class AvatarOptionGrid {
  /** The current look; each thumbnail changes only `field`. */
  readonly config = input<AvatarConfigLike | null>(null);
  readonly field = input.required<AvatarOptionField>();
  /** Allow-listed values for `field`, in display order. */
  readonly options = input.required<readonly string[]>();
  /** Accessible names per option (same order); defaults to the value. */
  readonly labels = input<readonly string[] | null>(null);
  /** Accessible name of the whole group. */
  readonly label = input('');
  readonly disabled = input(false);

  /** The patch to apply, e.g. `{ mouth: 'variant05' }`. */
  readonly pick = output<Partial<AvatarConfig>>();

  private readonly sanitizer = inject(DomSanitizer);
  private readonly uid = `cdf-optgrid${++gridSeq}`;
  private readonly memo = new Map<string, SafeHtml>();

  protected readonly isColour = computed(() => COLOUR_FIELDS.has(this.field()));
  protected readonly multi = computed(() => this.field() === 'features');
  private readonly look = computed(() => normalizeAvatarConfig(this.config()));

  protected readonly tiles = computed(() => {
    const look = this.look();
    const field = this.field();
    const labels = this.labels();
    const current = look[field];
    return this.options().map((value, i) => ({
      value,
      label: labels?.[i] ?? value,
      selected: Array.isArray(current)
        ? current.includes(value)
        : current === value,
      thumb: this.isColour() ? null : this.thumb(look, field, value, i),
    }));
  });

  protected choose(value: string): void {
    const field = this.field();
    if (field === 'features') {
      const now = this.look().features;
      this.pick.emit({
        features: now.includes(value)
          ? now.filter((f) => f !== value)
          : [...now, value],
      });
      return;
    }
    this.pick.emit({ [field]: value } as Partial<AvatarConfig>);
  }

  /** The look with only `field` changed (a feature tile shows just it). */
  private thumb(
    look: AvatarConfig,
    field: AvatarOptionField,
    value: string,
    index: number,
  ): SafeHtml {
    const config = { ...look, [field]: field === 'features' ? [value] : value };
    const key = JSON.stringify(config);
    const hit = this.memo.get(key);
    if (hit) return hit;
    const svg = renderAvatarSvg(
      config,
      {},
      { idPrefix: `${this.uid}-${field}-${index}` },
    ).replace(
      'viewBox="0 0 256 256"',
      `viewBox="${CROP[field] ?? FACE_VIEWBOX}"`,
    );
    if (this.memo.size >= MEMO_LIMIT) this.memo.clear();
    const safe = this.sanitizer.bypassSecurityTrustHtml(svg);
    this.memo.set(key, safe);
    return safe;
  }
}
