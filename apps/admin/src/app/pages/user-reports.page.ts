import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { I18nService, LocalePipe, TranslatePipe } from '@codify/i18n';
import {
  Badge,
  Button,
  ConfirmDialogService,
  EmptyState,
  Skeleton,
  ToastService,
  type BadgeVariant,
} from '@codify/ui-bootstrap';
import {
  PetPortrait,
  type PortraitIdentity,
} from '@codify/ui-ionic/pet-portrait';
import {
  AdminUserReportsClient,
  ProblemDetailsError,
  type AdminUserReportItem,
  type UserReportAction,
  type UserReportReason,
} from '@codify/api-client';
import { AdminErrors } from '../core/errors';
import { LoadError } from '../core/load-error';
import { PET_RARITY_VARIANT } from './pets-catalog.page';

/**
 * The actions for a report, the one that matches its reason first. The API
 * does not check the action against the reason (staff discretion), so all
 * applicable ones stay available.
 */
export function reportActions(
  r: Pick<AdminUserReportItem, 'reason' | 'target' | 'snapshot'>,
): UserReportAction[] {
  const canClear = !!(r.snapshot.petKey ?? r.target.petKey);
  const all: UserReportAction[] = canClear
    ? ['clear_nickname', 'reset_display_name', 'dismiss']
    : ['reset_display_name', 'dismiss'];
  const first: UserReportAction | null =
    r.reason === 'PET_NICKNAME'
      ? 'clear_nickname'
      : r.reason === 'DISPLAY_NAME'
        ? 'reset_display_name'
        : null;
  return first && all.includes(first)
    ? [first, ...all.filter((a) => a !== first)]
    : all;
}

/** The target's owner-view identity as a portrait input. */
export function reportPortrait(r: AdminUserReportItem): PortraitIdentity {
  const id = r.target.identity;
  return {
    displayName: id.displayName,
    pet: id.pet
      ? {
          art: id.pet.art,
          stage: id.pet.stage,
          names: id.pet.names,
          nickname: r.target.currentNickname,
        }
      : null,
    frame: id.frame,
    background: id.background,
    color: id.color,
  };
}

const REASON_VARIANT: Record<UserReportReason, BadgeVariant> = {
  DISPLAY_NAME: 'warning',
  PET_NICKNAME: 'info',
  OTHER: 'neutral',
};

/**
 * Reports queue (ADMIN and SUPPORT): open reports about display names and
 * pet nicknames, oldest first, with the target's portrait and what the
 * reporter saw. Each action asks for confirmation and is audited by the API.
 * `?target=<userId>` narrows the list to one user.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    Badge,
    Button,
    EmptyState,
    LoadError,
    PetPortrait,
    Skeleton,
    TranslatePipe,
    LocalePipe,
  ],
  template: `
    <header class="page-head">
      <div>
        <h1>{{ 'admin.userReports.title' | translate }}</h1>
        <p class="muted">{{ 'admin.userReports.subtitle' | translate }}</p>
      </div>
    </header>

    @if (targetFilter(); as t) {
      <p class="small" data-testid="report-target-filter">
        {{ 'admin.userReports.filteredToUser' | translate }}
        <a routerLink="/user-reports">{{
          'admin.userReports.clearFilter' | translate
        }}</a>
      </p>
    }

    @if (error(); as err) {
      <cdf-admin-load-error [error]="err" (retry)="load(true)" />
    } @else if (loading() && rows().length === 0) {
      <cdf-skeleton shape="rect" height="200px" />
    } @else if (visible().length === 0) {
      <cdf-empty-state
        icon="check-circle"
        [title]="'admin.userReports.emptyTitle' | translate"
        [description]="'admin.userReports.emptyBody' | translate"
      />
    } @else {
      <ul class="reports" data-testid="report-list">
        @for (r of visible(); track r.id) {
          <li class="admin-card report" [attr.data-report-id]="r.id">
            <cdf-pet-portrait [identity]="portrait(r)" variant="card" />
            <div class="report__body">
              <p class="report__head">
                <cdf-badge
                  [variant]="reasonVariant[r.reason]"
                  [subtle]="true"
                  >{{
                    'admin.userReports.reasons.' + r.reason | translate
                  }}</cdf-badge
                >
                @if (r.target.rarity; as rar) {
                  <cdf-badge [variant]="rarityVariant[rar]" [subtle]="true">{{
                    'admin.pets.rarity.' + rar | translate
                  }}</cdf-badge>
                }
                <span class="muted small">{{
                  r.createdAt | locale: 'date'
                }}</span>
              </p>
              <dl class="kv">
                <dt>{{ 'admin.userReports.reported' | translate }}</dt>
                <dd>
                  <a [routerLink]="['/users', r.target.id]">{{
                    r.target.displayName
                  }}</a>
                  @if (r.target.currentNickname) {
                    <span class="muted">
                      · “{{ r.target.currentNickname }}”</span
                    >
                  }
                </dd>
                <dt>{{ 'admin.userReports.reporter' | translate }}</dt>
                <dd>
                  <a [routerLink]="['/users', r.reporter.id]">{{
                    r.reporter.displayName
                  }}</a>
                </dd>
                <dt>{{ 'admin.userReports.snapshot' | translate }}</dt>
                <dd data-testid="report-snapshot">
                  {{ r.snapshot.displayName }}
                  @if (r.snapshot.nickname) {
                    <span class="muted"> · “{{ r.snapshot.nickname }}”</span>
                  }
                </dd>
              </dl>
              <div class="report__actions">
                @for (a of actionsOf(r); track a; let first = $first) {
                  <cdf-button
                    [kind]="first ? 'primary' : 'secondary'"
                    size="sm"
                    [loading]="busy() === r.id + ':' + a"
                    [disabled]="busy() !== null"
                    [attr.data-action]="a"
                    (click)="resolve(r, a)"
                    >{{
                      'admin.userReports.actions.' + a | translate
                    }}</cdf-button
                  >
                }
              </div>
            </div>
          </li>
        }
      </ul>
      @if (nextCursor()) {
        <cdf-button
          kind="secondary"
          [loading]="loading()"
          data-testid="report-more"
          (click)="more()"
          >{{ 'admin.userReports.loadMore' | translate }}</cdf-button
        >
      }
    }
  `,
  styles: [
    `
      .reports {
        list-style: none;
        padding: 0;
        margin: 0 0 var(--cdf-space-3);
        display: grid;
        gap: var(--cdf-space-3);
      }
      .report {
        display: flex;
        gap: var(--cdf-space-4);
        align-items: flex-start;
      }
      .report__body {
        flex: 1;
        min-width: 0;
      }
      .report__head {
        display: flex;
        gap: var(--cdf-space-2);
        align-items: center;
        margin: 0 0 var(--cdf-space-2);
      }
      .report__actions {
        display: flex;
        flex-wrap: wrap;
        gap: var(--cdf-space-2);
      }
      .kv {
        display: grid;
        grid-template-columns: max-content 1fr;
        gap: 4px 16px;
        margin: 0 0 var(--cdf-space-3);
        dt {
          color: var(--cdf-color-text-muted);
        }
        dd {
          margin: 0;
        }
      }
    `,
  ],
})
export class UserReportsPage {
  private readonly client = inject(AdminUserReportsClient);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmDialogService);
  private readonly errors = inject(AdminErrors);
  private readonly route = inject(ActivatedRoute);

  protected readonly reasonVariant = REASON_VARIANT;
  protected readonly rarityVariant = PET_RARITY_VARIANT;
  protected readonly rows = signal<AdminUserReportItem[]>([]);
  protected readonly nextCursor = signal<string | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<unknown>(null);
  /** `<reportId>:<action>` while a resolve runs. */
  protected readonly busy = signal<string | null>(null);

  /** `?target=<userId>`: narrows the open list to one user. */
  protected readonly targetFilter = signal<string | null>(
    this.route.snapshot.queryParamMap.get('target'),
  );
  protected readonly visible = this.rows;

  constructor() {
    void this.load(true);
  }

  protected portrait(r: AdminUserReportItem): PortraitIdentity {
    return reportPortrait(r);
  }

  protected actionsOf(r: AdminUserReportItem): UserReportAction[] {
    return reportActions(r);
  }

  protected async load(reset: boolean): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const page = await this.client.list({
        status: 'OPEN',
        ...(this.targetFilter() ? { targetId: this.targetFilter() } : {}),
        ...(reset || !this.nextCursor() ? {} : { cursor: this.nextCursor() }),
      });
      this.rows.update((cur) => (reset ? page.items : [...cur, ...page.items]));
      this.nextCursor.set(page.nextCursor);
    } catch (err) {
      this.error.set(err);
    } finally {
      this.loading.set(false);
    }
  }

  protected more(): void {
    void this.load(false);
  }

  protected async resolve(
    r: AdminUserReportItem,
    action: UserReportAction,
  ): Promise<void> {
    const name = r.target.displayName;
    const ok = await this.confirm.open({
      title: this.i18n.t(`admin.userReports.confirm.${action}.title`, { name }),
      message: this.i18n.t(`admin.userReports.confirm.${action}.message`, {
        name,
      }),
      confirmLabel: this.i18n.t(`admin.userReports.actions.${action}`),
    });
    if (!ok) return;
    this.busy.set(`${r.id}:${action}`);
    try {
      const petKey = r.snapshot.petKey ?? r.target.petKey ?? undefined;
      const res = await this.client.resolve(
        r.id,
        action,
        action === 'clear_nickname' && petKey ? { petKey } : {},
      );
      this.toast.success(
        this.i18n.t(`admin.userReports.applied.${res.applied}`, {
          count: res.resolved,
        }),
      );
      await this.load(true);
    } catch (err) {
      if (err instanceof ProblemDetailsError && err.status === 409) {
        // Someone else closed it meanwhile: say so and drop the stale row.
        this.toast.info(this.i18n.t('admin.userReports.alreadyClosed'));
        await this.load(true);
      } else {
        this.errors.toast(err, 'admin.errors.actionFailed');
      }
    } finally {
      this.busy.set(null);
    }
  }
}
