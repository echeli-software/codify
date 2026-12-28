import { Injectable, inject } from '@angular/core';
import {
  CoursesClient,
  ProgressClient,
  type MyEnrollment,
} from '@codify/api-client';
import { OfflineSyncService } from '../../offline/offline-sync.service.js';

export interface ContinueCard {
  enrollment: MyEnrollment;
  lessonId: string | null;
  lessonTitle: string | null;
  pct: number;
}

/** A page's last-response cache: the copy saved as `name` when offline. */
export type CachedFetch = <T>(
  name: string,
  fetch: () => Promise<T>,
) => Promise<T>;

/** The enrollment to resume: started but unfinished first, then newest. */
export function pickContinue(
  items: readonly MyEnrollment[],
): MyEnrollment | null {
  const open = items.filter(
    (e) =>
      e.progress.totalLessons === 0 ||
      e.progress.completedLessons < e.progress.totalLessons,
  );
  if (open.length === 0) return null;
  return [...open].sort((a, b) => {
    const sa = a.progress.completedLessons > 0 ? 1 : 0;
    const sb = b.progress.completedLessons > 0 ? 1 : 0;
    return sb - sa || b.createdAt.localeCompare(a.createdAt);
  })[0];
}

/** The lesson to go on with, on Today and in the weekly recap. */
@Injectable({ providedIn: 'root' })
export class ContinueLessonService {
  private readonly courses = inject(CoursesClient);
  private readonly progress = inject(ProgressClient);
  private readonly sync = inject(OfflineSyncService);

  /** The first lesson of the course not done yet, with the course's progress. */
  async resolve(e: MyEnrollment, cached: CachedFetch): Promise<ContinueCard> {
    const pct = e.progress.totalLessons
      ? Math.round(
          (e.progress.completedLessons / e.progress.totalLessons) * 100,
        )
      : 0;
    try {
      const [detail, prog] = await Promise.all([
        cached(`course:${e.courseId}`, () =>
          this.courses.detail(e.course.slug),
        ),
        cached(`progress:${e.courseId}`, () =>
          this.progress.forCourse(e.courseId),
        ),
      ]);
      // Queued offline completions count as done for "continue".
      for (const id of this.sync.pendingLessonIds())
        prog.items.push({ lessonId: id } as (typeof prog.items)[number]);
      const done = new Set(prog.items.map((i) => i.lessonId));
      const next =
        detail.modules.flatMap((m) => m.lessons).find((l) => !done.has(l.id)) ??
        null;
      return {
        enrollment: e,
        lessonId: next?.id ?? null,
        lessonTitle: next?.title ?? null,
        pct,
      };
    } catch {
      return { enrollment: e, lessonId: null, lessonTitle: null, pct };
    }
  }
}
