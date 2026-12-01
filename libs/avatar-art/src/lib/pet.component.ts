import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  inject,
  input,
} from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import type { PetArt, RenderPetOptions } from './pet-art.types.js';
import { renderPetSvg } from './render-pet.js';

/**
 * Renders an outlined pet. Decorative by default (the SVG is aria-hidden);
 * label the surrounding element when the pet carries meaning.
 *
 * `<cdf-pet [art]="art" [size]="96" [animate]="true" mood="sleepy" />`
 */
@Component({
  selector: 'cdf-pet',
  template: `<span class="cdf-pet__art" [innerHTML]="svg()"></span>`,
  styleUrl: './pet-animations.scss',
  // The SVG is injected via innerHTML, so emulated encapsulation can't reach
  // it; the stylesheet is scoped by the `.cdf-pet-art` root class instead.
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cdf-pet',
    '[class.cdf-pet--still]': '!animate()',
    '[style.width.px]': 'size()',
    '[style.height.px]': 'size()',
  },
})
export class PetComponent {
  readonly art = input.required<PetArt>();
  /** Edge length in px. */
  readonly size = input(96);
  readonly animate = input(true);
  readonly mood = input<RenderPetOptions['mood']>();

  private readonly sanitizer = inject(DomSanitizer);

  // Safe: the markup is produced entirely by renderPetSvg from enum-typed art
  // fields and colours; no user-provided text reaches it.
  protected readonly svg = computed<SafeHtml>(() =>
    this.sanitizer.bypassSecurityTrustHtml(renderPetSvg(this.art(), { mood: this.mood() })),
  );
}
