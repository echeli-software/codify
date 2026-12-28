import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import type { SavingsGoal } from '@codify/api-client';
import { I18nService, TranslatePipe } from '@codify/i18n';
import { Icon, ItemSprite } from '@codify/ui-ionic';
import { SavingsProgress } from '../shared/savings-progress.component.js';
import { saleEndNote } from '../shared/shop-items.js';

/**
 * What the learner saves for (docs/08 §7), in the coins card on Today. When
 * the item can no longer be bought it is never shown: only an offer to pick
 * something new, which goes away for good when closed.
 */
@Component({
  selector: 'cdf-savings-goal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, ItemSprite, RouterLink, SavingsProgress, TranslatePipe],
  template: `
    @if (live(); as g) {
      <a
        class="goal"
        routerLink="/shop"
        [queryParams]="{ item: g.itemId }"
        data-testid="savings-goal"
      >
        <cdf-item-sprite
          [token]="g.spriteAssetId"
          [url]="g.spriteUrl"
          [size]="44"
          aria-hidden="true"
        />
        <span class="goal__copy">
          <strong>{{
            'student.savings.savingFor' | translate: { name: g.name }
          }}</strong>
          <cdf-savings-progress [coins]="coins()" [cost]="g.costCoins" />
          @if (until(); as note) {
            <small>{{ note }}</small>
          }
        </span>
      </a>
    } @else if (gone()) {
      <p class="goal" data-testid="savings-goal-gone">
        <a class="goal__copy goal__new" routerLink="/shop">{{
          'student.savings.pickNew' | translate
        }}</a>
        <button
          type="button"
          [attr.aria-label]="'student.savings.dismiss' | translate"
          (click)="dismiss.emit()"
        >
          <cdf-icon name="close" size="sm" />
        </button>
      </p>
    }
  `,
  styles: [
    `
      .goal {
        display: flex;
        align-items: center;
        gap: var(--cdf-space-3);
        margin: var(--cdf-space-3) 0 0;
        padding-top: var(--cdf-space-3);
        border-top: 1px solid var(--cdf-color-border);
        color: inherit;
        text-decoration: none;
      }
      .goal__copy {
        flex: 1;
        min-width: 0;
        display: grid;
        gap: 4px;
      }
      .goal__new {
        color: var(--cdf-color-primary);
        font-weight: 600;
        font-size: var(--cdf-font-size-sm);
      }
      small {
        color: var(--cdf-color-text-muted);
      }
      button {
        display: grid;
        place-items: center;
        width: 44px;
        height: 44px;
        margin: -8px -8px -8px 0;
        border: 0;
        border-radius: 50%;
        background: none;
        color: var(--cdf-color-text-muted);
        cursor: pointer;
      }
      a:focus-visible,
      button:focus-visible {
        outline: 2px solid var(--cdf-color-primary);
        outline-offset: 2px;
      }
    `,
  ],
})
export class SavingsGoalCard {
  private readonly i18n = inject(I18nService);

  readonly goal = input<SavingsGoal | null>(null);
  readonly gone = input(false);
  readonly coins = input.required<number>();
  /** The offer to pick something new was closed. */
  readonly dismiss = output<void>();

  /** A copy saved for offline can outlive the sale. */
  protected readonly live = computed(() => {
    const g = this.goal();
    const over =
      g?.availableUntil && Date.parse(g.availableUntil) <= Date.now();
    return over ? null : g;
  });
  protected readonly until = computed(() => {
    const g = this.live();
    return g ? saleEndNote(this.i18n, g) : null;
  });
}
