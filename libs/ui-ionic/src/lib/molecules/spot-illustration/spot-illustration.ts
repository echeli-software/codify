import {
  ChangeDetectionStrategy,
  Component,
  InjectionToken,
  ViewEncapsulation,
  computed,
  inject,
  input,
  signal,
  type Signal,
} from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import { DEFAULT_SCENE_PET, type PetArt } from '@codify/avatar-art';
import { renderSpotSvg, type SpotScene } from './scenes.js';

/**
 * The pet every spot scene stars when no `[pet]` is passed. Apps provide
 * the learner's active pet (the student app: `ActivePetService`); the
 * default is the base Capybara.
 */
export const SPOT_SCENE_PET = new InjectionToken<Signal<PetArt>>(
  'SPOT_SCENE_PET',
  {
    providedIn: 'root',
    factory: () => signal<PetArt>(DEFAULT_SCENE_PET).asReadonly(),
  },
);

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
  /** Overrides `SPOT_SCENE_PET` (the learner's active pet). */
  readonly pet = input<PetArt | null>(null);

  private readonly sanitizer = inject(DomSanitizer);
  private readonly scenePet = inject(SPOT_SCENE_PET);

  // Safe: markup is built from fixed scene strings plus renderPetSvg, which
  // only interpolates enum-typed art fields and validated #rrggbb colours.
  protected readonly svg = computed<SafeHtml>(() =>
    this.sanitizer.bypassSecurityTrustHtml(renderSpotSvg(this.scene(), this.pet() ?? this.scenePet())),
  );
}
