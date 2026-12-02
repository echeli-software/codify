import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { API_CLIENT_CONFIG } from './api-config.js';
import { AdminPetsClient } from './admin-pets.client.js';
import { IDEMPOTENCY_TOKEN } from './idempotency.js';
import {
  AdminUserReportsClient,
  UserReportsClient,
} from './user-reports.client.js';

describe('UserReportsClient / AdminUserReportsClient', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_CLIENT_CONFIG, useValue: { baseUrl: '/api' } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('report posts the reason with an Idempotency-Key', async () => {
    const p = TestBed.inject(UserReportsClient).report('u 1', 'PET_NICKNAME');
    const req = http.expectOne('/api/users/u%201/report');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ reason: 'PET_NICKNAME' });
    expect(req.request.context.get(IDEMPOTENCY_TOKEN)).toBe(true);
    req.flush({ ok: true });
    await expect(p).resolves.toEqual({ ok: true });
  });

  it('lists the queue with status and cursor, resolves, resets a display name', async () => {
    const admin = TestBed.inject(AdminUserReportsClient);
    const a = admin.list({ status: 'OPEN', cursor: 'c1', targetId: 'u9' });
    const listReq = http.expectOne((r) => r.url === '/api/admin/user-reports');
    expect(listReq.request.params.get('status')).toBe('OPEN');
    expect(listReq.request.params.get('cursor')).toBe('c1');
    expect(listReq.request.params.get('targetId')).toBe('u9');
    listReq.flush({ items: [], nextCursor: null });
    await expect(a).resolves.toEqual({ items: [], nextCursor: null });

    const b = admin.list();
    const plain = http.expectOne((r) => r.url === '/api/admin/user-reports');
    expect(plain.request.params.keys()).toEqual([]);
    plain.flush({ items: [], nextCursor: null });
    await b;

    const c = admin.resolve('r1', 'clear_nickname');
    const resReq = http.expectOne('/api/admin/user-reports/r1/resolve');
    expect(resReq.request.method).toBe('POST');
    expect(resReq.request.body).toEqual({ action: 'clear_nickname' });
    resReq.flush({ ok: true, resolved: 2 });
    await c;

    const e = admin.resolve('r2', 'clear_nickname', { petKey: 'gato.base' });
    const withKey = http.expectOne('/api/admin/user-reports/r2/resolve');
    expect(withKey.request.body).toEqual({
      action: 'clear_nickname',
      petKey: 'gato.base',
    });
    withKey.flush({});
    await e;

    const d = admin.resetDisplayName('u1');
    const putReq = http.expectOne('/api/admin/users/u1/display-name/reset');
    expect(putReq.request.method).toBe('PUT');
    putReq.flush({ ok: true, displayName: 'Learner' });
    await d;
  });

  it('AdminPetsClient.clearPetName deletes the nickname by encoded key', async () => {
    const p = TestBed.inject(AdminPetsClient).clearPetName(
      'u1',
      'capivara.color.Neve',
    );
    const req = http.expectOne(
      '/api/admin/users/u1/pets/capivara.color.Neve/name',
    );
    expect(req.request.method).toBe('DELETE');
    req.flush({ ok: true, cleared: true });
    await expect(p).resolves.toEqual({ ok: true, cleared: true });
  });
});
