import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { TranslatePipe } from '@codify/i18n';
import {
  CoinBadge,
  Icon,
  SpotIllustration,
  XpBadge,
} from '@codify/ui-ionic';

const RING_RADIUS = 36;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * Lesson completion card: "all done" illustration, an optional quiz score
 * ring (stroke-dashoffset animated 600 ms, decelerate) and the XP / coin
 * badges. The card fades up over 320 ms (emphasized easing). Reduced motion
 * is handled by the global guard (durations -> 0).
 */
@Component({
  selector: 'cdf-lesson-completion-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe, CoinBadge, Icon, SpotIllustration, XpBadge],
  host: {
    class: 'lcc',
    'data-testid': 'lesson-completed',
    '[attr.data-queued]': 'queued()',
  },
  template: `
    <cdf-spot-illustration scene="allDone" />
    @if (ringOffset() !== null) {
      <div class="lcc__ring" data-testid="score-ring-wrap">
        <svg viewBox="0 0 80 80" width="80" height="80" aria-hidden="true">
          <circle class="lcc__track" cx="40" cy="40" r="36" />
          <circle
            class="lcc__arc"
            data-testid="score-ring"
            cx="40"
            cy="40"
            r="36"
            [attr.stroke-dasharray]="circumference"
            [attr.stroke-dashoffset]="ringOffset()"
            [style.--lcc-from]="circumference"
          />
        </svg>
        <span class="lcc__pct">{{ rounded() }}%</span>
      </div>
    }
    <div class="lcc__status">
      <cdf-icon name="check-circle" size="md" />
      <span>{{
        (queued()
          ? 'student.lesson.savedOffline'
          : 'student.lesson.completed'
        ) | translate
      }}</span>
    </div>
    <div class="lcc__badges">
      @if (xp()) {
        <cdf-xp-badge [value]="xp()" size="sm" />
      }
      @if (coins()) {
        <cdf-coin-badge [value]="coins()" size="sm" />
      }
    </div>
  `,
  styles: [
    `
      @keyframes lcc-in {
        from {
          opacity: 0;
          transform: translateY(8px);
        }
        to {
          opacity: 1;
          transform: none;
        }
      }
      @keyframes lcc-ring {
        from {
          stroke-dashoffset: var(--lcc-from);
        }
      }
      :host {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--cdf-space-2);
        padding: var(--cdf-space-3);
        border-radius: var(--cdf-radius-lg, 16px);
        background: var(--cdf-color-surface);
        box-shadow: var(--cdf-shadow-2);
        animation: lcc-in 320ms var(--cdf-motion-easing-emphasized) both;
      }
      .lcc__ring {
        position: relative;
        width: 80px;
        height: 80px;
      }
      .lcc__ring svg {
        transform: rotate(-90deg);
      }
      .lcc__track,
      .lcc__arc {
        fill: none;
        stroke-width: 6;
      }
      .lcc__track {
        stroke: var(--cdf-color-border);
      }
      .lcc__arc {
        stroke: var(--cdf-color-success);
        stroke-linecap: round;
        animation: lcc-ring 600ms var(--cdf-motion-easing-decelerate) both;
      }
      .lcc__pct {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        font-weight: 700;
      }
      .lcc__status {
        display: inline-flex;
        align-items: center;
        gap: var(--cdf-space-2);
        font-weight: 600;
        color: var(--cdf-color-success);
      }
      :host([data-queued='true']) .lcc__status {
        color: var(--cdf-color-warning);
      }
      .lcc__badges {
        display: inline-flex;
        gap: var(--cdf-space-2);
      }
    `,
  ],
})
export class LessonCompletionCard {
  readonly xp = input(0);
  readonly coins = input(0);
  readonly queued = input(false);
  /** Quiz score 0..100; null for reading lessons (no ring). */
  readonly scorePct = input<number | null>(null);

  protected readonly circumference = RING_CIRCUMFERENCE;
  protected readonly rounded = computed(() =>
    Math.round(this.clamped() ?? 0),
  );
  private readonly clamped = computed(() => {
    const p = this.scorePct();
    return p === null ? null : Math.min(100, Math.max(0, p));
  });
  protected readonly ringOffset = computed(() => {
    const p = this.clamped();
    return p === null ? null : RING_CIRCUMFERENCE * (1 - p / 100);
  });
}
