import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import type { PetGrowth } from '@codify/api-client';
import type { RewardToastEvent } from '@codify/gamification-engine';
import { I18nService, TranslatePipe } from '@codify/i18n';
import { CoinBadge, Icon, SpotIllustration, XpBadge } from '@codify/ui-ionic';
import { rewardCardLines } from '../../components/reward-lines.js';

const RING_RADIUS = 36;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * Lesson completion card: "all done" illustration, an optional quiz score
 * ring (stroke-dashoffset animated 600 ms, decelerate) and the XP / coin
 * badges. The card fades up over 320 ms (emphasized easing). Reduced motion
 * is handled by the global guard (durations -> 0).
 *
 * It lives in the lesson footer, so it is a compact row (illustration 72 px,
 * ring 56 px, status + rewards) about 88 px tall on phones; from 768 px the
 * illustration / ring grow (112 / 80 px) and the card stops filling the row,
 * so the next-lesson button sits beside it when the footer has room.
 *
 * It is where a lesson reward is drawn: the toast stays away while the card
 * is on screen, and its extra lines (quests, bonuses, boost, …) are here.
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
        <svg viewBox="0 0 80 80" aria-hidden="true">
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
    <div class="lcc__info">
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
      @if (growth(); as g) {
        <div
          class="lcc__pet"
          data-testid="pet-growth"
          [attr.data-grew]="g.grew"
        >
          <span>{{ g.key | translate: g.params }}</span>
          @if (!g.grew && g.pct !== null) {
            <span class="lcc__bar" aria-hidden="true">
              <span [style.width.%]="g.pct"></span>
            </span>
          }
        </div>
      }
      @if (lines().length > 0) {
        <ul class="lcc__lines" [class.lcc__lines--all]="expanded()">
          @for (line of lines(); track $index) {
            <li
              [class.lcc__muted]="line.muted"
              [attr.data-testid]="'card-reward-' + line.kind"
            >
              {{ line.text }}
            </li>
          }
        </ul>
        @if (lines().length > PHONE_LINES) {
          <button
            type="button"
            class="lcc__more"
            data-testid="card-reward-more"
            [attr.aria-expanded]="expanded()"
            (click)="expanded.set(!expanded())"
          >
            {{
              (expanded()
                ? 'student.lesson.fewerRewards'
                : 'student.lesson.moreRewards'
              ) | translate: { count: lines().length - PHONE_LINES }
            }}
          </button>
        }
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
        align-items: center;
        gap: var(--cdf-space-3);
        flex: 1 1 100%;
        max-width: 480px;
        min-width: 0;
        padding: var(--cdf-space-2) var(--cdf-space-3);
        border-radius: var(--cdf-radius-lg, 16px);
        background: var(--cdf-color-surface);
        box-shadow: var(--cdf-shadow-2);
        animation: lcc-in 320ms var(--cdf-motion-easing-emphasized) both;
      }
      cdf-spot-illustration {
        flex: none;
        width: 72px;
        height: 72px;
      }
      .lcc__ring {
        position: relative;
        flex: none;
        width: 56px;
        height: 56px;
      }
      .lcc__ring svg {
        display: block;
        width: 100%;
        height: 100%;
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
        font-size: var(--cdf-font-size-sm);
        font-weight: 700;
      }
      .lcc__info {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: var(--cdf-space-1);
        min-width: 0;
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
        flex-wrap: wrap;
        gap: var(--cdf-space-2);
      }
      .lcc__pet {
        display: flex;
        flex-direction: column;
        gap: 4px;
        align-self: stretch;
        font-size: var(--cdf-font-size-sm);
      }
      .lcc__pet[data-grew='true'] {
        font-weight: 700;
        color: var(--cdf-color-primary);
      }
      .lcc__bar {
        height: 6px;
        border-radius: 999px;
        background: var(--cdf-color-border);
        overflow: hidden;
      }
      .lcc__bar span {
        display: block;
        height: 100%;
        border-radius: inherit;
        background: var(--cdf-color-success);
        animation: lcc-grow 600ms var(--cdf-motion-easing-decelerate) both;
      }
      @keyframes lcc-grow {
        from {
          width: 0;
        }
      }
      .lcc__lines {
        display: flex;
        flex-direction: column;
        gap: 2px;
        align-self: stretch;
        margin: 0;
        padding: 0;
        list-style: none;
        font-size: var(--cdf-font-size-sm);
        font-weight: 600;
      }
      .lcc__lines--all {
        max-height: 40vh;
        overflow-y: auto;
      }
      .lcc__muted {
        font-weight: 400;
        color: var(--cdf-color-text-muted);
      }
      .lcc__more {
        min-height: 44px;
        margin: -8px 0;
        padding: 0;
        border: 0;
        background: none;
        color: var(--cdf-color-primary);
        font: inherit;
        font-size: var(--cdf-font-size-sm);
        font-weight: 600;
        cursor: pointer;
      }
      .lcc__more:focus-visible {
        outline: 2px solid var(--cdf-color-primary);
        outline-offset: 2px;
      }
      /* Phones: two extra lines (PHONE_LINES), the rest on request. */
      @media (max-width: 767px) {
        .lcc__lines:not(.lcc__lines--all) li:nth-child(n + 3) {
          display: none;
        }
      }
      @media (min-width: 768px) {
        .lcc__more {
          display: none;
        }
        :host {
          flex: 0 1 auto;
          padding: var(--cdf-space-3) var(--cdf-space-4);
          gap: var(--cdf-space-4);
        }
        cdf-spot-illustration {
          width: 112px;
          height: 112px;
        }
        .lcc__ring {
          width: 80px;
          height: 80px;
        }
        .lcc__pct {
          font-size: var(--cdf-font-size-md);
        }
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
  /** The pet that grew with this completion. */
  readonly pet = input<PetGrowth | null>(null);

  /** The reward of a fresh completion: its extra lines (docs/07 §11). */
  readonly reward = input<RewardToastEvent | null>(null);

  private readonly i18n = inject(I18nService);
  protected readonly PHONE_LINES = 2;
  protected readonly expanded = linkedSignal({
    source: this.reward,
    computation: () => false,
  });
  protected readonly lines = computed(() => {
    const r = this.reward();
    this.i18n.currentLocale();
    return r ? rewardCardLines(r, (k, p) => this.i18n.t(k, p)) : [];
  });
  protected readonly growth = computed(() => {
    const p = this.pet();
    if (!p || p.gained <= 0) return null;
    const stage = (s: PetGrowth['stage']) =>
      this.i18n.t(`student.pets.stage.${s}`);
    const name = p.nickname ?? p.names[this.i18n.currentLocale()];
    if (p.grewFrom)
      return {
        grew: true,
        key: 'student.lesson.petGrew',
        params: { name, stage: stage(p.stage) },
        pct: null,
      };
    if (p.nextStageXp === null) return null;
    return {
      grew: false,
      key: 'student.lesson.petGrowth',
      params: {
        name,
        gained: p.gained,
        left: p.nextStageXp - p.xp,
        stage: stage(p.stage === 'baby' ? 'teen' : 'adult'),
      },
      pct: ((p.xp - p.stageStartXp) / (p.nextStageXp - p.stageStartXp)) * 100,
    };
  });

  protected readonly circumference = RING_CIRCUMFERENCE;
  protected readonly rounded = computed(() => Math.round(this.clamped() ?? 0));
  private readonly clamped = computed(() => {
    const p = this.scorePct();
    return p === null ? null : Math.min(100, Math.max(0, p));
  });
  protected readonly ringOffset = computed(() => {
    const p = this.clamped();
    return p === null ? null : RING_CIRCUMFERENCE * (1 - p / 100);
  });
}
