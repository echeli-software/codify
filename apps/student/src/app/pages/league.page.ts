import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonRefresher,
  IonRefresherContent,
  type RefresherCustomEvent,
} from '@ionic/angular/standalone';
import {
  AppButton,
  AppCard,
  AppSkeleton,
  BottomSheet,
  CoinBadge,
  EmptyState,
  ErrorState,
  Icon,
  LeaderboardActions,
  LeaderboardPortrait,
  LeaderboardTable,
  PetPortrait,
  XpBadge,
  type LeaderboardRow,
  type PortraitIdentity,
  Stagger,
} from '@codify/ui-ionic';
import {
  LeaguesClient,
  ProblemDetailsError,
  type CurrentLeague,
  type LastWeekResult,
  type LeagueHistoryEntry,
} from '@codify/api-client';
import { I18nService, LocalePipe, TranslatePipe } from '@codify/i18n';
import { AuthService } from '@codify/auth';
import { OfflineGate } from '../platform/offline-gate.component.js';
import { errorMessageKey } from '../platform/app-toast.service.js';
import { TelemetryService } from '../telemetry/telemetry.service.js';
import {
  MutationTracker,
  staleOnReentry,
} from '../platform/mutation-tracker.js';
import { resetWeekday } from './shared/reset-day.js';
import { ReportSheet } from '../components/report-sheet.js';
import { toPortraitIdentity } from '../pets/portrait-identity.js';

const SEEN_KEY = 'codify.league.lastWeekSeen';

const TIER_ICON: Record<string, string> = {
  BRONZE: '🥉',
  SILVER: '🥈',
  GOLD: '🥇',
  PLATINUM: '💠',
  DIAMOND: '💎',
};

/** Per-account key, so a second learner on the same device still sees theirs. */
export function lastWeekSeenKey(userId: string | null | undefined): string {
  return userId ? `${SEEN_KEY}:${userId}` : SEEN_KEY;
}

/**
 * Has the last-week summary for `weekStart` already been shown to this
 * account? Falls back to the old device-wide key so nobody sees it twice.
 */
export function lastWeekSeen(
  weekStart: string,
  storage: Pick<Storage, 'getItem'> | null,
  userId?: string | null,
): boolean {
  try {
    const own = storage?.getItem(lastWeekSeenKey(userId));
    return (own ?? storage?.getItem(SEEN_KEY)) === weekStart;
  } catch {
    return false;
  }
}

/**
 * Weekly league (docs/07 §9): tier + rank, the plain weekday the new week starts,
 * the virtualized standings with promotion / demotion zones taken from the
 * API's counts, and — once per week — a summary sheet of last week's
 * result (promoted / held / demoted, rewards). Each row shows the member's
 * pet as a 32 px `badge` portrait — never a nickname (spec §5.5) — and other
 * members' rows carry an overflow menu with "Report" (spec §8).
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Stagger,
    RouterLink,
    NgTemplateOutlet,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonRefresher,
    IonRefresherContent,
    AppButton,
    AppCard,
    AppSkeleton,
    BottomSheet,
    CoinBadge,
    EmptyState,
    ErrorState,
    Icon,
    LeaderboardActions,
    LeaderboardPortrait,
    LeaderboardTable,
    PetPortrait,
    XpBadge,
    OfflineGate,
    TranslatePipe,
    LocalePipe,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ 'student.league.title' | translate }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-refresher slot="fixed" (ionRefresh)="onRefresh($event)">
        <ion-refresher-content />
      </ion-refresher>
      <div class="lg">
        <cdf-offline-gate capability="leaderboard">
          @if (loading()) {
            <cdf-app-skeleton shape="rect" [height]="96" />
            <cdf-app-skeleton shape="rect" [height]="320" />
          } @else if (errorKey(); as e) {
            <cdf-error-state
              scene="error"
              [title]="'student.league.loadError' | translate"
              [description]="e | translate"
              (retry)="load()"
            />
          } @else if (league(); as lg) {
            <div class="cdf-fade-in" cdfStagger>
              <cdf-app-card
                padding="normal"
                class="lg__card"
                data-testid="league-hero"
              >
                <div class="lg__hero">
                  <span class="lg__tier" aria-hidden="true">{{
                    tierIcon(lg.tier)
                  }}</span>
                  <div class="lg__hero-copy">
                    <h1>
                      {{
                        'student.league.tierLeague'
                          | translate
                            : { tier: ('ui.tier.' + lg.tier | translate) }
                      }}
                    </h1>
                    <p class="lg__muted" data-testid="league-reset">
                      <cdf-icon name="calendar" size="xs" />
                      {{
                        'student.league.newWeekOn'
                          | translate: { day: resetDay() }
                      }}
                    </p>
                  </div>
                  <div class="lg__rank">
                    <span class="lg__rank-num" data-testid="my-rank">{{
                      'student.league.rank' | translate: { rank: lg.myRank }
                    }}</span>
                    <cdf-xp-badge [value]="lg.myWeeklyXp" size="sm" />
                  </div>
                </div>
              </cdf-app-card>

              <p class="lg__legend">
                @if (lg.promoteCount > 0) {
                  <span class="lg__zone lg__zone--up">
                    <cdf-icon name="chevron-up" size="xs" />
                    {{
                      'student.league.promoteLegend'
                        | translate: { count: lg.promoteCount }
                    }}
                  </span>
                }
                @if (lg.demoteCount > 0) {
                  <span class="lg__zone lg__zone--down">
                    <cdf-icon name="chevron-down" size="xs" />
                    {{
                      'student.league.demoteLegend'
                        | translate: { count: lg.demoteCount }
                    }}
                  </span>
                }
                @if (lastWeek()) {
                  <button
                    type="button"
                    class="lg__link"
                    (click)="sheetOpen.set(true)"
                    data-testid="last-week-btn"
                  >
                    {{ 'student.league.lastWeekButton' | translate }}
                  </button>
                }
              </p>

              <cdf-leaderboard-table
                data-testid="leaderboard"
                [rows]="rows()"
                [promoteCount]="lg.promoteCount"
                [demoteCount]="lg.demoteCount"
                [visibleRows]="10"
                [title]="'student.league.standings' | translate"
              >
                <ng-template cdfLeaderboardPortrait let-row>
                  <ng-template #rowPortrait>
                    @if (portraits().get(row.userId); as id) {
                      <cdf-pet-portrait
                        variant="badge"
                        [size]="32"
                        [identity]="id"
                      />
                    }
                  </ng-template>
                  @if (hiddenProfiles().has(row.userId)) {
                    <!-- docs/14 "Minors": name only, no profile link. -->
                    <span
                      class="lg__portrait"
                      [attr.data-user-id]="row.userId"
                      data-profile-hidden="true"
                    >
                      <ng-container [ngTemplateOutlet]="rowPortrait" />
                    </span>
                  } @else {
                    <a
                      class="lg__portrait"
                      [routerLink]="['/u', row.userId]"
                      [attr.aria-label]="
                        'student.league.viewProfile'
                          | translate: { name: row.displayName }
                      "
                      [attr.data-user-id]="row.userId"
                    >
                      <ng-container [ngTemplateOutlet]="rowPortrait" />
                    </a>
                  }
                </ng-template>
                <ng-template cdfLeaderboardActions let-row>
                  @if (!row.isMe) {
                    <button
                      type="button"
                      class="lg__more"
                      data-testid="member-more"
                      [attr.data-user-id]="row.userId"
                      [disabled]="!reportSheet.enabled()"
                      [attr.aria-label]="
                        'student.report.moreNamed'
                          | translate: { name: row.displayName }
                      "
                      (click)="more(row)"
                    >
                      <cdf-icon name="menu-h" size="sm" />
                    </button>
                  }
                </ng-template>
              </cdf-leaderboard-table>
            </div>
          } @else {
            <cdf-empty-state
              scene="empty"
              [title]="'student.league.emptyTitle' | translate"
              [description]="'student.league.emptyBody' | translate"
            >
              <cdf-app-button kind="primary" routerLink="/catalog">{{
                'student.league.emptyCta' | translate
              }}</cdf-app-button>
            </cdf-empty-state>
          }

          @if (history().length > 0) {
            <section
              class="lg__history"
              aria-labelledby="lg-history"
              data-testid="league-history"
            >
              <h2 id="lg-history">
                {{ 'student.league.history.title' | translate }}
              </h2>
              <ol class="lg__history-list">
                @for (h of history(); track h.weekStart) {
                  <li class="lg__history-row" [attr.data-week]="h.weekStart">
                    <span class="lg__history-tier" aria-hidden="true">{{
                      tierIcon(h.tier)
                    }}</span>
                    <span class="lg__history-copy">
                      <strong>{{
                        'student.league.history.week'
                          | translate: { date: (h.weekStart | locale: 'date') }
                      }}</strong>
                      <span class="lg__muted">
                        {{
                          'student.league.history.line'
                            | translate
                              : {
                                  tier: ('ui.tier.' + h.tier | translate),
                                  rank: h.finalRank,
                                  size: h.cohortSize,
                                  xp: h.weeklyXp,
                                }
                        }}
                      </span>
                    </span>
                    <span
                      class="lg__history-outcome"
                      [attr.data-outcome]="
                        h.promoted ? 'up' : h.demoted ? 'down' : 'stay'
                      "
                    >
                      {{
                        'student.league.history.' +
                          (h.promoted
                            ? 'promoted'
                            : h.demoted
                              ? 'demoted'
                              : 'stayed') | translate
                      }}
                    </span>
                  </li>
                }
              </ol>
            </section>
          }
        </cdf-offline-gate>
      </div>

      @if (lastWeek(); as lw) {
        <cdf-bottom-sheet
          [open]="sheetOpen()"
          (openChange)="onSheet($event)"
          [title]="'student.league.lastWeek.title' | translate"
        >
          <div class="lw" data-testid="last-week-sheet">
            <p class="lw__headline" [attr.data-outcome]="outcome(lw)">
              {{
                'student.league.lastWeek.' + outcome(lw)
                  | translate: { tier: ('ui.tier.' + lw.newTier | translate) }
              }}
            </p>
            <p>
              {{
                'student.league.lastWeek.finished'
                  | translate
                    : {
                        rank: lw.finalRank,
                        size: lw.cohortSize,
                        tier: ('ui.tier.' + lw.tier | translate),
                      }
              }}
            </p>
            <p class="lg__muted">
              {{
                'student.league.lastWeek.week'
                  | translate: { date: (lw.weekStart | locale: 'date') }
              }}
            </p>
            @if (lw.xpReward || lw.coinReward || lw.freezeAwarded) {
              <div class="lw__rewards">
                @if (lw.xpReward) {
                  <cdf-xp-badge [value]="lw.xpReward" />
                }
                @if (lw.coinReward) {
                  <cdf-coin-badge [value]="lw.coinReward" />
                }
                @if (lw.freezeAwarded) {
                  <span>{{
                    'student.league.lastWeek.freeze' | translate
                  }}</span>
                }
              </div>
            }
          </div>
          <div sheetFooter>
            <cdf-app-button
              kind="primary"
              [fullWidth]="true"
              (buttonClick)="onSheet(false)"
            >
              {{ 'student.league.lastWeek.cta' | translate }}
            </cdf-app-button>
          </div>
        </cdf-bottom-sheet>
      }
    </ion-content>
  `,
  styles: [
    `
      .lg {
        max-width: 1280px;
        margin: 0 auto;
      }
      .lg__history {
        margin-top: var(--cdf-space-4);
      }
      .lg__history h2 {
        font-size: var(--cdf-font-size-md);
        margin: 0 0 var(--cdf-space-2);
      }
      .lg__history-list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 6px;
      }
      .lg__history-row {
        display: flex;
        align-items: center;
        gap: var(--cdf-space-2);
        padding: 10px 12px;
        border-radius: 12px;
        border: 1px solid var(--cdf-color-border);
        background: var(--cdf-color-surface);
      }
      .lg__history-tier {
        font-size: 24px;
      }
      .lg__history-copy {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
      }
      .lg__history-outcome {
        font-size: var(--cdf-font-size-sm);
        font-weight: 600;
      }
      .lg__history-outcome[data-outcome='up'] {
        color: var(--cdf-color-success, inherit);
      }
      .lg__history-outcome[data-outcome='down'] {
        color: var(--cdf-color-danger, inherit);
      }
      .lg__card {
        display: block;
        margin-bottom: var(--cdf-space-2);
      }
      .lg__hero {
        display: flex;
        align-items: center;
        gap: var(--cdf-space-3);
      }
      .lg__tier {
        font-size: 40px;
      }
      .lg__hero-copy h1 {
        margin: 0;
        font-size: var(--cdf-font-size-lg);
      }
      .lg__muted {
        color: var(--cdf-color-text-muted);
        font-size: var(--cdf-font-size-sm);
        margin: 2px 0 0;
        display: inline-flex;
        gap: 4px;
        align-items: center;
      }
      .lg__rank {
        margin-left: auto;
        text-align: right;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 4px;
      }
      .lg__rank-num {
        font-size: 24px;
        font-weight: 800;
      }
      .lg__legend {
        display: flex;
        align-items: center;
        gap: var(--cdf-space-3);
        flex-wrap: wrap;
        font-size: var(--cdf-font-size-sm);
        margin: var(--cdf-space-3) 0 var(--cdf-space-2);
      }
      .lg__zone {
        display: inline-flex;
        gap: 4px;
        align-items: center;
      }
      .lg__zone--up {
        color: var(--cdf-color-success);
      }
      .lg__zone--down {
        color: var(--cdf-color-danger);
      }
      .lg__link {
        margin-left: auto;
        background: none;
        border: 0;
        padding: 4px 0;
        color: var(--cdf-color-primary);
        font: inherit;
        font-weight: 600;
        cursor: pointer;
        text-decoration: underline;
      }
      .lg__portrait {
        display: inline-flex;
        border-radius: 50%;
      }
      .lg__more {
        min-width: 44px;
        min-height: 44px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 0;
        background: none;
        border: 0;
        border-radius: 50%;
        color: var(--cdf-color-text-muted);
        cursor: pointer;
      }
      .lg__more:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }
      .lg__more:focus-visible,
      .lg__portrait:focus-visible,
      .lg__link:focus-visible {
        outline: 2px solid var(--cdf-color-primary);
        outline-offset: 2px;
      }
      .lw__headline {
        font-size: var(--cdf-font-size-lg);
        font-weight: 700;
        margin-top: 0;
      }
      .lw__rewards {
        display: flex;
        gap: var(--cdf-space-2);
        align-items: center;
        flex-wrap: wrap;
      }
    `,
  ],
})
export class LeaguePage {
  private readonly client = inject(LeaguesClient);
  private readonly auth = inject(AuthService);
  protected readonly reportSheet = inject(ReportSheet);
  /** userId → the member's badge portrait (public identity: no nickname). */
  protected readonly portraits = computed(() => {
    const out = new Map<string, PortraitIdentity>();
    for (const m of this.league()?.members ?? [])
      out.set(m.userId, toPortraitIdentity(m.identity, m.userId));
    return out;
  });
  private readonly i18n = inject(I18nService);
  private readonly telemetry = inject(TelemetryService);

  protected readonly loading = signal(true);
  protected readonly errorKey = signal<string | null>(null);
  protected readonly league = signal<CurrentLeague | null>(null);
  protected readonly lastWeek = signal<LastWeekResult | null>(null);
  /** Past weeks (docs/05 League "Past weeks history"). */
  protected readonly history = signal<LeagueHistoryEntry[]>([]);
  protected readonly sheetOpen = signal(false);

  /** Members whose profile I may not open (minors who aren't my friends). */
  protected readonly hiddenProfiles = computed(
    () =>
      new Set(
        (this.league()?.members ?? [])
          .filter((m) => m.profileVisible === false)
          .map((m) => m.userId),
      ),
  );

  protected readonly rows = computed<LeaderboardRow[]>(() =>
    (this.league()?.members ?? []).map((m) => ({
      userId: m.userId,
      displayName: m.displayName,
      weeklyXp: m.weeklyXp,
      level: m.level,
      rank: m.rank,
      isMe: m.isMe,
    })),
  );

  protected readonly resetDay = computed(() => {
    const lg = this.league();
    const locale = this.i18n.currentLocale();
    return lg ? resetWeekday(lg.resetAt, locale) : '';
  });

  private readonly stale = staleOnReentry(inject(MutationTracker));

  constructor() {
    void this.load();
  }

  /** The tab stays mounted: pick up the XP of a lesson just finished. */
  ionViewWillEnter(): void {
    if (this.stale()) void this.refreshStandings();
  }

  /** Quiet: no skeleton, and a failure keeps the standings on screen. */
  private async refreshStandings(): Promise<void> {
    try {
      this.league.set(await this.client.currentLeague());
    } catch {
      // Keep what is shown; pull to refresh reports errors.
    }
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.errorKey.set(null);
    try {
      const lg = await this.client.currentLeague();
      this.league.set(lg);
      this.telemetry.track('league_viewed', {
        tier: lg.tier,
        rank: lg.myRank,
        cohortSize: lg.cohortSize,
      });
    } catch (err) {
      // 404 = not placed in a cohort yet (no XP this week) → empty state.
      if (!(err instanceof ProblemDetailsError && err.isNotFound)) {
        this.errorKey.set(errorMessageKey(err));
      }
      this.league.set(null);
    } finally {
      this.loading.set(false);
    }
    void this.loadLastWeek();
    void this.loadHistory();
  }

  private async loadHistory(): Promise<void> {
    try {
      this.history.set(await this.client.history(12));
    } catch {
      // Older API / feature off: the section stays hidden.
      this.history.set([]);
    }
  }

  private async loadLastWeek(): Promise<void> {
    try {
      const lw = await this.client.lastWeek();
      this.lastWeek.set(lw);
      if (!lw) return;
      if (!lastWeekSeen(lw.weekStart, safeStorage(), this.auth.user()?.id)) {
        this.sheetOpen.set(true);
      }
    } catch {
      // Feature off or offline: nothing to show.
      this.lastWeek.set(null);
    }
  }

  protected async onRefresh(ev: RefresherCustomEvent): Promise<void> {
    await this.load();
    await ev.target.complete();
  }

  /** The row's overflow menu ("Report"). */
  protected more(row: LeaderboardRow): void {
    void this.reportSheet.openOverflow(row.userId, row.displayName);
  }

  protected onSheet(open: boolean): void {
    this.sheetOpen.set(open);
    const lw = this.lastWeek();
    if (!open && lw) {
      try {
        localStorage.setItem(
          lastWeekSeenKey(this.auth.user()?.id),
          lw.weekStart,
        );
      } catch {
        // Storage unavailable — the sheet may show again; harmless.
      }
      this.telemetry.track('league_result_viewed', {
        tier: lw.tier,
        newTier: lw.newTier,
        promoted: lw.promoted,
        demoted: lw.demoted,
        finalRank: lw.finalRank,
      });
    }
  }

  protected outcome(lw: LastWeekResult): 'promoted' | 'demoted' | 'held' {
    return lw.promoted ? 'promoted' : lw.demoted ? 'demoted' : 'held';
  }

  protected tierIcon(tier: string): string {
    return TIER_ICON[tier] ?? '🏅';
  }
}

function safeStorage(): Storage | null {
  try {
    return localStorage;
  } catch {
    return null;
  }
}
