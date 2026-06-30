import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';
import { Icon, type IconName } from '../../atoms/icon/icon.js';

export type StartingLevel = 'NEW' | 'SOME' | 'EXPERIENCED';

export const SKILL_LEVELS: { value: StartingLevel; label: string; icon: IconName }[] = [
  { value: 'NEW', label: 'New to coding', icon: 'school' },
  { value: 'SOME', label: 'Some experience', icon: 'rocket' },
  { value: 'EXPERIENCED', label: 'Experienced', icon: 'trophy' },
];

@Component({
  selector: 'cdf-skill-level-step',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    <div class="cdf-levels" role="radiogroup" aria-label="Experience level">
      @for (l of levels; track l.value) {
      <button type="button" class="cdf-levels__opt" role="radio"
        [class.cdf-levels__opt--on]="value() === l.value"
        [attr.aria-checked]="value() === l.value"
        (click)="choose(l.value)">
        <cdf-icon [name]="l.icon" size="md" />
        <span>{{ l.label }}</span>
      </button>
      }
    </div>
  `,
  styleUrl: './skill-level-step.scss',
})
export class SkillLevelStep {
  protected readonly levels = SKILL_LEVELS;
  readonly value = input<StartingLevel | null>(null);
  readonly valueChange = output<StartingLevel>();

  choose(value: StartingLevel): void {
    this.valueChange.emit(value);
  }
}
