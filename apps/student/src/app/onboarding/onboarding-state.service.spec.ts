import { TestBed } from '@angular/core/testing';
import { MeClient } from '@codify/api-client';
import { OnboardingStateService } from './onboarding-state.service.js';

describe('OnboardingStateService', () => {
  it('reports not-onboarded when /me has null onboardedAt, caches after first load', async () => {
    let calls = 0;
    const meStub = { me: async () => (calls++, { onboardedAt: null }) } as unknown as MeClient;
    TestBed.configureTestingModule({ providers: [{ provide: MeClient, useValue: meStub }] });
    const svc = TestBed.inject(OnboardingStateService);
    expect(await svc.ensureLoaded()).toBe(false);
    expect(await svc.ensureLoaded()).toBe(false);
    expect(calls).toBe(1); // cached
  });

  it('markOnboarded flips the cached state', async () => {
    const meStub = { me: async () => ({ onboardedAt: null }) } as unknown as MeClient;
    TestBed.configureTestingModule({ providers: [{ provide: MeClient, useValue: meStub }] });
    const svc = TestBed.inject(OnboardingStateService);
    await svc.ensureLoaded();
    svc.markOnboarded();
    expect(await svc.ensureLoaded()).toBe(true);
  });
});
