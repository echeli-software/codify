import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonBackButton,
  IonContent,
  ActionSheetController,
} from '@ionic/angular/standalone';
import {
  AppBadge,
  AppCard,
  AppSkeleton,
  EmptyState,
  ErrorState,
  Icon,
  type IconName,
  ICON_NAMES,
  PetPortrait,
  type PortraitIdentity,
} from '@codify/ui-ionic';
import {
  LeaguesClient,
  ProblemDetailsError,
  type PublicProfile,
} from '@codify/api-client';
import { AuthService } from '@codify/auth';
import { I18nService, LocalePipe, TranslatePipe } from '@codify/i18n';
import { errorMessageKey } from '../platform/app-toast.service.js';
import { TelemetryService } from '../telemetry/telemetry.service.js';
import { ReportSheet } from '../components/report-sheet.js';
import { IdentityCacheService } from '../offline/identity-cache.service.js';
import { toPortraitIdentity } from '../pets/portrait-identity.js';

/**
 * Public profile (docs/05 §3 Profile): the pet portrait with the moderated
 * nickname and species (no rarity, no mood; spec §5.5), tier / level, stats
 * and badges. Someone else's profile has an overflow menu with "Report"
 * (spec §8).
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonBackButton,
    IonContent,
    AppBadge,
    AppCard,
    AppSkeleton,
    EmptyState,
    ErrorState,
    Icon,
    PetPortrait,
    TranslatePipe,
    LocalePipe,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button
            defaultHref="/league"
            [text]="'common.back' | translate"
          />
        </ion-buttons>
        <ion-title>{{
          profile()?.displayName ?? ('student.profile.title' | translate)
        }}</ion-title>
        @if (canReport()) {
          <ion-buttons slot="end">
            <button
              type="button"
              class="up__more"
              data-testid="profile-more"
              [attr.aria-label]="'student.report.more' | translate"
              (click)="openMore()"
            >
              <cdf-icon name="menu-h" size="sm" />
            </button>
          </ion-buttons>
        }
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <div class="up">
        @if (loading()) {
          <cdf-app-skeleton shape="rect" [height]="240" />
        } @else if (profile(); as p) {
          <div class="up__hero" data-testid="profile-hero">
            @if (portrait(); as id) {
              <cdf-pet-portrait
                class="up__portrait"
                variant="card"
                [size]="96"
                [decorative]="false"
                [identity]="id"
              />
            }
            <h1>{{ p.displayName }}</h1>
            @if (p.nickname; as nick) {
              <p class="up__pet" data-testid="profile-pet">
                {{ 'student.publicProfile.pet' | translate: { name: nick } }}
              </p>
            }
            @if (species(); as sp) {
              <p class="up__pet" data-testid="profile-species">
                {{ 'student.publicProfile.species' | translate: { name: sp } }}
              </p>
            }
            <cdf-app-badge variant="primary" [subtle]="true">
              {{
                'student.publicProfile.tierLevel'
                  | translate
                    : {
                        tier: ('ui.tier.' + p.tier | translate),
                        level: p.level,
                      }
              }}
            </cdf-app-badge>
          </div>

          <dl class="up__stats" data-testid="profile-stats">
            <div>
              <dd>{{ p.stats.lessonsCompleted | locale: 'integer' }}</dd>
              <dt>{{ 'student.publicProfile.lessons' | translate }}</dt>
            </div>
            <div>
              <dd>{{ p.stats.streakDays | locale: 'integer' }}</dd>
              <dt>{{ 'student.publicProfile.streak' | translate }}</dt>
            </div>
            <div>
              <dd>{{ p.stats.longestStreak | locale: 'integer' }}</dd>
              <dt>{{ 'student.publicProfile.best' | translate }}</dt>
            </div>
            <div>
              <dd>{{ p.stats.friends | locale: 'integer' }}</dd>
              <dt>{{ 'student.publicProfile.friends' | translate }}</dt>
            </div>
            @if (p.stats.coursesCompleted !== undefined) {
              <div>
                <dd>{{ p.stats.coursesCompleted | locale: 'integer' }}</dd>
                <dt>{{ 'student.publicProfile.courses' | translate }}</dt>
              </div>
            }
            @if (p.stats.itemsOwned !== undefined) {
              <div>
                <dd>{{ p.stats.itemsOwned | locale: 'integer' }}</dd>
                <dt>{{ 'student.publicProfile.items' | translate }}</dt>
              </div>
            }
          </dl>

          <h2>
            {{
              'student.publicProfile.badges'
                | translate: { count: p.badges.length }
            }}
          </h2>
          @if (p.badges.length === 0) {
            <p class="up__muted">
              {{ 'student.publicProfile.noBadges' | translate }}
            </p>
          } @else {
            <ul class="up__badges" data-testid="profile-badges">
              @for (b of p.badges; track b.slug) {
                <li>
                  <cdf-app-card padding="normal" class="up__badge">
                    <cdf-icon [name]="badgeIcon(b.iconName)" size="md" />
                    <span>{{ b.name }}</span>
                    <small class="up__muted">{{
                      b.awardedAt | locale: 'date'
                    }}</small>
                  </cdf-app-card>
                </li>
              }
            </ul>
          }
        } @else if (errorKey(); as e) {
          <cdf-error-state
            scene="error"
            [title]="'student.publicProfile.loadError' | translate"
            [description]="e | translate"
            (retry)="reload()"
          />
        } @else {
          <cdf-empty-state
            scene="notFound"
            [title]="'student.publicProfile.notFound' | translate"
            [description]="'student.publicProfile.notFoundBody' | translate"
          />
        }
      </div>
    </ion-content>
  `,
  styles: [
    `
      .up {
        max-width: 720px;
        margin: 0 auto;
      }
      .up__hero {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--cdf-space-2);
        margin-bottom: var(--cdf-space-4);
      }
      .up__hero h1 {
        margin: var(--cdf-space-2) 0 0;
        font-size: var(--cdf-font-size-xl);
      }
      .up__more {
        min-width: 44px;
        min-height: 44px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: none;
        border: 0;
        border-radius: 50%;
        color: inherit;
        cursor: pointer;
      }
      .up__more:focus-visible {
        outline: 2px solid var(--cdf-color-primary);
        outline-offset: 2px;
      }
      .up__pet {
        margin: 0;
        color: var(--cdf-color-text-muted);
      }
      .up__stats {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: var(--cdf-space-2);
        margin: 0 0 var(--cdf-space-4);
      }
      .up__stats > div {
        display: flex;
        flex-direction: column-reverse;
        text-align: center;
        background: var(--cdf-color-surface-2, rgba(0, 0, 0, 0.04));
        border-radius: 12px;
        padding: var(--cdf-space-2);
      }
      .up__stats dd {
        margin: 0;
        font-size: 22px;
        font-weight: 800;
      }
      .up__stats dt {
        font-size: 12px;
        color: var(--cdf-color-text-muted);
      }
      .up__muted {
        color: var(--cdf-color-text-muted);
      }
      h2 {
        font-size: var(--cdf-font-size-md);
        margin: 0 0 var(--cdf-space-2);
      }
      .up__badges {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
        gap: var(--cdf-space-2);
      }
      .up__badge {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        text-align: center;
      }
    `,
  ],
})
export class UserProfilePage {
  private readonly route = inject(ActivatedRoute);
  private readonly client = inject(LeaguesClient);
  private readonly auth = inject(AuthService);
  private readonly telemetry = inject(TelemetryService);
  private readonly i18n = inject(I18nService);
  private readonly sheets = inject(ActionSheetController);
  private readonly reportSheet = inject(ReportSheet);
  private readonly identityCache = inject(IdentityCacheService);

  protected readonly loading = signal(true);
  protected readonly profile = signal<PublicProfile | null>(null);
  protected readonly errorKey = signal<string | null>(null);

  /** The card portrait; the profile is the one public place a nickname shows. */
  protected readonly portrait = computed<PortraitIdentity | null>(() => {
    const p = this.profile();
    if (!p) return null;
    const id = toPortraitIdentity(p.identity, p.userId);
    return id.pet ? { ...id, pet: { ...id.pet, nickname: p.nickname } } : id;
  });
  protected readonly species = computed(
    () =>
      this.profile()?.identity.pet?.names[this.i18n.currentLocale()] ?? null,
  );
  /** Not on my own profile (auth id, or the server id in dev stub mode). */
  protected readonly canReport = computed(() => {
    const p = this.profile();
    if (!p) return false;
    const mine = [
      this.auth.user()?.id,
      this.identityCache.identity()?.serverUserId,
    ];
    return !mine.includes(p.userId);
  });

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((pm) => {
      const id = pm.get('id');
      if (id) void this.load(id);
    });
  }

  protected reload(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) void this.load(id);
  }

  private async load(id: string): Promise<void> {
    this.loading.set(true);
    this.errorKey.set(null);
    try {
      this.profile.set(await this.client.profile(id));
      this.telemetry.track('profile_view', {
        self: this.auth.user()?.id === id,
      });
    } catch (err) {
      this.profile.set(null);
      if (!(err instanceof ProblemDetailsError && err.isNotFound))
        this.errorKey.set(errorMessageKey(err));
    } finally {
      this.loading.set(false);
    }
  }

  /** Overflow menu → "Report" → the reasons sheet. */
  protected async openMore(): Promise<void> {
    const p = this.profile();
    if (!p) return;
    const sheet = await this.sheets.create({
      buttons: [
        {
          text: this.i18n.t('student.report.action'),
          data: 'report',
          disabled: !this.reportSheet.enabled(),
        },
        { text: this.i18n.t('student.report.cancel'), role: 'cancel' },
      ],
    });
    await sheet.present();
    const { data } = await sheet.onDidDismiss<string>();
    if (data === 'report')
      await this.reportSheet.openReportSheet(p.userId, p.displayName);
  }

  protected badgeIcon(name: string | null): IconName {
    return name && (ICON_NAMES as readonly string[]).includes(name)
      ? (name as IconName)
      : 'trophy';
  }
}
