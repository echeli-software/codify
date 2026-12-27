import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { AuthService } from '@codify/auth';
import { OverlayHostService } from '@codify/gamification-engine';
import {
  PetsClient,
  type AdoptPetResponse,
  type NestView,
  type PetsOverview,
} from '@codify/api-client';
import type { PetLocale } from '@codify/domain';
import { I18nService, TranslatePipe } from '@codify/i18n';
import { AppButton, BottomSheet } from '@codify/ui-ionic';
import { NetworkStatusService } from '../offline/network-status.service.js';
import { NestCandidates } from '../pages/pets/nest-candidates.component.js';
import { adoptedPetView } from '../pages/pets/nest-panel.component.js';
import { NestOdds } from '../pages/pets/nest-odds.component.js';
import { ActivePetService } from '../pets/active-pet.service.js';

const DISMISS_KEY = 'codify.starterNest.later.';

/** Forget "Not now": the learner asked for the starter nest themselves. */
export function clearStarterNestLater(userId: string | undefined): void {
  try {
    if (userId) sessionStorage.removeItem(DISMISS_KEY + userId);
  } catch {
    /* storage unavailable */
  }
}

/**
 * The free starter nest on Today (spec §7.3), once the first lesson is
 * done: a bottom sheet with the three starter candidates, revealed, the
 * starter odds, and the same adopt-and-name flow as the Ninho tab. "Agora
 * não" hides it for this session; the open starter nest also stays in the
 * Ninho tab. Online-only.
 */
@Component({
  selector: 'cdf-starter-nest-prompt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AppButton, BottomSheet, NestCandidates, NestOdds, TranslatePipe],
  template: `
    @if (nest(); as n) {
      <cdf-bottom-sheet
        [open]="open()"
        (openChange)="onOpenChange($event)"
        [title]="
          (adopted()
            ? 'student.starterNest.adoptedTitle'
            : 'student.starterNest.title'
          ) | translate
        "
      >
        <div class="sn" data-testid="starter-nest">
          @if (!adopted()) {
            <p class="sn__lead">{{ 'student.starterNest.body' | translate }}</p>
          }
          <cdf-nest-candidates
            [nest]="n"
            [locale]="locale()"
            [online]="online()"
            (nestChange)="nest.set($event)"
            (adopted)="onAdopted($event)"
            (finished)="open.set(false)"
            (stale)="onStale()"
          />
          @if (!adopted()) {
            <cdf-nest-odds
              [columns]="[{ kind: n.kind, odds: n.odds }]"
              [locale]="locale()"
              [highlight]="n.kind"
            />
            <div class="sn__actions">
              <cdf-app-button
                kind="ghost"
                [sentence]="true"
                data-testid="starter-nest-later"
                (buttonClick)="later()"
              >
                {{ 'student.starterNest.later' | translate }}
              </cdf-app-button>
            </div>
          }
        </div>
      </cdf-bottom-sheet>
    }
  `,
  styles: [
    `
      .sn {
        display: flex;
        flex-direction: column;
        gap: var(--cdf-space-3);
      }
      .sn__lead {
        margin: 0;
      }
      .sn__actions {
        display: flex;
        justify-content: flex-end;
      }
    `,
  ],
})
export class StarterNestPromptComponent {
  private readonly pets = inject(PetsClient);
  private readonly auth = inject(AuthService);
  private readonly network = inject(NetworkStatusService);
  private readonly i18n = inject(I18nService);
  private readonly activePet = inject(ActivePetService);

  protected readonly online = this.network.online;
  protected readonly locale = computed<PetLocale>(() =>
    this.i18n.currentLocale(),
  );
  protected readonly nest = signal<NestView | null>(null);
  protected readonly open = signal(false);
  protected readonly adopted = signal(false);
  private readonly overlays = inject(OverlayHostService);
  /** A nest is ready; it opens once no celebration is on screen. */
  private readonly ready = signal(false);
  private readonly checks = signal(0);
  /** Open, or about to be: other celebrations on Today wait. */
  readonly busy = computed(
    () => this.checks() > 0 || this.ready() || this.open(),
  );

  constructor() {
    effect(() => {
      if (!this.ready() || this.overlays.current()) return;
      this.ready.set(false);
      this.open.set(true);
    });
    void this.check();
  }

  private dismissKey(): string | null {
    const id = this.auth.user()?.id;
    return id ? DISMISS_KEY + id : null;
  }

  /**
   * Eligible (a lesson done, starter unused): opens the free starter nest.
   * An already-open starter nest (dismissed earlier) is shown again. GET
   * /pets is shared with Today's active-pet refresh (one request per
   * mount), and skipped when the last overview shows the starter used and
   * no nest open — the starter can never come back.
   */
  /**
   * Look again: Today stays mounted while the learner does their first
   * lesson, so it asks on every return (no-op once the sheet is open).
   */
  recheck(): void {
    if (!this.open()) void this.check();
  }

  private async check(): Promise<void> {
    if (this.auth.role() !== 'STUDENT' || !this.network.online()) return;
    const key = this.dismissKey();
    try {
      if (key && sessionStorage.getItem(key)) return;
    } catch {
      /* storage unavailable */
    }
    if (starterDone(this.activePet.lastOverview())) return;
    this.checks.update((n) => n + 1);
    try {
      const o = await this.activePet.overview();
      if (!o) return;
      let nest: NestView | null = null;
      if (o.openNest?.kind === 'starter') nest = o.openNest;
      else if (o.starter.eligible && !o.openNest)
        nest = await this.pets.openStarterNest();
      if (!nest || nest.candidates.length === 0) return;
      this.nest.set(nest);
      this.ready.set(true);
    } catch {
      // Not critical: the starter nest is offered again next time.
    } finally {
      this.checks.update((n) => n - 1);
    }
  }

  /**
   * The starter nest was adopted or changed elsewhere (a lost race): re-read
   * GET /pets — show the starter nest still open, else close the sheet.
   */
  protected async onStale(): Promise<void> {
    const o = await this.activePet.refresh();
    const nest = o?.openNest?.kind === 'starter' ? o.openNest : null;
    if (nest && nest.candidates.length > 0) {
      this.nest.set(nest);
      return;
    }
    this.open.set(false);
    this.nest.set(null);
  }

  protected onOpenChange(open: boolean): void {
    if (!open && this.open()) this.later();
  }

  protected later(): void {
    this.open.set(false);
    const key = this.dismissKey();
    try {
      if (key) sessionStorage.setItem(key, '1');
    } catch {
      /* storage unavailable */
    }
  }

  /** The first pet: it becomes the active pet (the server does the same). */
  protected async onAdopted(res: AdoptPetResponse): Promise<void> {
    this.adopted.set(true);
    if (!this.activePet.pet()) await this.activePet.set(adoptedPetView(res));
  }
}

/** The starter was used and no nest is open: nothing to prompt, ever. */
function starterDone(o: PetsOverview | null): boolean {
  return !!o && o.starter.used && !o.openNest;
}
