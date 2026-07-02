import { inject } from '@angular/core';
import { Router, type CanActivateFn, type UrlTree } from '@angular/router';
import { OnboardingStateService } from './onboarding-state.service.js';

export function onboardingGuard(): CanActivateFn {
  return async (): Promise<boolean | UrlTree> => {
    const state = inject(OnboardingStateService);
    const router = inject(Router);
    const onboarded = await state.ensureLoaded();
    return onboarded ? true : router.parseUrl('/onboarding');
  };
}
