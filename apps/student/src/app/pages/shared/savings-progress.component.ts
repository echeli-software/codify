import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { LocalePipe, TranslatePipe } from '@codify/i18n';
import { AppProgressBar } from '@codify/ui-ionic';

/** Coins towards the savings goal: a bar and "120 of 250 coins". */
@Component({
  selector: 'cdf-savings-progress',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AppProgressBar, LocalePipe, TranslatePipe],
  template: `
    <cdf-app-progress-bar
      size="sm"
      [variant]="ready() ? 'success' : 'primary'"
      [value]="pct()"
      aria-hidden="true"
    />
    <span data-testid="savings-count">{{
      ready()
        ? ('student.savings.ready' | translate)
        : ('student.savings.progress'
          | translate
            : {
                have: (coins() | locale: 'number'),
                cost: (cost() | locale: 'number'),
              })
    }}</span>
  `,
  styles: [
    `
      :host {
        display: grid;
        gap: 4px;
        width: 100%;
        font-size: var(--cdf-font-size-sm);
      }
    `,
  ],
})
export class SavingsProgress {
  readonly coins = input.required<number>();
  readonly cost = input.required<number>();

  protected readonly ready = computed(() => this.coins() >= this.cost());
  protected readonly pct = computed(() =>
    this.ready() ? 100 : Math.floor((this.coins() / this.cost()) * 100),
  );
}
