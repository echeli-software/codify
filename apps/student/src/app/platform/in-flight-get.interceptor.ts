import { Injectable, inject } from '@angular/core';
import type {
  HttpEvent,
  HttpInterceptorFn,
  HttpRequest,
} from '@angular/common/http';
import { type Observable, finalize, share } from 'rxjs';

/** GETs currently on the wire, by request key. */
@Injectable({ providedIn: 'root' })
export class InFlightGets {
  readonly open = new Map<string, Observable<HttpEvent<unknown>>>();
}

function keyOf(req: HttpRequest<unknown>): string {
  const headers = req.headers
    .keys()
    .sort()
    .map((k) => `${k}=${req.headers.getAll(k)?.join(',') ?? ''}`)
    .join('&');
  return `${req.responseType}|${req.urlWithParams}|${headers}`;
}

/**
 * Identical GETs that overlap share one network request. At startup the
 * shell, Today and the session each ask for `/me`, the gamification summary
 * and the unread count at the same moment; without this a cold start spends
 * almost half of the per-minute API allowance.
 *
 * Only requests that are in flight together are shared: nothing is cached
 * once a response has arrived, so a refresh after a change always hits the
 * server. Register it first, so auth and the other interceptors run once.
 */
export const inFlightGetInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.method !== 'GET' || req.reportProgress) return next(req);
  const { open } = inject(InFlightGets);
  const key = keyOf(req);
  const running = open.get(key);
  if (running) return running;
  const shared = next(req).pipe(
    finalize(() => {
      if (open.get(key) === shared) open.delete(key);
    }),
    share(),
  );
  open.set(key, shared);
  return shared;
};
