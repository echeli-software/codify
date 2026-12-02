import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { API_CLIENT_CONFIG } from './api-config.js';
import { IDEMPOTENCY_KEY, IDEMPOTENCY_TOKEN } from './idempotency.js';
import { IdentityClient } from './identity.client.js';

describe('IdentityClient', () => {
  let client: IdentityClient;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_CLIENT_CONFIG, useValue: { baseUrl: '/api' } },
      ],
    });
    client = TestBed.inject(IdentityClient);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('gets /me/identity', async () => {
    const p = client.get();
    const req = http.expectOne('/api/me/identity');
    expect(req.request.method).toBe('GET');
    req.flush({ displayName: 'Ana' });
    await expect(p).resolves.toEqual({ displayName: 'Ana' });
  });

  it('equip sends the slot, itemId and clientTimestamp, pinning the idempotency key', async () => {
    const p = client.equip('FRAME', 'i1', {
      clientTimestamp: '2026-12-02T10:00:00Z',
      idempotencyKey: 'evt-1',
    });
    const req = http.expectOne('/api/me/identity/equip');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({
      slot: 'FRAME',
      itemId: 'i1',
      clientTimestamp: '2026-12-02T10:00:00Z',
    });
    expect(req.request.context.get(IDEMPOTENCY_TOKEN)).toBe(true);
    expect(req.request.context.get(IDEMPOTENCY_KEY)).toBe('evt-1');
    req.flush({});
    await p;
  });

  it('equip without a timestamp omits it; null unequips', async () => {
    const p = client.equip('EMOTE', null);
    const req = http.expectOne('/api/me/identity/equip');
    expect(req.request.body).toEqual({ slot: 'EMOTE', itemId: null });
    req.flush({});
    await p;
  });

  it('setColor puts the key, null clearing it', async () => {
    const p = client.setColor(null);
    const req = http.expectOne('/api/me/identity/color');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ color: null });
    req.flush({});
    await p;
  });
});
