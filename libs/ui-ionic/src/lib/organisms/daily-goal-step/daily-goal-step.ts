import { Component, ChangeDetectionStrategy, computed, input, output } from '@angular/core';

export interface GoalTier {
  xp: number;
  label: string;
  effort: string;
}

export const GOAL_TIERS: GoalTier[] = [
  { xp: 10, label: 'Casual', effort: '≈ 1 lesson · ~5 min a day' },
  { xp: 20, label: 'Regular', effort: '≈ 2 lessons · ~10 min a day' },
  { xp: 30, label: 'Serious', effort: '≈ 3 lessons · ~15 min a day' },
  { xp: 50, label: 'Intense', effort: '≈ 5 lessons · ~25 min a day' },
];

@Component({
  selector: 'cdf-daily-goal-step',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="cdf-goal" role="radiogroup" aria-label="Daily goal">
      @for (t of tiers; track t.xp) {
      <button type="button" class="cdf-goal__row" role="radio"
        [class.cdf-goal__row--on]="value() === t.xp"
        [attr.aria-checked]="value() === t.xp"
        (click)="valueChange.emit(t.xp)">
        <span class="cdf-goal__main">
          <span class="cdf-goal__label">{{ t.label }}@if (t.xp === 20) {<span class="cdf-goal__tag">Popular</span>}</span>
          <span class="cdf-goal__effort">{{ t.effort }}</span>
        </span>
        <span class="cdf-goal__xp">{{ t.xp }} XP</span>
      </button>
      }
    </div>
  `,
  styleUrl: './daily-goal-step.scss',
})
export class DailyGoalStep {
  protected readonly tiers = GOAL_TIERS;
  readonly value = input<number>(20);
  readonly valueChange = output<number>();
  protected readonly selectedLabel = computed(
    () => GOAL_TIERS.find((t) => t.xp === this.value())?.label ?? 'Regular',
  );
}
