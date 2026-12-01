import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  inject,
  input,
} from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import { DEFAULT_SCENE_PET, type PetArt } from '@codify/avatar-art';
import { renderSpotSvg, type SpotScene } from './scenes.js';

/**
 * Small decorative scene starring the outlined pet (app vivo spec §5.5):
 * empty, error, offline and onboarding states. Always `aria-hidden` — the
 * surrounding text carries the meaning. 160 px, 200 px from 768 px up.
 * Idle motion is CSS-only and stops under reduced motion.
 *
 *   <cdf-spot-illustration scene="empty" />
 */
@Component({
  selector: 'cdf-spot-illustration',
  template: `<span class="cdf-spot__art" [innerHTML]="svg()"></span>`,
  styleUrl: './spot-illustration.scss',
  // The SVG is injected via innerHTML, so emulated encapsulation can't reach
  // it; every rule is scoped under `.cdf-spot` instead.
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cdf-spot',
    'aria-hidden': 'true',
    '[attr.data-scene]': 'scene()',
  },
})
export class SpotIllustration {
  readonly scene = input.required<SpotScene>();
  /** Until the user's active pet exists (project 3), the base Capybara. */
  readonly pet = input<PetArt>(DEFAULT_SCENE_PET);

  private readonly sanitizer = inject(DomSanitizer);

  // Safe: markup is built from fixed scene strings plus renderPetSvg, which
  // only interpolates enum-typed art fields and validated #rrggbb colours.
  protected readonly svg = computed<SafeHtml>(() =>
    this.sanitizer.bypassSecurityTrustHtml(renderSpotSvg(this.scene(), this.pet())),
  );
}
