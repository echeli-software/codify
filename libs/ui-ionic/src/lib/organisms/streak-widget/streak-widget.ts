import {
  Component,
  ChangeDetectionStrategy,
  computed,
  inject,
  input,
} from '@angular/core';
import { I18nService, TranslatePipe } from '@codify/i18n';
import { Icon } from '../../atoms/icon/icon.js';
import { StreakChip } from '../../molecules/streak-chip/streak-chip.js';

let streakWidgetSeq = 0;

export interface StreakDay {
  /** ISO date `YYYY-MM-DD` */
  date: string;
  /** True if the user completed at least one lesson that day. */
  completed: boolean;
  /** True if the day was a missed day saved by a freeze. */
  frozen?: boolean;
}

/**
 * The learner's week: a dot per day with its weekday, and what the streak
 * earns next. Used on Today. Freezes apply by themselves (docs/10 §1), so
 * there is nothing to press.
 *
 * Presentational: pass the last days, oldest first and ending today.
 */
@Component({
  selector: 'cdf-streak-widget',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, StreakChip, TranslatePipe],
  template: `
    <section class="cdf-streak-widget" [attr.aria-labelledby]="headingId">
      <header class="cdf-streak-widget__header">
        <h2 [id]="headingId" class="cdf-streak-widget__title">
          {{ 'ui.streak.title' | translate }}
        </h2>
        @if (showCount()) {
          <cdf-streak-chip
            [days]="currentDays()"
            [freezes]="freezes()"
            [showLabel]="false"
          />
        } @else if (freezes()) {
          <span
            class="cdf-streak-widget__freezes"
            role="img"
            [attr.aria-label]="
              'ui.streak.freezes' | translate: { count: freezes() }
            "
          >
            ❄ {{ freezes() }}
          </span>
        }
      </header>

      <ol
        class="cdf-streak-widget__week"
        [attr.aria-label]="
          'ui.streak.lastDays' | translate: { count: week().length }
        "
      >
        @for (day of days(); track day.date) {
          <li
            class="cdf-streak-widget__day"
            [class.cdf-streak-widget__day--done]="day.completed"
            [class.cdf-streak-widget__day--frozen]="day.frozen"
            [class.cdf-streak-widget__day--today]="day.today"
            [attr.aria-label]="
              'ui.streak.dayState.' + day.state | translate: { date: day.long }
            "
            [title]="
              'ui.streak.dayState.' + day.state | translate: { date: day.long }
            "
          >
            <span class="cdf-streak-widget__dot">
              @if (day.completed) {
                <cdf-icon name="flame" size="xs" />
              } @else if (day.frozen) {
                ❄
              }
            </span>
            <span class="cdf-streak-widget__day-label">{{ day.short }}</span>
          </li>
        }
      </ol>

      <footer class="cdf-streak-widget__footer">
        <p class="cdf-streak-widget__msg">
          {{ message().key | translate: message().params }}
        </p>
      </footer>
    </section>
  `,
  styleUrl: './streak-widget.scss',
})
export class StreakWidget {
  readonly currentDays = input.required<number>();
  readonly freezes = input<number | null>(0);
  readonly week = input.required<StreakDay[]>();
  /** Off when the page already shows the count: only the freezes stay. */
  readonly showCount = input(true);
  /** The streak length that earns the next adoption invite, when known. */
  readonly nextInviteAt = input<number | null>(null);

  private readonly i18n = inject(I18nService);
  protected readonly headingId = `cdf-streak-heading-${++streakWidgetSeq}`;

  protected readonly days = computed(() => {
    const locale = this.i18n.currentLocale();
    // The keys are the learner's local days: format them as they are.
    const name = (iso: string, weekday: 'short' | 'long') =>
      new Intl.DateTimeFormat(locale, { weekday, timeZone: 'UTC' })
        .format(new Date(`${iso}T00:00:00Z`))
        .replace('.', '');
    const week = this.week();
    return week.map((d, i) => {
      const today = i === week.length - 1;
      return {
        ...d,
        today,
        short: name(d.date, 'short'),
        long: name(d.date, 'long'),
        state: d.completed
          ? 'completed'
          : d.frozen
            ? 'frozen'
            : today
              ? 'today'
              : 'missed',
      };
    });
  });

  /** What to do or expect next → `ui.streak.message.*` key + params. */
  protected readonly message = computed(() => {
    const d = this.currentDays();
    const next = this.nextInviteAt();
    if (d === 0) return { key: 'ui.streak.message.start', params: {} };
    if (next !== null && next > d)
      return {
        key: 'ui.streak.message.invite',
        params: { days: next, left: next - d },
      };
    return { key: 'ui.streak.message.going', params: { days: d } };
  });
}
