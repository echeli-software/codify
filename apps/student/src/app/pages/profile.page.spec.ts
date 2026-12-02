import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { AuthService } from '@codify/auth';
import { provideI18n } from '@codify/i18n';
import { LeaguesClient, MeClient } from '@codify/api-client';
import { petEntry } from '@codify/domain';
import {
  MotionAndSoundService,
  SoundService,
  XpService,
} from '@codify/gamification-engine';
import { AppToastService } from '../platform/app-toast.service';
import { AppSessionService } from '../platform/app-session.service';
import { ProfileCertificatesComponent } from '../components/profile-certificates.component';
import { ReferralCardComponent } from '../components/referral-card.component';
import { PromoCodeRedeem } from '../components/promotions/promo-code-redeem.component';
import { ActivePetService } from '../pets/active-pet.service';
import { IdentityCacheService } from '../offline/identity-cache.service';

const capi = petEntry('capivara.base');
if (!capi) throw new Error('catalog');
const PET = {
  art: capi.art,
  stage: 'teen',
  nickname: 'Bolota',
  names: capi.names,
};
import { ProfilePage } from './profile.page';

async function mount(
  me: Record<string, unknown> = {},
  opts: { pet?: unknown } = {},
) {
  const reject = jest.fn().mockRejectedValue(new Error('offline'));
  const toast = { show: jest.fn(), error: jest.fn() };
  const updateProfile = jest.fn();
  await TestBed.configureTestingModule({
    imports: [ProfilePage],
    providers: [
      provideRouter([]),
      provideIonicAngular(),
      provideI18n(),
      {
        provide: AuthService,
        useValue: {
          user: signal({ id: 'u1', email: 'a@b.c', displayName: 'Ada' }),
          updateProfile,
        },
      },
      { provide: MeClient, useValue: { me: reject, ...me } },
      {
        provide: ActivePetService,
        useValue: { pet: signal(opts.pet ?? null), refresh: jest.fn() },
      },
      {
        provide: IdentityCacheService,
        useValue: {
          identity: signal({
            userId: 'u1',
            serverUserId: 's1',
            displayName: 'Ada',
            activePet: opts.pet ?? null,
            look: null,
            fetchedAt: 0,
          }),
        },
      },
      { provide: LeaguesClient, useValue: { profile: reject } },
      {
        provide: SoundService,
        useValue: { soundEnabled: signal(true) },
      },
      {
        provide: MotionAndSoundService,
        useValue: {
          hapticsEnabled: signal(true),
          reducedMotion: signal(false),
        },
      },
      { provide: XpService, useValue: { level: signal(1) } },
      { provide: AppToastService, useValue: toast },
      { provide: AppSessionService, useValue: { signingOut: signal(false) } },
    ],
  })
    .overrideComponent(ProfilePage, {
      remove: {
        imports: [
          ProfileCertificatesComponent,
          ReferralCardComponent,
          PromoCodeRedeem,
        ],
      },
      add: { schemas: [CUSTOM_ELEMENTS_SCHEMA] },
    })
    .compileComponents();
  const fixture = TestBed.createComponent(ProfilePage);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, el, toast, updateProfile };
}

describe('ProfilePage', () => {
  it('hero is a card portrait with the nickname and a Change look link to /pets', async () => {
    const { el } = await mount({}, { pet: PET });
    const hero = el.querySelector('[data-testid="profile-hero"]');
    const portrait = hero?.querySelector('.pf__portrait cdf-pet-portrait');
    expect(portrait?.getAttribute('data-variant')).toBe('card');
    expect(hero?.querySelector('cdf-avatar-renderer')).toBeNull();
    expect(
      el.querySelector('[data-testid="profile-pet"]')?.textContent,
    ).toContain('Bolota');
    const link = el.querySelector('[data-testid="change-look"]');
    expect(link?.getAttribute('href')).toBe('/pets');
    expect(link?.textContent?.trim()).toBe('Change look');
  });

  it('profile shows the art & licenses section with the CC BY credit', async () => {
    const { el } = await mount();
    const credits = el.querySelector('[data-testid="art-credits"]');
    expect(credits).not.toBeNull();
    expect(credits?.textContent).toContain('Lisa Wischofsky');
    expect(credits?.textContent).toContain('CC BY 4.0');
    expect(credits?.textContent).toContain('Kenney');
    const a = el.querySelector<HTMLAnchorElement>(
      '[data-testid="adventurer-credit-link"]',
    );
    expect(a?.href).toBe(
      'https://www.figma.com/community/file/1184595184137881796',
    );
    expect(a?.rel).toBe('noopener');
    expect(a?.target).toBe('_blank');
    const licence = el.querySelector<HTMLAnchorElement>(
      '[data-testid="adventurer-license-link"]',
    );
    expect(licence?.textContent?.trim()).toBe('CC BY 4.0');
    expect(licence?.href).toBe('https://creativecommons.org/licenses/by/4.0/');
    expect(licence?.rel).toBe('noopener');
    expect(licence?.target).toBe('_blank');
  });
  it('a display name the filter rejects shows an inline error and is not sent', async () => {
    const update = jest.fn();
    const { el, fixture } = await mount({ update });
    const save = async (value: string) => {
      fixture.componentInstance['displayName'] = value;
      el.querySelector('form.pf__form')?.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
      fixture.detectChanges();
    };
    await save('sh1t');
    expect(update).not.toHaveBeenCalled();
    expect(
      el
        .querySelector('.pf__field .cdf-form-field__error')
        ?.textContent?.trim(),
    ).toBe('Pick another name.');
    await save('   ');
    expect(update).not.toHaveBeenCalled();
    expect(
      el.querySelector('.pf__field .cdf-form-field__error'),
    ).not.toBeNull();
  });

  it('a server 400 users.name_not_allowed shows the inline error; a good name saves', async () => {
    const update = jest
      .fn()
      .mockRejectedValueOnce(
        new HttpErrorResponse({
          status: 400,
          error: { status: 400, code: 'users.name_not_allowed' },
        }),
      )
      .mockResolvedValueOnce({ displayName: 'Zoë' });
    const { el, fixture, toast, updateProfile } = await mount({ update });
    const save = async (value: string) => {
      fixture.componentInstance['displayName'] = value;
      el.querySelector('form.pf__form')?.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
      fixture.detectChanges();
    };
    await save('Zoe');
    expect(update).toHaveBeenCalledWith({ displayName: 'Zoe' });
    expect(toast.error).not.toHaveBeenCalled();
    expect(
      el
        .querySelector('.pf__field .cdf-form-field__error')
        ?.textContent?.trim(),
    ).toBe('Pick another name.');
    await save('  Zoë ');
    expect(update).toHaveBeenLastCalledWith({ displayName: 'Zoë' });
    expect(updateProfile).toHaveBeenCalledWith({ displayName: 'Zoë' });
    expect(el.querySelector('.pf__field .cdf-form-field__error')).toBeNull();
  });
});
