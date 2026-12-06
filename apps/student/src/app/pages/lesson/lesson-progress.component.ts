import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  untracked,
  viewChild,
} from '@angular/core';
import { MotionAndSoundService } from '@codify/gamification-engine';
import { TranslatePipe } from '@codify/i18n';

/**
 * Slim lesson progress bar (4 px, primary colour, standard easing); `bold`
 * is the 12 px pill used in the lesson header.
 * `value` is 0..1; bump `pulse` to replay a short glow on the fill
 * (e.g. after each quiz check). Reduced motion: no width transition and
 * no pulse.
 */
@Component({
  selector: 'cdf-lesson-progress',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  host: {
    '[class.lpb--reduced]': 'reduced()',
    '[class.lpb--bold]': 'bold()',
  },
  template: `
    <div
      class="lpb"
      role="progressbar"
      aria-valuemin="0"
      aria-valuemax="100"
      [attr.aria-valuenow]="rounded()"
      [attr.aria-label]="'student.lesson.progress' | translate"
    >
      <div
        #fill
        class="lpb__fill"
        data-testid="lesson-progress-fill"
        [style.width.%]="pct()"
      ></div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        position: sticky;
        top: 0;
        z-index: 1;
        height: 4px;
      }
      .lpb {
        height: 100%;
        overflow: hidden;
        background: color-mix(
          in srgb,
          var(--cdf-color-primary) 16%,
          transparent
        );
      }
      .lpb__fill {
        height: 100%;
        border-radius: 0 2px 2px 0;
        background: var(--cdf-color-primary);
        transition: width 240ms var(--cdf-motion-easing-standard, ease);
      }
      :host(.lpb--bold) {
        position: static;
        height: 12px;
      }
      :host(.lpb--bold) .lpb,
      :host(.lpb--bold) .lpb__fill {
        border-radius: 999px;
      }
      :host(.lpb--bold) .lpb__fill {
        min-width: 12px;
      }
      :host(.lpb--reduced) .lpb__fill {
        transition: none;
      }
      @media (prefers-reduced-motion: reduce) {
        .lpb__fill {
          transition: none;
        }
      }
    `,
  ],
})
export class LessonProgress {
  readonly value = input<number>(0);
  readonly pulse = input<number>(0);
  readonly bold = input(false);

  protected readonly reduced = inject(MotionAndSoundService).reducedMotion;
  private readonly fill = viewChild.required<ElementRef<HTMLElement>>('fill');

  protected readonly pct = computed(() => {
    const v = this.value();
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) * 100 : 0;
  });
  protected readonly rounded = computed(() => Math.round(this.pct()));

  constructor() {
    effect(() => {
      if (this.pulse() <= 0) return;
      untracked(() => this.playPulse());
    });
  }

  private playPulse(): void {
    if (this.reduced()) return;
    const el = this.fill().nativeElement;
    if (typeof el.animate !== 'function') return;
    el.animate(
      [
        { filter: 'brightness(1)' },
        { filter: 'brightness(1.4)', offset: 0.4 },
        { filter: 'brightness(1)' },
      ],
      { duration: 320, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
    );
  }
}
