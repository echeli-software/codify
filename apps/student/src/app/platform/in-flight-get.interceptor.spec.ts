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
import { firstValueFrom } from 'rxjs';
import { inFlightGetInterceptor } from './in-flight-get.interceptor';

describe('inFlightGetInterceptor', () => {
  let http: HttpClient;
  let ctrl: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([inFlightGetInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
  });

  afterEach(() => ctrl.verify());

  it('overlapping identical GETs share one request and one response', async () => {
    const a = firstValueFrom(http.get('/api/me'));
    const b = firstValueFrom(http.get('/api/me'));
    ctrl.expectOne('/api/me').flush({ id: 'u1' });
    expect(await a).toEqual({ id: 'u1' });
    expect(await b).toEqual({ id: 'u1' });
  });

  it('asks again once the first response has arrived (no caching)', async () => {
    const a = firstValueFrom(http.get('/api/me'));
    ctrl.expectOne('/api/me').flush({ n: 1 });
    await a;
    const b = firstValueFrom(http.get('/api/me'));
    ctrl.expectOne('/api/me').flush({ n: 2 });
    expect(await b).toEqual({ n: 2 });
  });

  it('keeps different URLs, params and headers apart', () => {
    http.get('/api/me').subscribe();
    http.get('/api/me', { params: { x: '1' } }).subscribe();
    http.get('/api/me', { headers: { 'X-Thing': 'a' } }).subscribe();
    http.get('/api/pets').subscribe();
    expect(ctrl.match(() => true)).toHaveLength(4);
  });

  it('never shares writes', () => {
    http.post('/api/x', {}).subscribe();
    http.post('/api/x', {}).subscribe();
    expect(ctrl.match('/api/x')).toHaveLength(2);
  });

  it('an error reaches every waiter and the next call retries', async () => {
    const a = firstValueFrom(http.get('/api/me')).catch((e) => e.status);
    const b = firstValueFrom(http.get('/api/me')).catch((e) => e.status);
    ctrl
      .expectOne('/api/me')
      .flush('no', { status: 429, statusText: 'Too Many Requests' });
    expect(await a).toBe(429);
    expect(await b).toBe(429);
    http.get('/api/me').subscribe();
    ctrl.expectOne('/api/me').flush({});
  });
});
