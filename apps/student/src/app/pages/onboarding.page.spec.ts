import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { provideI18n } from '@codify/i18n';
import { provideAuth } from '@codify/auth';
import { provideApiClient, MeClient, CategoriesClient } from '@codify/api-client';
import { OnboardingStateService } from '../onboarding/onboarding-state.service.js';
import { OnboardingPage } from './onboarding.page.js';

describe('OnboardingPage.submit', () => {
  it('posts collected answers, marks onboarded, navigates to /today', async () => {
    const submitted: unknown[] = [];
    const me = { submitOnboarding: async (b: unknown) => (submitted.push(b), { onboardedAt: 'now' }) };
    const cats = { featured: async () => [] };
    const state = { markOnboarded: jest.fn(), ensureLoaded: async () => true };
    TestBed.configureTestingModule({
      imports: [OnboardingPage],
      providers: [
        provideRouter([]), provideHttpClient(), provideIonicAngular(), provideAuth(),
        provideApiClient({ baseUrl: 'http://x/api' }), provideI18n(),
        { provide: MeClient, useValue: me }, { provide: CategoriesClient, useValue: cats },
        { provide: OnboardingStateService, useValue: state },
      ],
    });
    const fixture = TestBed.createComponent(OnboardingPage);
    const page = fixture.componentInstance;
    const router = TestBed.inject(Router);
    const nav = jest.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    await fixture.whenStable();

    page.setInterests(['frontend']);
    page.setLevel('SOME');
    page.setGoal(30);
    await page.submit(false);

    expect(submitted[0]).toMatchObject({ dailyXpGoal: 30, startingLevel: 'SOME', interests: ['frontend'], pushConsent: false });
    expect(state.markOnboarded).toHaveBeenCalled();
    expect(nav).toHaveBeenCalledWith('/today');
  });
});
