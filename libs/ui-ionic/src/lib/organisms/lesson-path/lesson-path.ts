import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { TranslatePipe } from '@codify/i18n';
import { Icon, type IconName } from '../../atoms/icon/icon.js';
import {
  LESSON_TYPE_ICON,
  type LessonItemStatus,
  type LessonItemType,
} from '../../molecules/lesson-item/lesson-item.js';
import {
  PetPortrait,
  type PortraitIdentity,
} from '../../molecules/pet-portrait/pet-portrait.js';

export type LessonPathStatus =
  | 'completed'
  | 'current'
  | 'available'
  | 'premium';
export type LessonPathBadge = 'saved' | 'pending';

export interface LessonPathNode {
  id: string;
  title: string;
  /** Short line under the title, e.g. "5 min · Free preview". */
  subtitle?: string | null;
  type: LessonItemType;
  status: LessonPathStatus;
  isFree?: boolean;
  /** Corner marker: saved for offline, or waiting to sync. */
  badge?: LessonPathBadge | null;
}

/** Row height in px. Kept in step with `lesson-path.scss`. */
export const LESSON_PATH_ROW = 96;
const SVG_WIDTH = 240;
const AMPLITUDE = 56;
/** One full left-right swing every six lessons. */
const PERIOD = 6;

/** Horizontal offset from the centre line for the node at `index`. */
export function lessonPathOffset(index: number): number {
  // `|| 0` folds the -0 that rounding a tiny negative gives.
  return Math.round(Math.sin((index * 2 * Math.PI) / PERIOD) * AMPLITUDE) || 0;
}

const STATUS_KEY: Record<LessonPathStatus, LessonItemStatus> = {
  completed: 'completed',
  current: 'in-progress',
  available: 'not-started',
  premium: 'locked',
};

const BADGE_ICON: Record<LessonPathBadge, IconName> = {
  saved: 'download',
  pending: 'hourglass',
};

interface Row {
  node: LessonPathNode;
  dx: number;
  /** Which side of the node the title sits on. */
  labelSide: 'left' | 'right';
  icon: IconName;
  statusKey: string;
  badgeIcon: IconName | null;
}

interface Segment {
  d: string;
  done: boolean;
}

/**
 * A course module drawn as a winding path of lesson nodes (done, current,
 * open, premium) with the learner's pet standing at the current lesson.
 * Presentational: the page owns selection and what a picked lesson does.
 *
 *   <cdf-lesson-path [nodes]="nodes" [selectedId]="id" (picked)="select($event)" />
 */
@Component({
  selector: 'cdf-lesson-path',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, PetPortrait, TranslatePipe],
  styleUrl: './lesson-path.scss',
  template: `
    <ol class="cdf-lesson-path" [style.height.px]="height()">
      <svg
        class="cdf-lesson-path__track"
        aria-hidden="true"
        [attr.viewBox]="'0 0 ' + svgWidth + ' ' + height()"
        [attr.width]="svgWidth"
        [attr.height]="height()"
      >
        @for (s of segments(); track $index) {
          <path
            [attr.d]="s.d"
            [class.cdf-lesson-path__segment--done]="s.done"
            class="cdf-lesson-path__segment"
          />
        }
      </svg>
      @for (r of rows(); track r.node.id; let i = $index) {
        <li
          class="cdf-lesson-path__row"
          [class.cdf-lesson-path__row--label-left]="r.labelSide === 'left'"
          [style.--cdf-dx.px]="r.dx"
          [style.--cdf-i]="i"
          [attr.data-lesson-id]="r.node.id"
          [attr.data-lesson-free]="r.node.isFree === true"
          [attr.data-lesson-completed]="r.node.status === 'completed'"
          [attr.data-lesson-locked]="r.node.status === 'premium'"
          [attr.data-status]="r.node.status"
        >
          <button
            type="button"
            class="cdf-lesson-path__node"
            [class.cdf-lesson-path__node--selected]="r.node.id === selectedId()"
            [attr.aria-pressed]="r.node.id === selectedId()"
            [attr.aria-current]="r.node.status === 'current' ? 'step' : null"
            [attr.aria-label]="r.node.title + ' — ' + (r.statusKey | translate)"
            (click)="picked.emit(r.node.id)"
          >
            <cdf-icon [name]="r.icon" size="lg" />
            @if (r.badgeIcon; as b) {
              <span class="cdf-lesson-path__badge">
                <cdf-icon [name]="b" size="xs" />
              </span>
            }
          </button>
          <span class="cdf-lesson-path__label" aria-hidden="true">
            <span class="cdf-lesson-path__title">{{ r.node.title }}</span>
            @if (r.node.subtitle) {
              <span class="cdf-lesson-path__subtitle">{{
                r.node.subtitle
              }}</span>
            }
          </span>
          @if (r.node.status === 'current' && mascot(); as m) {
            <cdf-pet-portrait
              class="cdf-lesson-path__mascot"
              variant="card"
              [size]="52"
              [own]="true"
              [identity]="m"
            />
          }
        </li>
      }
    </ol>
  `,
})
export class LessonPath {
  readonly nodes = input.required<readonly LessonPathNode[]>();
  readonly selectedId = input<string | null>(null);
  /** Lessons before this path in the course, so the wave carries on. */
  readonly phase = input(0);
  /** The learner's pet, shown beside the current lesson. */
  readonly mascot = input<PortraitIdentity | null>(null);
  readonly picked = output<string>();

  protected readonly svgWidth = SVG_WIDTH;

  protected readonly rows = computed<Row[]>(() =>
    this.nodes().map((node, i) => {
      const dx = lessonPathOffset(this.phase() + i);
      const prev = lessonPathOffset(this.phase() + i - 1);
      // Title goes on the roomier side; on the centre line, the side the
      // path just came from.
      const labelSide = dx > 0 || (dx === 0 && prev > 0) ? 'left' : 'right';
      return {
        node,
        dx,
        labelSide,
        icon:
          node.status === 'completed'
            ? 'check-circle'
            : node.status === 'premium'
              ? 'lock'
              : LESSON_TYPE_ICON[node.type],
        statusKey: 'ui.lesson.status.' + STATUS_KEY[node.status],
        badgeIcon: node.badge ? BADGE_ICON[node.badge] : null,
      };
    }),
  );

  protected readonly height = computed(
    () => this.nodes().length * LESSON_PATH_ROW,
  );

  protected readonly segments = computed<Segment[]>(() => {
    const rows = this.rows();
    const cx = SVG_WIDTH / 2;
    const half = LESSON_PATH_ROW / 2;
    const out: Segment[] = [];
    for (let i = 0; i < rows.length - 1; i++) {
      const a = rows[i]!;
      const b = rows[i + 1]!;
      const x1 = cx + a.dx;
      const y1 = i * LESSON_PATH_ROW + half;
      const x2 = cx + b.dx;
      const y2 = y1 + LESSON_PATH_ROW;
      out.push({
        d: `M${x1} ${y1} C${x1} ${y1 + half} ${x2} ${y2 - half} ${x2} ${y2}`,
        done:
          a.node.status === 'completed' &&
          (b.node.status === 'completed' || b.node.status === 'current'),
      });
    }
    return out;
  });
}
