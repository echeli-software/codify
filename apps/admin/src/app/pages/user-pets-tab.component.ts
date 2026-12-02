import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { I18nService, LocalePipe, TranslatePipe } from '@codify/i18n';
import {
  Badge,
  Button,
  ConfirmDialogService,
  FormField,
  Input,
  Skeleton,
  ToastService,
} from '@codify/ui-bootstrap';
import { PetComponent } from '@codify/avatar-art';
import {
  PetPortrait,
  type PortraitIdentity,
} from '@codify/ui-ionic/pet-portrait';
import {
  AdminPetsClient,
  type AdminPetWalletGrantResult,
  type AdminUserPets,
  type PetView,
} from '@codify/api-client';
import { AdminErrors } from '../core/errors';
import { LoadError } from '../core/load-error';
import { PET_RARITY_VARIANT } from './pets-catalog.page';

/** Most of each the API accepts per grant (the wallet then caps it). */
export const PET_GRANT_MAX = 3;

/** The grant form's starting amounts: one invite, no treats. */
function emptyGrantForm(): {
  invites: number | string | null;
  treats: number | string | null;
} {
  return { invites: 1, treats: 0 };
}

/** Whole numbers 0–3, at least one above zero; else the error key. */
export function petGrantError(
  invites: unknown,
  treats: unknown,
): string | null {
  const ok = (v: unknown) =>
    v === null ||
    v === '' ||
    (Number.isInteger(Number(v)) &&
      Number(v) >= 0 &&
      Number(v) <= PET_GRANT_MAX);
  const total = Number(invites || 0) + Number(treats || 0);
  return ok(invites) && ok(treats) && total > 0
    ? null
    : 'admin.pets.user.grantEmpty';
}

/**
 * User detail → Pets (ADMIN): the student's adopted pets, wallet, codex
 * progress and open nest, read-only — plus "grant invite/treat", capped at
 * the wallet maximum and audited by the API (`user.pet_wallet_granted`).
 */
@Component({
  selector: 'cdf-user-pets-tab',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    Badge,
    Button,
    FormField,
    Input,
    LoadError,
    PetComponent,
    PetPortrait,
    RouterLink,
    Skeleton,
    TranslatePipe,
    LocalePipe,
  ],
  template: `
    @if (error(); as err) {
      <cdf-admin-load-error [error]="err" (retry)="load()" />
    } @else if (data(); as d) {
      <div class="split">
        <section class="admin-card" data-testid="pet-wallet">
          <h2>{{ 'admin.pets.user.wallet' | translate }}</h2>
          <dl class="kv">
            <dt>{{ 'admin.pets.user.invites' | translate }}</dt>
            <dd>
              {{
                'admin.pets.user.ofMax'
                  | translate
                    : { value: d.wallet.invites, max: d.wallet.maxInvites }
              }}
            </dd>
            <dt>{{ 'admin.pets.user.treats' | translate }}</dt>
            <dd>
              {{
                'admin.pets.user.ofMax'
                  | translate
                    : { value: d.wallet.treats, max: d.wallet.maxTreats }
              }}
            </dd>
            <dt>{{ 'admin.pets.user.codex' | translate }}</dt>
            <dd>
              {{
                'admin.pets.user.codexCount'
                  | translate: { owned: d.codex.owned, total: d.codex.total }
              }}
            </dd>
            <dt>{{ 'admin.pets.user.starter' | translate }}</dt>
            <dd>
              {{
                (d.starter.used
                  ? 'admin.pets.user.starterUsed'
                  : d.starter.eligible
                    ? 'admin.pets.user.starterAvailable'
                    : 'admin.pets.user.starterLocked'
                ) | translate
              }}
            </dd>
          </dl>

          <form class="grant" (submit)="grant($event)">
            <h3>{{ 'admin.pets.user.grantTitle' | translate }}</h3>
            <p class="muted small">
              {{ 'admin.pets.user.grantHelp' | translate }}
            </p>
            <div class="form-grid form-grid--2">
              <cdf-form-field
                [label]="'admin.pets.user.grantInvites' | translate"
                controlId="pet-grant-invites"
              >
                <cdf-input
                  inputId="pet-grant-invites"
                  name="invites"
                  type="number"
                  [(ngModel)]="form.invites"
                />
              </cdf-form-field>
              <cdf-form-field
                [label]="'admin.pets.user.grantTreats' | translate"
                controlId="pet-grant-treats"
              >
                <cdf-input
                  inputId="pet-grant-treats"
                  name="treats"
                  type="number"
                  [(ngModel)]="form.treats"
                />
              </cdf-form-field>
            </div>
            @if (grantError(); as e) {
              <p class="form-error" role="alert">{{ e | translate }}</p>
            }
            <cdf-button
              kind="primary"
              type="submit"
              [loading]="granting()"
              data-testid="pet-grant"
              >{{ 'admin.pets.user.grantButton' | translate }}</cdf-button
            >
          </form>
        </section>

        <section class="admin-card" data-testid="pet-open-nest">
          <h2>{{ 'admin.pets.user.openNest' | translate }}</h2>
          @if (d.openNest; as n) {
            <p class="small">
              <cdf-badge variant="info" [subtle]="true">{{
                'admin.pets.user.nestKinds.' + n.kind | translate
              }}</cdf-badge>
              @if (n.rerollUsed) {
                {{ 'admin.pets.user.rerollUsed' | translate }} ·
              }
              {{
                'admin.pets.user.pity'
                  | translate
                    : { count: n.pity.count, threshold: n.pity.threshold }
              }}
            </p>
            <ul class="pets">
              @for (c of n.candidates; track c.key) {
                <li>
                  <cdf-pet [art]="c.art" [size]="56" [animate]="false" />
                  <span>{{ c.names[locale()] }}</span>
                  <cdf-badge
                    [variant]="rarityVariant[c.rarity]"
                    [subtle]="true"
                    >{{
                      'admin.pets.rarity.' + c.rarity | translate
                    }}</cdf-badge
                  >
                </li>
              }
            </ul>
          } @else {
            <p class="muted">{{ 'admin.pets.user.noOpenNest' | translate }}</p>
          }
        </section>
      </div>

      <section class="admin-card" data-testid="pet-owned">
        <h2>{{ 'admin.pets.user.owned' | translate }}</h2>
        @if (d.owned.length === 0) {
          <p class="muted">{{ 'admin.pets.user.ownedEmpty' | translate }}</p>
        } @else {
          <ul class="pets">
            @for (p of d.owned; track p.key) {
              <li [attr.data-key]="p.key">
                <cdf-pet-portrait
                  [identity]="portrait(p)"
                  variant="card"
                  [size]="72"
                />
                <span>
                  <strong>{{ p.nickname ?? p.names[locale()] }}</strong>
                  @if (p.nickname) {
                    <span class="muted small"> · {{ p.names[locale()] }}</span>
                  }
                </span>
                <span class="chips">
                  <cdf-badge
                    [variant]="rarityVariant[p.rarity]"
                    [subtle]="true"
                    >{{
                      'admin.pets.rarity.' + p.rarity | translate
                    }}</cdf-badge
                  >
                  @if (isActive(p)) {
                    <cdf-badge variant="success">{{
                      'admin.pets.user.active' | translate
                    }}</cdf-badge>
                  }
                </span>
                <span class="muted small">
                  {{ 'admin.pets.user.sources.' + p.source | translate }} ·
                  {{
                    'admin.pets.user.adoptedAt'
                      | translate: { date: (p.adoptedAt | locale: 'date') }
                  }}
                </span>
                @if (p.nickname) {
                  <cdf-button
                    kind="secondary"
                    size="sm"
                    [loading]="clearing() === p.key"
                    data-testid="pet-clear-nickname"
                    (click)="clearNickname(p)"
                    >{{
                      'admin.pets.user.clearNickname' | translate
                    }}</cdf-button
                  >
                }
              </li>
            }
          </ul>
        }
        <p class="small">
          <a
            [routerLink]="['/user-reports']"
            [queryParams]="{ target: userId() }"
            data-testid="pet-reports-link"
            >{{ 'admin.pets.user.reportsAbout' | translate }}</a
          >
        </p>
      </section>
    } @else {
      <cdf-skeleton shape="rect" height="200px" />
    }
  `,
  styles: [
    `
      .kv {
        display: grid;
        grid-template-columns: max-content 1fr;
        gap: 6px 16px;
        dt {
          color: var(--cdf-color-text-muted);
        }
        dd {
          margin: 0;
        }
      }
      .grant {
        display: flex;
        flex-direction: column;
        gap: var(--cdf-space-2);
        align-items: flex-start;
      }
      .pets {
        list-style: none;
        padding: 0;
        margin: 0;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
        gap: var(--cdf-space-3);
        li {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 4px;
        }
      }
      .chips {
        display: flex;
        gap: 4px;
      }
    `,
  ],
})
export class UserPetsTab {
  private readonly client = inject(AdminPetsClient);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmDialogService);
  private readonly errors = inject(AdminErrors);

  readonly userId = input.required<string>();
  /** For the confirmation dialog. */
  readonly displayName = input('');

  protected readonly rarityVariant = PET_RARITY_VARIANT;
  protected readonly data = signal<AdminUserPets | null>(null);
  protected readonly error = signal<unknown>(null);
  protected readonly granting = signal(false);
  /** Key of the pet whose nickname is being cleared. */
  protected readonly clearing = signal<string | null>(null);
  protected readonly grantError = signal<string | null>(null);
  protected form = emptyGrantForm();
  protected readonly locale = computed(() =>
    this.i18n.currentLocale() === 'en-US' ? 'en-US' : 'pt-BR',
  );

  constructor() {
    effect(() => {
      this.userId();
      untracked(() => void this.load());
    });
  }

  protected portrait(p: PetView): PortraitIdentity {
    return {
      displayName: this.displayName(),
      pet: {
        art: p.art,
        stage: p.stage,
        nickname: p.nickname,
        names: p.names,
      },
      frame: null,
      background: null,
      color: 'c12',
    };
  }

  /** Moderation: removes the nickname (the owner gets a notice), then reloads. */
  protected async clearNickname(p: PetView): Promise<void> {
    if (!p.nickname) return;
    const ok = await this.confirm.open({
      title: this.i18n.t('admin.pets.user.clearTitle'),
      message: this.i18n.t('admin.pets.user.clearMessage', {
        nickname: p.nickname,
        pet: p.names[this.locale()],
        name: this.displayName(),
      }),
      confirmLabel: this.i18n.t('admin.pets.user.clearNickname'),
      confirmKind: 'danger',
    });
    if (!ok) return;
    this.clearing.set(p.key);
    try {
      const res = await this.client.clearPetName(this.userId(), p.key);
      this.toast.success(
        this.i18n.t(
          res.cleared
            ? 'admin.pets.user.cleared'
            : 'admin.pets.user.nothingToClear',
        ),
      );
      await this.load();
    } catch (e) {
      this.errors.toast(e, 'admin.errors.actionFailed');
    } finally {
      this.clearing.set(null);
    }
  }

  protected isActive(p: PetView): boolean {
    return this.data()?.active?.key === p.key;
  }

  protected async load(): Promise<void> {
    this.error.set(null);
    this.data.set(null);
    try {
      this.data.set(await this.client.userPets(this.userId()));
    } catch (err) {
      this.error.set(err);
    }
  }

  /** Success, or a warning when the cap (or a replay) cut the grant. */
  private notifyGrant(
    res: AdminPetWalletGrantResult,
    asked: { invites: number; treats: number },
  ): void {
    const g = res.granted;
    if (res.replayed)
      this.toast.info(this.i18n.t('admin.pets.user.grantReplayed'));
    else if (g.invites === 0 && g.treats === 0)
      this.toast.warn(this.i18n.t('admin.pets.user.grantCapped'));
    else if (g.invites < asked.invites || g.treats < asked.treats)
      this.toast.warn(this.i18n.t('admin.pets.user.grantPartial', g));
    else this.toast.success(this.i18n.t('admin.pets.user.granted', g));
  }

  protected async grant(ev: Event): Promise<void> {
    ev.preventDefault();
    const err = petGrantError(this.form.invites, this.form.treats);
    this.grantError.set(err);
    if (err) return;
    const invites = Number(this.form.invites || 0);
    const treats = Number(this.form.treats || 0);
    const ok = await this.confirm.open({
      title: this.i18n.t('admin.pets.user.confirmTitle', {
        name: this.displayName(),
      }),
      message: this.i18n.t('admin.pets.user.confirmMessage', {
        invites,
        treats,
      }),
      confirmLabel: this.i18n.t('admin.pets.user.grantButton'),
    });
    if (!ok) return;
    this.granting.set(true);
    try {
      const res = await this.client.grantWallet(this.userId(), {
        invites,
        treats,
      });
      this.notifyGrant(res, { invites, treats });
      this.data.update((d) => (d ? { ...d, wallet: res.wallet } : d));
      // A new grant starts from the defaults, so a second click never
      // repeats a larger amount by accident.
      if (!res.replayed) this.form = emptyGrantForm();
    } catch (e) {
      this.errors.toast(e, 'admin.errors.actionFailed');
    } finally {
      this.granting.set(false);
    }
  }
}
