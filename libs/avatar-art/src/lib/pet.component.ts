import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  OnDestroy,
} from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import type { TrickKey } from '@codify/domain';
import type { PetArt, PetStage, RenderPetOptions } from './pet-art.types.js';
import { isTrickKey, TRICK_MS } from './pet-tricks.js';
import { renderPetSvg } from './render-pet.js';

/**
 * Renders an outlined pet. Decorative by default (the SVG is aria-hidden);
 * label the surrounding element when the pet carries meaning.
 *
 * `<cdf-pet [art]="art" [size]="96" [animate]="true" mood="sleepy" />`
 */
export const PET_HOP_MS = 400;

function prefersReducedMotion(): boolean {
  if (typeof document === 'undefined') return true;
  if (document.documentElement.classList.contains('cdf-reduced-motion')) return true;
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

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
    '[class.cdf-pet--hop]': 'hopping()',
    '[class]': 'trickClass()',
    '[class.cdf-pet--silhouette]': 'silhouette()',
    '[style.width.px]': 'size()',
    '[style.height.px]': 'size()',
  },
})
export class PetComponent implements OnDestroy {
  readonly art = input.required<PetArt>();
  /** Edge length in px. */
  readonly size = input(96);
  readonly animate = input(true);
  readonly mood = input<RenderPetOptions['mood']>();
  /** Growth stage: baby and teen are smaller with bigger eyes. */
  readonly stage = input<PetStage>('adult');
  /**
   * `hop` plays a 400ms hop each time it is set; a trick key plays that trick
   * once for `TRICK_MS[key]` (nothing under reduced motion).
   */
  readonly reaction = input<'none' | 'hop' | TrickKey>('none');
  /** A dark, motionless outline (an undiscovered pet). */
  readonly silhouette = input(false);

  protected readonly hopping = signal(false);
  private hopTimer: ReturnType<typeof setTimeout> | null = null;
  protected readonly trick = signal<TrickKey | null>(null);
  protected readonly trickClass = computed(() => {
    const t = this.trick();
    return t ? `cdf-pet--trick-${t}` : '';
  });
  private trickTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    effect(() => {
      const r = this.reaction();
      if (this.silhouette()) return;
      if (r === 'hop') untracked(() => this.hop());
      else if (isTrickKey(r)) untracked(() => this.playTrick(r));
    });
  }

  ngOnDestroy(): void {
    if (this.hopTimer) clearTimeout(this.hopTimer);
    if (this.trickTimer) clearTimeout(this.trickTimer);
  }

  private playTrick(key: TrickKey): void {
    if (prefersReducedMotion()) return;
    if (this.trickTimer) clearTimeout(this.trickTimer);
    this.trick.set(key);
    this.trickTimer = setTimeout(() => {
      this.trickTimer = null;
      this.trick.set(null);
    }, TRICK_MS[key]);
  }

  private hop(): void {
    if (prefersReducedMotion()) return;
    if (this.hopTimer) clearTimeout(this.hopTimer);
    this.hopping.set(true);
    this.hopTimer = setTimeout(() => {
      this.hopTimer = null;
      this.hopping.set(false);
    }, PET_HOP_MS);
  }

  private readonly sanitizer = inject(DomSanitizer);

  // Safe: the markup is produced entirely by renderPetSvg from enum-typed art
  // fields and colours; no user-provided text reaches it.
  protected readonly svg = computed<SafeHtml>(() =>
    this.sanitizer.bypassSecurityTrustHtml(renderPetSvg(this.art(), { mood: this.mood(), stage: this.stage() })),
  );
}
