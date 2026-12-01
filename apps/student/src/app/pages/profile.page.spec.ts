import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { AuthService } from '@codify/auth';
import { provideI18n } from '@codify/i18n';
import { ItemsClient, LeaguesClient, MeClient } from '@codify/api-client';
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
import { ProfilePage } from './profile.page';

describe('ProfilePage', () => {
  it('profile shows the art & licenses section with the CC BY credit', async () => {
    const reject = jest.fn().mockRejectedValue(new Error('offline'));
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
          },
        },
        { provide: MeClient, useValue: { me: reject } },
        { provide: ItemsClient, useValue: { avatar: reject } },
        {
          provide: ActivePetService,
          useValue: { pet: signal(null), refresh: jest.fn() },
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
        { provide: AppToastService, useValue: {} },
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
});
