import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { API_CLIENT_CONFIG } from './api-config.js';
import { AdminPetsClient } from './admin-pets.client.js';

describe('AdminPetsClient', () => {
  let client: AdminPetsClient;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_CLIENT_CONFIG, useValue: { baseUrl: '/api' } },
      ],
    });
    client = TestBed.inject(AdminPetsClient);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('patches a catalog override by encoded key, null clearing it', async () => {
    const p = client.updateCatalogEntry('capivara.color.Neve', {
      availabilityOverride: null,
    });
    const req = http.expectOne('/api/admin/pets/catalog/capivara.color.Neve');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ availabilityOverride: null });
    req.flush({ key: 'capivara.color.Neve' });
    await expect(p).resolves.toEqual({ key: 'capivara.color.Neve' });
  });

  it('edits an event and grants to a user wallet', async () => {
    const ev = client.updateEvent('bruxa', { goalLessons: 3 });
    const evReq = http.expectOne('/api/admin/pets/events/bruxa');
    expect(evReq.request.method).toBe('PATCH');
    evReq.flush({});
    await ev;

    const grant = client.grantWallet('u 1', { invites: 1 });
    const gReq = http.expectOne('/api/admin/users/u%201/pets/wallet');
    expect(gReq.request.method).toBe('POST');
    expect(gReq.request.body).toEqual({ invites: 1 });
    gReq.flush({});
    await grant;
  });

  it('reads the catalog, events and a user’s pets', async () => {
    const a = client.catalog();
    http.expectOne('/api/admin/pets/catalog').flush({ entries: [] });
    const b = client.events();
    http.expectOne('/api/admin/pets/events').flush([]);
    const c = client.userPets('u1');
    http.expectOne('/api/admin/users/u1/pets').flush({ owned: [] });
    await Promise.all([a, b, c]);
  });
});
