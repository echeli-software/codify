import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';
import {
  EnrollmentsClient,
  GamificationClient,
  type WeeklyRecap,
} from '@codify/api-client';
import { AuthService } from '@codify/auth';
import { addDays } from '@codify/domain';
import {
  I18nService,
  LocalePipe,
  TranslatePipe,
  ContentTranslatePipe,
} from '@codify/i18n';
import {
  AppButton,
  AppCard,
  AppSkeleton,
  EmptyState,
  ErrorState,
  PetPortrait,
} from '@codify/ui-ionic';
import { CachedDataChip } from '../offline/cached-data-chip.component.js';
import { IdentityCacheService } from '../offline/identity-cache.service.js';
import { NetworkStatusService } from '../offline/network-status.service.js';
import { withResponseCache } from '../offline/response-cache.js';
import { ActivePetService, deviceDay } from '../pets/active-pet.service.js';
import { ownPortrait } from '../pets/portrait-identity.js';
import { errorMessageKey } from '../platform/app-toast.service.js';
import {
  MutationTracker,
  staleOnReentry,
} from '../platform/mutation-tracker.js';
import { StaleGuard } from './shared/stale-guard.js';
import {
  ContinueLessonService,
  pickContinue,
  type CachedFetch,
  type ContinueCard,
} from './today/continue-lesson.js';
import { saveRecapSeen } from './today/recap-seen.js';

/**
 * Last week, for the learner alone (docs/10 §1): what it added up to and one
 * lesson to start the new one. Only good news: nothing is compared with
 * another week, and missed days are not mentioned. The last answer is kept
 * for offline.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AppButton,
    AppCard,
    AppSkeleton,
    CachedDataChip,
    ContentTranslatePipe,
    EmptyState,
    ErrorState,
    IonBackButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    LocalePipe,
    PetPortrait,
    RouterLink,
    TranslatePipe,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/today" />
        </ion-buttons>
        <ion-title>{{ 'student.recap.title' | translate }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <div class="recap" data-testid="recap">
        <cdf-cached-data-chip [savedAt]="fromCache()" />
        @if (loading()) {
          <cdf-app-skeleton shape="rect" [height]="320" />
        } @else if (errorKey(); as e) {
          <cdf-error-state
            scene="error"
            [description]="e | translate"
            (retry)="load()"
          />
        } @else {
          @if (recap(); as r) {
            <header class="recap__hero">
              @if (portrait(); as id) {
                <cdf-pet-portrait
                  variant="scene"
                  [size]="112"
                  [own]="true"
                  [identity]="id"
                />
              }
              <div>
                <p class="recap__range">{{ range() }}</p>
                <h1>{{ 'student.recap.headline' | translate }}</h1>
              </div>
            </header>
            <dl class="recap__stats">
              @if (r.lessons) {
                <div class="recap__stat" data-testid="recap-lessons">
                  <dt>
                    {{
                      'student.recap.lessons' | translate: { count: r.lessons }
                    }}
                  </dt>
                  <dd>{{ r.lessons | locale: 'number' }}</dd>
                </div>
              }
              @if (r.xp) {
                <div class="recap__stat" data-testid="recap-xp">
                  <dt>{{ 'student.recap.xp' | translate }}</dt>
                  <dd>{{ r.xp | locale: 'number' }}</dd>
                </div>
              }
              @if (r.daysStudied) {
                <div class="recap__stat" data-testid="recap-days">
                  <dt>
                    {{
                      'student.recap.days' | translate: { count: r.daysStudied }
                    }}
                  </dt>
                  <dd>{{ r.daysStudied }}</dd>
                </div>
              }
              @if (r.bestDay; as best) {
                <div class="recap__stat" data-testid="recap-best">
                  <dt>
                    {{
                      'student.recap.bestDay'
                        | translate: { xp: (best.xp | locale: 'number') }
                    }}
                  </dt>
                  <dd>{{ bestDay() }}</dd>
                </div>
              }
            </dl>
            @if (r.petXp) {
              <p class="recap__pets" data-testid="recap-pets">
                {{
                  'student.recap.pets'
                    | translate: { xp: (r.petXp | locale: 'number') }
                }}
              </p>
            }
          } @else {
            <cdf-empty-state
              scene="empty"
              data-testid="recap-empty"
              [title]="'student.recap.emptyTitle' | translate"
              [description]="'student.recap.emptyBody' | translate"
            />
          }
          <cdf-app-card padding="normal">
            <section
              class="recap__next"
              aria-labelledby="recap-next"
              data-testid="recap-next"
            >
              <h2 id="recap-next">
                {{ 'student.recap.nextTitle' | translate }}
              </h2>
              @if (next(); as n) {
                <p>
                  <span class="recap__course">{{
                    n.enrollment.course.id
                      | tContent: 'COURSE' : 'title' : n.enrollment.course.title
                  }}</span>
                  <strong>{{ n.lessonTitle }}</strong>
                </p>
                <cdf-app-button
                  kind="primary"
                  [routerLink]="['/lessons', n.lessonId]"
                >
                  {{ 'student.recap.nextLesson' | translate }}
                </cdf-app-button>
              } @else {
                <cdf-app-button kind="primary" routerLink="/catalog">
                  {{ 'student.recap.pickCourse' | translate }}
                </cdf-app-button>
              }
            </section>
          </cdf-app-card>
        }
      </div>
    </ion-content>
  `,
  styles: [
    `
      .recap {
        max-width: 640px;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: var(--cdf-space-4);
      }
      .recap__hero {
        display: flex;
        align-items: center;
        gap: var(--cdf-space-4);
      }
      .recap__hero h1 {
        margin: 0;
        font-size: var(--cdf-font-size-xl);
      }
      .recap__range,
      .recap__course {
        margin: 0;
        color: var(--cdf-color-text-muted);
        font-size: var(--cdf-font-size-sm);
      }
      .recap__stats {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: var(--cdf-space-3);
        margin: 0;
      }
      .recap__stat {
        display: flex;
        flex-direction: column-reverse;
        justify-content: flex-end;
        gap: 2px;
        padding: var(--cdf-space-4);
        border-radius: var(--cdf-radius-lg);
        background: var(--cdf-color-primary-subtle);
      }
      .recap__stat dt {
        font-size: var(--cdf-font-size-sm);
      }
      .recap__stat dd {
        margin: 0;
        font-size: var(--cdf-font-size-xl);
        font-weight: var(--cdf-font-weight-bold);
        overflow-wrap: anywhere;
      }
      .recap__pets {
        margin: 0;
        text-align: center;
      }
      .recap__next h2 {
        margin: 0 0 var(--cdf-space-2);
        font-size: var(--cdf-font-size-lg);
      }
      .recap__next p {
        display: flex;
        flex-direction: column;
        margin: 0 0 var(--cdf-space-3);
      }
    `,
  ],
})
export class RecapPage {
  private readonly auth = inject(AuthService);
  private readonly client = inject(GamificationClient);
  private readonly enrollments = inject(EnrollmentsClient);
  private readonly continueLesson = inject(ContinueLessonService);
  private readonly network = inject(NetworkStatusService);
  private readonly identity = inject(IdentityCacheService);
  private readonly activePet = inject(ActivePetService);
  private readonly i18n = inject(I18nService);

  private readonly guard = new StaleGuard();
  private readonly wrote = staleOnReentry(inject(MutationTracker));
  private loaded: { user: string | undefined; day: string } = {
    user: undefined,
    day: '',
  };

  protected readonly loading = signal(true);
  protected readonly errorKey = signal<string | null>(null);
  /** Epoch ms of the copy shown offline, or null. */
  protected readonly fromCache = signal<number | null>(null);
  protected readonly recap = signal<WeeklyRecap | null>(null);
  protected readonly next = signal<ContinueCard | null>(null);

  /** My pet, once there is one. */
  protected readonly portrait = computed(() => {
    const pet = this.activePet.pet();
    return pet ? ownPortrait(this.identity.identity(), { pet }) : null;
  });
  protected readonly range = computed(() => {
    const r = this.recap();
    if (!r) return '';
    return this.format({ day: 'numeric', month: 'long' }).formatRange(
      new Date(`${r.start}T00:00:00Z`),
      new Date(`${r.end}T00:00:00Z`),
    );
  });
  protected readonly bestDay = computed(() => {
    const best = this.recap()?.bestDay;
    return best
      ? this.format({ weekday: 'long' }).format(
          new Date(`${best.date}T00:00:00Z`),
        )
      : '';
  });

  constructor() {
    void this.load();
  }

  /**
   * The page stays mounted behind the others: ask again only for another
   * learner or day, after a failed or offline load, or when a lesson was
   * done since.
   */
  ionViewWillEnter(): void {
    const changed = this.wrote();
    const { user, day } = this.loaded;
    const mine = user === this.auth.user()?.id;
    if (!mine) this.clear();
    const settled = !this.loading() || !mine;
    if (
      settled &&
      (changed ||
        !mine ||
        day !== deviceDay() ||
        this.errorKey() !== null ||
        this.fromCache() !== null)
    )
      void this.load();
  }

  private clear(): void {
    this.recap.set(null);
    this.next.set(null);
    this.loading.set(true);
  }

  /** The keys are the learner's local days: format them as they are. */
  private format(options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
    return new Intl.DateTimeFormat(this.i18n.currentLocale(), {
      ...options,
      timeZone: 'UTC',
    });
  }

  protected async load(): Promise<void> {
    const user = this.auth.user()?.id;
    this.loaded = { user, day: deviceDay() };
    // A quiet refresh keeps what is on screen.
    if (!this.recap()) this.loading.set(true);
    const res = await this.guard.run(() =>
      Promise.all([
        withResponseCache(user, 'recap', this.network.online(), () =>
          this.client.weeklyRecap(),
        ),
        this.loadNext(user),
      ]),
    );
    if (res.stale) return;
    // Signed out meanwhile: the next entry loads for whoever is there.
    if (user !== this.auth.user()?.id) return;
    if (res.ok) {
      const [{ value, fromCache }, next] = res.value;
      this.errorKey.set(null);
      this.recap.set(value);
      this.fromCache.set(fromCache);
      this.next.set(next);
      if (value) saveRecapSeen(user, addDays(value.end, 1));
    } else {
      this.errorKey.set(errorMessageKey(res.error));
    }
    this.loading.set(false);
  }

  /** One lesson to go on with; none is not a reason to hide the recap. */
  private async loadNext(
    user: string | undefined,
  ): Promise<ContinueCard | null> {
    // The copies Today keeps: the same data under the same names.
    const cached: CachedFetch = async (name, fetch) =>
      (
        await withResponseCache(
          user,
          `today:${name}`,
          this.network.online(),
          fetch,
        )
      ).value;
    try {
      const pick = pickContinue(
        await cached('enrollments', () => this.enrollments.mine()),
      );
      const card = pick && (await this.continueLesson.resolve(pick, cached));
      return card?.lessonId ? card : null;
    } catch {
      return null;
    }
  }
}
