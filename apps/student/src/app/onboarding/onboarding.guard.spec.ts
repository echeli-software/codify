import { TestBed } from '@angular/core/testing';
import { Router, type UrlTree } from '@angular/router';
import { onboardingGuard } from './onboarding.guard.js';
import { OnboardingStateService } from './onboarding-state.service.js';

function run(onboarded: boolean) {
  const stateStub = { ensureLoaded: async () => onboarded } as OnboardingStateService;
  const router = { parseUrl: (u: string) => ({ url: u } as unknown as UrlTree) } as Router;
  TestBed.configureTestingModule({
    providers: [
      { provide: OnboardingStateService, useValue: stateStub },
      { provide: Router, useValue: router },
    ],
  });
  return TestBed.runInInjectionContext(() => onboardingGuard()({} as never, {} as never));
}

describe('onboardingGuard', () => {
  it('passes when onboarded', async () => {
    expect(await run(true)).toBe(true);
  });

  it('redirects to /onboarding when not onboarded', async () => {
    const res = (await run(false)) as { url: string };
    expect(res.url).toBe('/onboarding');
  });
});
