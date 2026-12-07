import { TestBed } from '@angular/core/testing';
import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import {
  MutationTracker,
  mutationTrackerInterceptor,
  staleOnReentry,
} from './mutation-tracker';

describe('mutationTrackerInterceptor', () => {
  let http: HttpClient;
  let ctrl: HttpTestingController;
  let tracker: MutationTracker;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(withInterceptors([mutationTrackerInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
    tracker = TestBed.inject(MutationTracker);
  });
  afterEach(() => ctrl.verify());

  it('counts a successful write', () => {
    http.post('/api/lessons/1/complete', {}).subscribe();
    ctrl.expectOne('/api/lessons/1/complete').flush({});
    expect(tracker.count).toBe(1);
  });

  it('ignores reads, failed writes and passive writes', () => {
    http.get('/api/me').subscribe();
    ctrl.expectOne('/api/me').flush({});
    http.post('/api/shop/buy', {}).subscribe({ error: () => undefined });
    ctrl
      .expectOne('/api/shop/buy')
      .flush(null, { status: 429, statusText: 'Too Many Requests' });
    http.post('/api/telemetry/events', {}).subscribe();
    ctrl.expectOne('/api/telemetry/events').flush({});
    http.post('/api/me/notifications/read-all', {}).subscribe();
    ctrl.expectOne('/api/me/notifications/read-all').flush({});
    expect(tracker.count).toBe(0);
  });
});

describe('staleOnReentry', () => {
  it('is false on the first entry and when nothing was written', () => {
    const tracker = { count: 3 };
    const stale = staleOnReentry(tracker);
    expect(stale()).toBe(false);
    expect(stale()).toBe(false);
  });

  it('is true once after a write, then false again', () => {
    const tracker = { count: 0 };
    const stale = staleOnReentry(tracker);
    stale();
    tracker.count = 1;
    expect(stale()).toBe(true);
    expect(stale()).toBe(false);
  });
});
