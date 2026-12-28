import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { MeClient } from '@codify/api-client';
import { AuthService } from '@codify/auth';
import { I18nService } from '@codify/i18n';
import { LoginPage } from './login.page.js';

/** The name a tester types must be the one every screen and message uses. */
describe('LoginPage (dev sign-in)', () => {
  const me = {
    me: jest.fn(async () => ({ displayName: 'Stored Name' })),
    update: jest.fn(async (p: { displayName: string }) => p),
  };

  function setup() {
    localStorage.clear();
    jest.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [
        { provide: MeClient, useValue: me },
        { provide: Router, useValue: { navigateByUrl: jest.fn() } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({}) } },
        },
        { provide: I18nService, useValue: { t: (k: string) => k } },
      ],
    });
    const page = TestBed.runInInjectionContext(() => new LoginPage());
    return { page, auth: TestBed.inject(AuthService) };
  }

  it('saves a typed name on the account', async () => {
    const { page, auth } = setup();
    page['displayName'] = ' David ';
    page['signIn']('ADMIN');
    await Promise.resolve();
    expect(me.update).toHaveBeenCalledWith({ displayName: 'David' });
    expect(auth.user()?.displayName).toBe('David');
  });

  it('shows the stored name when none is typed', async () => {
    const { page, auth } = setup();
    page['signIn']('ADMIN');
    await Promise.resolve();
    await Promise.resolve();
    expect(me.update).not.toHaveBeenCalled();
    expect(auth.user()?.displayName).toBe('Stored Name');
  });
});
