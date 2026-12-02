import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
} from '@ionic/angular/standalone';
import {
  AppButton,
  AppCard,
  AppInput,
  AppToggle,
  FormField,
  Icon,
  LanguageSwitcher,
  LevelBadge,
  PetPortrait,
  ThemeToggle,
  type IconName,
  type PortraitIdentity,
} from '@codify/ui-ionic';
import { AuthService } from '@codify/auth';
import { checkName, DISPLAY_NAME_MAX_LENGTH } from '@codify/domain';
import { LocalePipe, TranslatePipe } from '@codify/i18n';
import { APP_VERSION } from '../api-base-url.js';
import { SUPPORT_EMAIL } from './account/suspended.page.js';
import {
  LeaguesClient,
  MeClient,
  type PublicProfile,
  toProblemDetails,
} from '@codify/api-client';
import {
  MotionAndSoundService,
  SoundService,
  XpService,
} from '@codify/gamification-engine';
import { AppToastService } from '../platform/app-toast.service.js';
import { AppSessionService } from '../platform/app-session.service.js';
import { ProfileCertificatesComponent } from '../components/profile-certificates.component.js';
import { ReferralCardComponent } from '../components/referral-card.component.js';
import { ActivePetService } from '../pets/active-pet.service.js';
import { ownPortrait } from '../pets/portrait-identity.js';
import { IdentityCacheService } from '../offline/identity-cache.service.js';
import type { CachedIdentity } from '../offline/identity-store.js';
import { PromoCodeRedeem } from '../components/promotions/promo-code-redeem.component.js';

interface NavLink {
  path: string;
  icon: IconName;
  key: string;
  testId: string;
}

/** The ProblemDetails `code` of an API error, if any. */
function problemCode(err: unknown): string | null {
  try {
    return toProblemDetails(err).code ?? null;
  } catch {
    return null;
  }
}

const LINKS: NavLink[] = [
  {
    path: '/my-courses',
    icon: 'school',
    key: 'myCourses',
    testId: 'my-courses-link',
  },
  {
    path: '/subscription',
    icon: 'diamond',
    key: 'subscription',
    testId: 'subscription-link',
  },
  { path: '/friends', icon: 'person', key: 'friends', testId: 'friends-link' },
  {
    path: '/skills',
    icon: 'ribbon',
    key: 'skills',
    testId: 'skills-link',
  },
  { path: '/league', icon: 'podium', key: 'league', testId: 'league-link' },
  {
    path: '/downloads',
    icon: 'download',
    key: 'downloads',
    testId: 'downloads-link',
  },
  {
    path: '/settings/privacy',
    icon: 'shield',
    key: 'privacy',
    testId: 'privacy-link',
  },
  {
    path: '/settings/notifications',
    icon: 'notifications',
    key: 'notifications',
    testId: 'notifications-settings-link',
  },
  {
    path: '/privacy',
    icon: 'shield-checkmark',
    key: 'privacyPolicy',
    testId: 'privacy-policy-link',
  },
  { path: '/terms', icon: 'info-circle', key: 'terms', testId: 'terms-link' },
];

/** Own-profile stat tiles (docs/05 Profile "Stats"). */
const STAT_TILES: {
  key: string;
  value: (p: PublicProfile, level: number) => number;
}[] = [
  { key: 'totalXp', value: (p) => p.totalXp },
  { key: 'level', value: (_p, level) => level },
  { key: 'longestStreak', value: (p) => p.stats.longestStreak },
  { key: 'coursesCompleted', value: (p) => p.stats.coursesCompleted ?? 0 },
  { key: 'itemsOwned', value: (p) => p.stats.itemsOwned ?? 0 },
  { key: 'badges', value: (p) => p.badges.length },
];

/**
 * Profile & settings (docs/05 §3 Profile / Settings): pet portrait + level, stats
 * (total XP, level, longest streak, courses completed, items owned,
 * badges), help / support / about,
 * display name, language (persisted to the profile), theme, sound and
 * reduced-motion toggles (the reward engine's own prefs), certificates,
 * the referral card and links to the rest of the account surfaces.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PromoCodeRedeem,
    FormsModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    AppButton,
    AppCard,
    AppInput,
    AppToggle,
    FormField,
    Icon,
    LanguageSwitcher,
    LevelBadge,
    LocalePipe,
    PetPortrait,
    ThemeToggle,
    ProfileCertificatesComponent,
    ReferralCardComponent,
    TranslatePipe,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ 'student.profile.title' | translate }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="pf">
        @if (user(); as u) {
          <cdf-app-card padding="spacious">
            <header class="pf__hero" data-testid="profile-hero">
              <a
                routerLink="/pets"
                class="pf__portrait"
                [attr.aria-label]="'student.today.changeLook' | translate"
              >
                @if (portrait(); as id) {
                  <cdf-pet-portrait
                    variant="card"
                    [size]="96"
                    [own]="true"
                    [identity]="id"
                  />
                }
              </a>
              <div class="pf__copy">
                <h1>{{ u.displayName }}</h1>
                <p class="pf__muted">{{ u.email }}</p>
                @if (activePet.pet()?.nickname; as pet) {
                  <p class="pf__muted" data-testid="profile-pet">
                    {{ 'student.publicProfile.pet' | translate: { name: pet } }}
                  </p>
                }
                <cdf-level-badge [level]="xp.level()" size="sm" />
                <a
                  class="pf__change"
                  routerLink="/pets"
                  data-testid="change-look"
                  >{{ 'student.profile.changeLook' | translate }}</a
                >
              </div>
            </header>
            <a class="pf__public" [routerLink]="['/u', u.id]">{{
              'student.profile.viewPublic' | translate
            }}</a>
          </cdf-app-card>

          @if (stats(); as st) {
            <section aria-labelledby="pf-stats">
              <h2 id="pf-stats">
                {{ 'student.profile.stats.title' | translate }}
              </h2>
              <ul class="pf__stats" data-testid="profile-stats">
                @for (t of st; track t.key) {
                  <li class="pf__stat" [attr.data-stat]="t.key">
                    <strong>{{ t.value | locale: 'number' }}</strong>
                    <span>{{
                      'student.profile.stats.' + t.key | translate
                    }}</span>
                  </li>
                }
              </ul>
            </section>
          }

          <nav [attr.aria-label]="'student.profile.navLabel' | translate">
            <ul class="pf__links">
              @for (l of links; track l.path) {
                <li>
                  <a
                    [routerLink]="l.path"
                    [attr.data-testid]="l.testId"
                    class="pf__link"
                  >
                    <cdf-icon [name]="l.icon" size="md" />
                    <span>
                      <strong>{{
                        'student.profile.links.' + l.key + '.title' | translate
                      }}</strong>
                      <small>{{
                        'student.profile.links.' + l.key + '.body' | translate
                      }}</small>
                    </span>
                    <cdf-icon name="chevron-forward" size="sm" />
                  </a>
                </li>
              }
            </ul>
          </nav>

          <cdf-referral-card />
          <cdf-profile-certificates />
          <cdf-app-card padding="normal">
            <cdf-promo-code-redeem />
          </cdf-app-card>

          <h2>{{ 'student.profile.account' | translate }}</h2>
          <cdf-app-card padding="normal">
            <form class="pf__form" (submit)="saveName($event)">
              <cdf-form-field
                [label]="'student.profile.displayName' | translate"
                [error]="
                  nameError()
                    ? ('student.profile.nameNotAllowed' | translate)
                    : null
                "
                class="pf__field"
              >
                <cdf-app-input
                  name="displayName"
                  [(ngModel)]="displayName"
                  (ngModelChange)="nameError.set(false)"
                  [maxLength]="displayNameMax"
                  data-testid="display-name"
                />
              </cdf-form-field>
              <cdf-app-button
                kind="secondary"
                type="submit"
                [loading]="savingName()"
                >{{ 'common.save' | translate }}</cdf-app-button
              >
            </form>
            @if (auth.mode === 'clerk') {
              <cdf-app-button
                kind="ghost"
                (buttonClick)="auth.openUserProfile()"
              >
                {{ 'student.profile.manageAccount' | translate }}
              </cdf-app-button>
            }
          </cdf-app-card>

          <h2>{{ 'student.profile.preferences' | translate }}</h2>
          <cdf-app-card padding="normal">
            <div class="pf__prefs">
              <cdf-language-switcher data-testid="language-switcher" />
              <div>
                <p class="pf__label">{{ 'common.theme.label' | translate }}</p>
                <cdf-theme-toggle />
              </div>
              <cdf-app-toggle
                [label]="'student.profile.sound' | translate"
                [ngModel]="soundOn()"
                (ngModelChange)="setSound($event)"
                data-testid="sound-toggle"
              />
              <cdf-app-toggle
                [label]="'student.settings.haptics' | translate"
                [ngModel]="hapticsOn()"
                (ngModelChange)="setHaptics($event)"
                data-testid="profile-haptics-toggle"
              />
              <cdf-app-toggle
                [label]="'student.profile.reduceMotion' | translate"
                [ngModel]="reducedMotion()"
                (ngModelChange)="setReducedMotion($event)"
                data-testid="motion-toggle"
              />
              <p class="pf__muted">
                {{ 'student.profile.reduceMotionHint' | translate }}
              </p>
            </div>
          </cdf-app-card>

          <h2 id="pf-help">{{ 'student.profile.help.title' | translate }}</h2>
          <cdf-app-card padding="normal">
            <ul
              class="pf__help"
              aria-labelledby="pf-help"
              data-testid="help-links"
            >
              <li>
                <a routerLink="/features" class="pf__help-link">
                  <cdf-icon name="help-circle" size="sm" />
                  {{ 'student.profile.help.howItWorks' | translate }}
                </a>
              </li>
              <li>
                <a
                  [href]="'mailto:' + supportEmail"
                  class="pf__help-link"
                  data-testid="support-link"
                >
                  <cdf-icon name="chat" size="sm" />
                  {{
                    'student.profile.help.support'
                      | translate: { email: supportEmail }
                  }}
                </a>
              </li>
              <li>
                <a routerLink="/welcome" class="pf__help-link">
                  <cdf-icon name="info-circle" size="sm" />
                  {{ 'student.profile.help.about' | translate }}
                </a>
              </li>
            </ul>
            <p class="pf__muted" data-testid="app-version">
              {{ 'student.profile.help.version' | translate: { version } }}
            </p>
          </cdf-app-card>

          <h2 id="pf-credits">
            {{ 'student.profile.credits.title' | translate }}
          </h2>
          <cdf-app-card padding="normal">
            <ul
              class="pf__credits"
              aria-labelledby="pf-credits"
              data-testid="art-credits"
            >
              <li>
                {{ 'student.profile.credits.adventurer' | translate }}
                <a
                  href="https://creativecommons.org/licenses/by/4.0/"
                  target="_blank"
                  rel="noopener"
                  data-testid="adventurer-license-link"
                  >{{
                    'student.profile.credits.adventurerLicense' | translate
                  }}</a
                >.
                <a
                  href="https://www.figma.com/community/file/1184595184137881796"
                  target="_blank"
                  rel="noopener"
                  data-testid="adventurer-credit-link"
                  >{{ 'student.profile.credits.adventurerLink' | translate }}</a
                >
              </li>
              <li>{{ 'student.profile.credits.dicebear' | translate }}</li>
              <li>{{ 'student.profile.credits.kenney' | translate }}</li>
              <li>{{ 'student.profile.credits.fonts' | translate }}</li>
            </ul>
          </cdf-app-card>

          <h2>{{ 'student.profile.session' | translate }}</h2>
          <cdf-app-card padding="normal">
            <p class="pf__muted">
              {{ 'student.profile.signedInAs' | translate: { email: u.email } }}
            </p>
            <cdf-app-button
              kind="danger"
              [loading]="signingOut()"
              (buttonClick)="signOut()"
              data-testid="sign-out"
            >
              <cdf-icon name="log-out" size="sm" />
              {{ 'common.signOut' | translate }}
            </cdf-app-button>
          </cdf-app-card>
        }
      </div>
    </ion-content>
  `,
  styles: [
    `
      .pf {
        max-width: 720px;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: var(--cdf-space-3);
      }
      h2 {
        margin: var(--cdf-space-3) 0 0;
        font-size: var(--cdf-font-size-sm);
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--cdf-color-text-muted);
      }
      .pf__hero {
        display: flex;
        align-items: center;
        gap: var(--cdf-space-3);
      }
      .pf__portrait {
        border-radius: 50%;
        display: inline-flex;
      }
      .pf__change {
        display: block;
        margin-top: var(--cdf-space-1);
        color: var(--cdf-color-primary);
        font-weight: 600;
        font-size: var(--cdf-font-size-sm);
      }
      .pf__copy h1 {
        margin: 0;
        font-size: var(--cdf-font-size-lg);
      }
      .pf__muted {
        color: var(--cdf-color-text-muted);
        font-size: var(--cdf-font-size-sm);
        margin: 2px 0 6px;
      }
      .pf__public {
        display: inline-block;
        margin-top: var(--cdf-space-2);
        color: var(--cdf-color-primary);
        font-weight: 600;
        font-size: var(--cdf-font-size-sm);
      }
      .pf__links {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: var(--cdf-space-1);
      }
      .pf__link {
        display: flex;
        align-items: center;
        gap: var(--cdf-space-2);
        padding: var(--cdf-space-2) var(--cdf-space-3);
        border-radius: 12px;
        background: var(--cdf-color-surface);
        border: 1px solid var(--cdf-color-border);
        color: inherit;
        text-decoration: none;
        min-height: 56px;
      }
      .pf__link span {
        flex: 1;
        display: flex;
        flex-direction: column;
      }
      .pf__link small {
        color: var(--cdf-color-text-muted);
      }
      .pf__link:focus-visible,
      .pf__change:focus-visible,
      .pf__portrait:focus-visible {
        outline: 2px solid var(--cdf-color-primary);
        outline-offset: 2px;
      }
      .pf__stats {
        list-style: none;
        margin: var(--cdf-space-2) 0 0;
        padding: 0;
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: var(--cdf-space-2);
      }
      .pf__stat {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        gap: 2px;
        padding: var(--cdf-space-2);
        border-radius: 12px;
        background: var(--cdf-color-surface);
        border: 1px solid var(--cdf-color-border);
      }
      .pf__stat strong {
        font-size: var(--cdf-font-size-lg);
      }
      .pf__stat span {
        font-size: var(--cdf-font-size-xs);
        color: var(--cdf-color-text-muted);
      }
      .pf__help {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 4px;
      }
      .pf__help-link {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 40px;
        color: var(--cdf-color-primary);
        font-weight: 600;
        word-break: break-word;
      }
      .pf__help-link:focus-visible {
        outline: 2px solid var(--cdf-color-primary);
        outline-offset: 2px;
      }
      .pf__form {
        display: flex;
        gap: var(--cdf-space-2);
        align-items: flex-end;
        flex-wrap: wrap;
      }
      .pf__field {
        flex: 1 1 220px;
      }
      .pf__prefs {
        display: flex;
        flex-direction: column;
        gap: var(--cdf-space-3);
      }
      .pf__credits {
        margin: 0;
        padding-left: 1.1rem;
        font-size: var(--cdf-font-size-sm);
        display: grid;
        gap: 4px;
      }
      .pf__label {
        margin: 0 0 4px;
        font-size: var(--cdf-font-size-sm);
        font-weight: 600;
      }
    `,
  ],
})
export class ProfilePage {
  protected readonly auth = inject(AuthService);
  private readonly me = inject(MeClient);
  protected readonly activePet = inject(ActivePetService);
  private readonly identity = inject(IdentityCacheService);
  private readonly leagues = inject(LeaguesClient);
  private readonly sound = inject(SoundService);
  private readonly motion = inject(MotionAndSoundService);
  private readonly toast = inject(AppToastService);
  private readonly session = inject(AppSessionService);
  protected readonly signingOut = this.session.signingOut;
  protected readonly xp = inject(XpService);

  protected readonly links = LINKS;
  protected readonly supportEmail = SUPPORT_EMAIL;
  protected readonly version = APP_VERSION;
  private readonly profile = signal<PublicProfile | null>(null);
  protected readonly stats = computed(() => {
    const p = this.profile();
    if (!p) return null;
    const level = this.xp.level();
    return STAT_TILES.map((t) => ({ key: t.key, value: t.value(p, level) }));
  });
  protected readonly user = this.auth.user;
  /** My card portrait from the offline bundle (renders offline). */
  protected readonly portrait = computed<PortraitIdentity | null>(() => {
    const u = this.user();
    const bundle =
      this.identity.identity() ??
      (u ? { userId: u.id, displayName: u.displayName, fetchedAt: 0 } : null);
    return ownPortrait(bundle as CachedIdentity | null, {
      pet: this.activePet.pet(),
      displayName: u?.displayName,
    });
  });
  protected readonly soundOn = this.sound.soundEnabled;
  protected readonly hapticsOn = this.motion.hapticsEnabled;
  protected readonly reducedMotion = this.motion.reducedMotion;
  protected readonly savingName = signal(false);
  /** The name failed the filter (here or on the server): inline error. */
  protected readonly nameError = signal(false);
  protected readonly displayNameMax = DISPLAY_NAME_MAX_LENGTH;
  protected displayName = this.auth.user()?.displayName ?? '';

  constructor() {
    void this.activePet.refresh();
    void this.loadStats();
  }

  private async loadStats(): Promise<void> {
    try {
      // The server id (the dev-mode auth stub has its own placeholder id).
      const me = await this.me.me();
      this.profile.set(await this.leagues.profile(me.id));
    } catch {
      // Offline: the stats card stays hidden.
      this.profile.set(null);
    }
  }

  /**
   * PATCH /me displayName. The name filter runs here first; a name it
   * rejects, or the server's 400 `users.name_not_allowed`, shows inline.
   */
  protected async saveName(ev: Event): Promise<void> {
    ev.preventDefault();
    // Same filter as the server (max 80); blank is not a name either.
    const check = checkName(this.displayName, {
      maxLength: DISPLAY_NAME_MAX_LENGTH,
    });
    if (!check.ok || !check.value) {
      this.nameError.set(true);
      return;
    }
    const next = check.value;
    if (next === this.user()?.displayName) return;
    this.nameError.set(false);
    this.savingName.set(true);
    try {
      const me = await this.me.update({ displayName: next });
      this.auth.updateProfile({ displayName: me.displayName });
      this.displayName = me.displayName;
      this.toast.show({
        message: 'student.profile.nameSaved',
        kind: 'success',
      });
    } catch (err) {
      if (problemCode(err) === 'users.name_not_allowed')
        this.nameError.set(true);
      else this.toast.error(err);
    } finally {
      this.savingName.set(false);
    }
  }

  protected setSound(on: boolean): void {
    this.sound.setSoundEnabled(on);
    if (on) this.sound.playCue('toggle');
  }

  protected setHaptics(on: boolean): void {
    this.motion.setHapticsPref(on ? 'on' : 'off');
    this.sound.playCue('toggle');
  }

  protected setReducedMotion(on: boolean): void {
    this.motion.setMotionPref(on ? 'off' : 'system');
  }

  /**
   * Explicit sign-out goes through the session service: it asks first when
   * progress is still unsynced, then clears this user's queue, identity
   * cache and downloads before ending the auth session.
   */
  protected async signOut(): Promise<void> {
    try {
      await this.session.requestSignOut();
    } catch (err) {
      this.toast.error(err);
    }
  }
}
