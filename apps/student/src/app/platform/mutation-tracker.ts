import { Injectable, inject } from '@angular/core';
import { HttpResponse, type HttpInterceptorFn } from '@angular/common/http';
import { tap } from 'rxjs';

/**
 * Counts the learner's successful writes to the API. A page that stays
 * mounted (Today under a lesson) compares the count on re-entry: unchanged
 * means nothing it shows can have moved, so it skips the reload and keeps
 * the per-minute API allowance for requests that matter.
 */
@Injectable({ providedIn: 'root' })
export class MutationTracker {
  private n = 0;

  /** Monotonic; changes after every successful non-GET request. */
  get count(): number {
    return this.n;
  }

  bump(): void {
    this.n += 1;
  }
}

/** Writes that change nothing a learner sees (telemetry, read receipts). */
const PASSIVE = /\/(telemetry|analytics|events|push|notifications)(\/|\?|$)/;

export const mutationTrackerInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.method === 'GET' || req.method === 'HEAD' || PASSIVE.test(req.url))
    return next(req);
  const tracker = inject(MutationTracker);
  return next(req).pipe(
    tap((e) => {
      if (e instanceof HttpResponse && e.ok) tracker.bump();
    }),
  );
};

/**
 * For pages Ionic keeps mounted: call the returned function from
 * `ionViewWillEnter`; it is true when the learner changed something since
 * the page last showed (never on the first entry, which has just loaded).
 */
export function staleOnReentry(tracker: Pick<MutationTracker, 'count'>) {
  let seen = 0;
  let entered = false;
  return (): boolean => {
    const writes = tracker.count;
    const stale = entered && writes !== seen;
    seen = writes;
    entered = true;
    return stale;
  };
}
