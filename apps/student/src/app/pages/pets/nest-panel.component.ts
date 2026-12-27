import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  PetsClient,
  type AdoptPetResponse,
  type NestView,
  type PetView,
  type PetsOverview,
} from '@codify/api-client';
import type { PetLocale } from '@codify/domain';
import { SoundService } from '@codify/gamification-engine';
import { TranslatePipe } from '@codify/i18n';
import { AppButton, EmptyState } from '@codify/ui-ionic';
import { NetworkStatusService } from '../../offline/network-status.service.js';
import { AppToastService } from '../../platform/app-toast.service.js';
import {
  NestCandidates,
  petsErrorCode,
  toastNestError,
} from './nest-candidates.component.js';
import { NestOdds, type NestOddsColumn } from './nest-odds.component.js';

/** The adopted pet as a collection entry (without `badgesUnlocked`). */
export function adoptedPetView(res: AdoptPetResponse): PetView {
  const pet: PetView & { badgesUnlocked?: unknown } = { ...res };
  delete pet.badgesUnlocked;
  return pet;
}

/**
 * The Ninho tab (spec §7.3): the invite and treat wallet (no buy button
 * anywhere — nests are never priced), "Abrir ninho" with the treat toggle,
 * the open nest's candidates and the odds table, which is always visible.
 * Nest actions are online-only. The page owns the overview: this panel
 * emits the changed overview, and the adopted pet.
 */
@Component({
  selector: 'cdf-nest-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AppButton, EmptyState, NestCandidates, NestOdds, TranslatePipe],
  template: `
    <div
      class="np__wallet"
      role="group"
      data-testid="nest-wallet"
      [attr.aria-label]="'student.pets.nest.walletLabel' | translate"
    >
      <span class="np__chip" data-testid="nest-invites">
        {{
          'student.pets.nest.invites' | translate: { count: wallet().invites }
        }}
        <small>{{
          'student.pets.nest.max' | translate: { max: wallet().maxInvites }
        }}</small>
      </span>
      <span class="np__chip" data-testid="nest-treats">
        {{ 'student.pets.nest.treats' | translate: { count: wallet().treats } }}
        <small>{{
          'student.pets.nest.max' | translate: { max: wallet().maxTreats }
        }}</small>
      </span>
    </div>

    @if (shownNest(); as n) {
      <section
        class="np__nest"
        data-testid="nest-open"
        [attr.data-kind]="n.kind"
      >
        <h2 class="np__h2">
          {{ 'student.pets.nest.kind.' + n.kind | translate }}
        </h2>
        <cdf-nest-candidates
          [nest]="n"
          [locale]="locale()"
          [online]="online()"
          (nestChange)="onNestChange($event)"
          (adopted)="onAdopted($event)"
          (finished)="celebrating.set(null)"
          (stale)="refresh.emit()"
        />
      </section>
    } @else if (complete()) {
      <cdf-empty-state
        icon="paw"
        data-testid="nest-complete"
        [title]="'student.pets.nest.empty.completeTitle' | translate"
        [description]="'student.pets.nest.empty.complete' | translate"
      />
    } @else if (wallet().invites < 1) {
      <cdf-empty-state
        scene="welcome3"
        data-testid="nest-no-invites"
        [title]="'student.pets.nest.empty.noInvitesTitle' | translate"
        [description]="'student.pets.nest.empty.noInvites' | translate"
      />
    } @else {
      <div class="np__open">
        @if (wallet().treats > 0) {
          <label class="np__toggle">
            <input
              type="checkbox"
              role="switch"
              data-testid="nest-use-treat"
              [checked]="useTreat()"
              [disabled]="!online() || opening()"
              (change)="useTreat.set($any($event.target).checked)"
            />
            <span>
              {{ 'student.pets.nest.useTreat' | translate }}
              <small>{{ 'student.pets.nest.useTreatHint' | translate }}</small>
            </span>
          </label>
        }
        <cdf-app-button
          kind="primary"
          [fullWidth]="true"
          [sentence]="true"
          data-testid="nest-open-btn"
          [disabled]="!online()"
          [loading]="opening()"
          (buttonClick)="open()"
        >
          {{ 'student.pets.nest.open' | translate }}
        </cdf-app-button>
      </div>
    }

    <cdf-nest-odds
      class="np__odds"
      [columns]="oddsColumns()"
      [locale]="locale()"
      [highlight]="highlight()"
      [pityThreshold]="
        shownNest()?.kind === 'starter' ? null : overview().pityThreshold
      "
    />
  `,
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
        gap: var(--cdf-space-4);
      }
      .np__wallet {
        display: flex;
        flex-wrap: wrap;
        gap: var(--cdf-space-2);
      }
      .np__chip {
        display: inline-flex;
        align-items: baseline;
        gap: 6px;
        padding: 6px 12px;
        border-radius: 999px;
        border: 1px solid var(--cdf-color-border);
        background: var(--cdf-color-surface);
        font-weight: 600;
        font-size: var(--cdf-font-size-sm);
      }
      .np__chip small {
        font-weight: 400;
        color: var(--cdf-color-text-muted);
      }
      .np__h2 {
        margin: 0 0 var(--cdf-space-2);
        font-size: var(--cdf-font-size-md);
      }
      .np__open {
        display: flex;
        flex-direction: column;
        gap: var(--cdf-space-3);
      }
      .np__open cdf-app-button {
        display: block;
      }
      .np__toggle {
        display: flex;
        align-items: flex-start;
        gap: var(--cdf-space-2);
        font-weight: 600;
        cursor: pointer;
      }
      .np__toggle input {
        margin-top: 3px;
        width: 18px;
        height: 18px;
        accent-color: var(--cdf-color-primary);
      }
      .np__toggle small {
        display: block;
        font-weight: 400;
        font-size: var(--cdf-font-size-xs);
        color: var(--cdf-color-text-muted);
      }
    `,
  ],
})
export class NestPanel {
  private readonly pets = inject(PetsClient);
  private readonly network = inject(NetworkStatusService);
  private readonly toast = inject(AppToastService);
  private readonly sound = inject(SoundService);

  readonly overview = input.required<PetsOverview>();
  readonly locale = input.required<PetLocale>();

  /** The overview after opening a nest or the reroll. */
  readonly overviewChange = output<PetsOverview>();
  /** A pet was adopted (the page adds it to the collection). */
  readonly adopted = output<PetView>();
  /** The shown nest is stale (a lost race): the page re-reads GET /pets. */
  readonly refresh = output<void>();

  protected readonly online = this.network.online;
  protected readonly useTreat = signal(false);
  protected readonly opening = signal(false);
  /** Opening found nothing left to adopt (`pets.collection_complete`). */
  protected readonly complete = signal(false);
  /** The adopted nest, kept on screen through the celebration. */
  protected readonly celebrating = signal<NestView | null>(null);

  protected readonly wallet = computed(() => this.overview().wallet);
  protected readonly shownNest = computed(
    () => this.celebrating() ?? this.overview().openNest,
  );
  protected readonly oddsColumns = computed<NestOddsColumn[]>(() => {
    const n = this.shownNest();
    if (n?.kind === 'starter') return [{ kind: 'starter', odds: n.odds }];
    const { invite, treat } = this.overview().odds;
    return [
      { kind: 'invite', odds: invite },
      { kind: 'treat', odds: treat },
    ];
  });
  protected readonly highlight = computed(
    () =>
      this.shownNest()?.kind ??
      (this.useTreat() && this.wallet().treats > 0 ? 'treat' : 'invite'),
  );

  /** POST /pets/nests: spends an invite (and a treat with the toggle). */
  protected async open(): Promise<void> {
    if (!this.online() || this.opening()) return;
    const useTreat = this.useTreat() && this.wallet().treats > 0;
    this.opening.set(true);
    try {
      const nest = await this.pets.openNest({ useTreat });
      this.sound.playCue('chest');
      const o = this.overview();
      this.overviewChange.emit({
        ...o,
        openNest: nest,
        wallet: {
          ...o.wallet,
          invites: Math.max(0, o.wallet.invites - 1),
          treats: Math.max(0, o.wallet.treats - (useTreat ? 1 : 0)),
        },
      });
      this.useTreat.set(false);
    } catch (err) {
      const code = petsErrorCode(err);
      if (code === 'pets.collection_complete') this.complete.set(true);
      else if (code === 'pets.nest_open') await this.resume();
      else toastNestError(this.toast, err);
    } finally {
      this.opening.set(false);
    }
  }

  /** A nest is already open elsewhere (another tab or device): show it. */
  private async resume(): Promise<void> {
    try {
      const nest = await this.pets.currentNest();
      if (nest)
        this.overviewChange.emit({ ...this.overview(), openNest: nest });
    } catch (err) {
      this.toast.error(err);
    }
  }

  protected onNestChange(nest: NestView): void {
    this.overviewChange.emit({ ...this.overview(), openNest: nest });
  }

  protected onAdopted(res: AdoptPetResponse): void {
    this.celebrating.set(this.shownNest());
    this.adopted.emit(adoptedPetView(res));
  }
}
