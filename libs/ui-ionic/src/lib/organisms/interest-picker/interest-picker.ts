import { Component, ChangeDetectionStrategy, computed, input, output } from '@angular/core';
import { Icon, type IconName } from '../../atoms/icon/icon.js';

export interface InterestTopic {
  slug: string;
  name: string;
  iconName: IconName;
}

@Component({
  selector: 'cdf-interest-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    <div class="cdf-interests" role="group" aria-label="Interest topics">
      @for (t of topics(); track t.slug) {
      <button type="button" class="cdf-interests__chip"
        [class.cdf-interests__chip--on]="isOn()(t.slug)"
        [attr.aria-pressed]="isOn()(t.slug)"
        (click)="toggle(t.slug)">
        <cdf-icon [name]="t.iconName" size="sm" />
        <span>{{ t.name }}</span>
      </button>
      }
    </div>
  `,
  styleUrl: './interest-picker.scss',
})
export class InterestPicker {
  readonly topics = input.required<InterestTopic[]>();
  readonly selected = input<string[]>([]);
  readonly selectedChange = output<string[]>();

  protected readonly isOn = computed(() => {
    const set = new Set(this.selected());
    return (slug: string) => set.has(slug);
  });

  toggle(slug: string): void {
    const set = new Set(this.selected());
    if (set.has(slug)) set.delete(slug);
    else set.add(slug);
    this.selectedChange.emit([...set]);
  }
}
