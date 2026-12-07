import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { courseTone } from '../../molecules/course-card/course-card.js';

/**
 * A small square standing in for a course cover in dense lists (My courses,
 * onboarding): the title's initial on the same six tones as the catalog's
 * generated covers, so a course keeps its colour everywhere. Decorative.
 *
 *   <cdf-course-thumb [title]="course.title" />
 */
@Component({
  selector: 'cdf-course-thumb',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `{{ initial() }}`,
  host: {
    'aria-hidden': 'true',
    '[attr.data-tone]': 'tone()',
    '[style.--_size.px]': 'size()',
  },
  styles: [
    `
      :host {
        --_a: #7c4dff;
        --_b: #4915b8;
        flex: none;
        display: grid;
        place-items: center;
        width: var(--_size, 48px);
        height: var(--_size, 48px);
        border-radius: 12px;
        color: #fff;
        font-weight: 800;
        font-size: calc(var(--_size, 48px) * 0.42);
        line-height: 1;
        background: linear-gradient(135deg, var(--_a), var(--_b));
      }
      :host([data-tone='1']) {
        --_a: #f59e0b;
        --_b: #b45309;
      }
      :host([data-tone='2']) {
        --_a: #22c55e;
        --_b: #15803d;
      }
      :host([data-tone='3']) {
        --_a: #3b82f6;
        --_b: #4f46e5;
      }
      :host([data-tone='4']) {
        --_a: #ec4899;
        --_b: #9d174d;
      }
      :host([data-tone='5']) {
        --_a: #14b8a6;
        --_b: #0f766e;
      }
    `,
  ],
})
export class CourseThumb {
  readonly title = input.required<string>();
  readonly size = input(48);

  protected readonly tone = computed(() => courseTone(this.title()));
  protected readonly initial = computed(
    () => this.title().trim().charAt(0).toUpperCase() || '?',
  );
}
