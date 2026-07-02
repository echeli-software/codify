import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { MeClient } from './me.client.js';
import { provideApiClient } from './provider.js';

describe('MeClient.submitOnboarding', () => {
  it('POSTs the onboarding body to /me/onboarding', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideApiClient({ baseUrl: 'http://x/api' })],
    });
    const client = TestBed.inject(MeClient);
    const http = TestBed.inject(HttpTestingController);
    const promise = client.submitOnboarding({ dailyXpGoal: 20, startingLevel: 'SOME', interests: ['frontend'] });
    const req = http.expectOne('http://x/api/me/onboarding');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ dailyXpGoal: 20, startingLevel: 'SOME', interests: ['frontend'] });
    req.flush({ id: 'u1', interests: ['frontend'] });
    await promise;
    http.verify();
  });
});
