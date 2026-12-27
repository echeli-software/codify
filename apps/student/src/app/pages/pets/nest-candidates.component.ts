import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  PetsClient,
  toProblemDetails,
  type AdoptPetResponse,
  type NestCandidate,
  type NestView,
} from '@codify/api-client';
import { PetComponent } from '@codify/avatar-art';
import {
  checkName,
  NICKNAME_MAX_LENGTH,
  PET_FAMILY_NAMES,
  petEntry,
  type PetLocale,
} from '@codify/domain';
import {
  MotionAndSoundService,
  PET_STAGE_RATE,
  RewardOrchestrator,
  SoundService,
  confettiBurst,
  petVoiceCue,
} from '@codify/gamification-engine';
import { TranslatePipe } from '@codify/i18n';
import { AppButton } from '@codify/ui-ionic';
import { AppToastService } from '../../platform/app-toast.service.js';
import {
  PetRarityChip,
  petChipKind,
  type PetChipKind,
} from './pet-rarity-chip.component.js';

/** Pets error codes with their own message (`student.pets.nest.error.*`). */
const NEST_ERROR_KEYS: Record<string, string> = {
  'pets.no_invite': 'noInvite',
  'pets.no_treat': 'noTreat',
  'pets.reroll_used': 'rerollUsed',
  'pets.not_a_candidate': 'notACandidate',
  'pets.no_open_nest': 'noOpenNest',
  'pets.already_owned': 'alreadyOwned',
};

/**
 * Errors meaning the nest on screen is out of date (adopted or changed in
 * another tab or device): the owner re-reads GET /pets.
 */
const STALE_NEST_CODES = new Set([
  'pets.no_open_nest',
  'pets.not_a_candidate',
  'pets.already_owned',
]);

/** True when `err` says the shown nest is stale (see STALE_NEST_CODES). */
export function isStaleNestError(err: unknown): boolean {
  return STALE_NEST_CODES.has(petsErrorCode(err) ?? '');
}

/** The ProblemDetails `code` of a pets endpoint error, if any. */
export function petsErrorCode(err: unknown): string | null {
  try {
    return toProblemDetails(err).code ?? null;
  } catch {
    return null;
  }
}

/** Toasts a nest error: its own message when known, else the generic one. */
export function toastNestError(toast: AppToastService, err: unknown): void {
  const key = NEST_ERROR_KEYS[petsErrorCode(err) ?? ''];
  if (key)
    toast.show({ message: `student.pets.nest.error.${key}`, kind: 'error' });
  else toast.error(err);
}

type Step = 'pick' | 'name' | 'done';

/**
 * An open nest's candidates, always revealed (no closed box, spin or
 * near-miss): three cards that fade up in a 40ms stagger, the one free
 * reroll, then the adopt flow — an optional nickname (≤ 20, name filter, "Pular"
 * allowed) and a celebration (hop, confetti, `success` cue). Shared by the
 * Ninho tab and the starter nest prompt on Today. Online-only.
 */
@Component({
  selector: 'cdf-nest-candidates',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AppButton, PetComponent, PetRarityChip, TranslatePipe],
  template: `
    @switch (step()) {
      @case ('pick') {
        <p class="nc__lead">
          {{ 'student.pets.nest.candidates' | translate }}
        </p>
        <!--
          The app's stagger recipe (.cdf-stagger > *, 200ms fade-up, 40ms
          step; off under reduced motion). Cards are tracked by key, so the
          reroll's new cards fade up again.
        -->
        <div class="nc__cards cdf-stagger">
          @for (c of nest().candidates; track c.key) {
            <article
              class="nc__card"
              data-testid="nest-candidate"
              [attr.data-key]="c.key"
              [style.--cdf-i]="$index"
            >
              <cdf-pet [art]="c.art" stage="baby" [size]="88" />
              <cdf-pet-rarity-chip [kind]="chip(c)" />
              <strong class="nc__name">{{ c.names[locale()] }}</strong>
              <span class="nc__family">{{
                'student.pets.nest.family' | translate: { name: family(c) }
              }}</span>
              <cdf-app-button
                kind="primary"
                size="sm"
                [sentence]="true"
                data-testid="nest-adopt"
                [disabled]="!online()"
                [ariaLabel]="
                  'student.pets.nest.adoptAria'
                    | translate: { name: c.names[locale()] }
                "
                (buttonClick)="pick(c)"
              >
                {{ 'student.pets.nest.adopt' | translate }}
              </cdf-app-button>
            </article>
          }
        </div>
        <p class="nc__muted">{{ 'student.pets.nest.others' | translate }}</p>
        @if (!nest().rerollUsed) {
          <cdf-app-button
            kind="secondary"
            size="sm"
            [sentence]="true"
            data-testid="nest-reroll"
            [disabled]="!online()"
            [loading]="rerolling()"
            (buttonClick)="reroll()"
          >
            {{ 'student.pets.nest.reroll' | translate }}
          </cdf-app-button>
        }
      }
      @case ('name') {
        @if (picked(); as c) {
          <form
            class="nc__naming"
            data-testid="nest-naming"
            (submit)="$event.preventDefault(); adopt(true)"
          >
            <cdf-pet [art]="c.art" stage="baby" [size]="120" />
            <h3 class="nc__title">
              {{ 'student.pets.nest.name.title' | translate }}
            </h3>
            <label class="nc__label" for="nest-name-input">
              {{ 'student.pets.nest.name.label' | translate }}
            </label>
            <input
              id="nest-name-input"
              class="nc__input"
              data-testid="nest-name-input"
              [value]="draft()"
              [maxLength]="nameMax"
              [placeholder]="c.names[locale()]"
              [attr.aria-invalid]="nameError() || null"
              [attr.aria-describedby]="nameError() ? 'nest-name-error' : null"
              [disabled]="adopting()"
              (input)="onDraft($event)"
            />
            @if (nameError()) {
              <p
                id="nest-name-error"
                class="nc__error"
                role="alert"
                data-testid="nest-name-error"
              >
                {{ 'student.pets.nameNotAllowed' | translate }}
              </p>
            }
            <p class="nc__muted">
              {{ 'student.pets.nest.name.hint' | translate }}
            </p>
            <div class="nc__actions">
              <cdf-app-button
                kind="ghost"
                size="sm"
                [sentence]="true"
                data-testid="nest-name-back"
                [disabled]="adopting()"
                (buttonClick)="back()"
              >
                {{ 'student.pets.nest.name.back' | translate }}
              </cdf-app-button>
              <cdf-app-button
                kind="secondary"
                size="sm"
                [sentence]="true"
                data-testid="nest-name-skip"
                [disabled]="!online() || adopting()"
                (buttonClick)="adopt(false)"
              >
                {{ 'student.pets.nest.name.skip' | translate }}
              </cdf-app-button>
              <cdf-app-button
                kind="primary"
                size="sm"
                [sentence]="true"
                data-testid="nest-name-confirm"
                [disabled]="!online()"
                [loading]="adopting()"
                (buttonClick)="adopt(true)"
              >
                {{ 'student.pets.nest.name.confirm' | translate }}
              </cdf-app-button>
            </div>
          </form>
        }
      }
      @case ('done') {
        @if (adoptedPet(); as p) {
          <div class="nc__done" data-testid="nest-celebration" role="status">
            <cdf-pet
              [art]="p.art"
              [stage]="p.stage"
              [size]="140"
              reaction="hop"
            />
            <h3 class="nc__title">
              {{
                'student.pets.nest.done.title'
                  | translate: { name: p.nickname ?? p.names[locale()] }
              }}
            </h3>
            <p class="nc__muted">
              {{
                'student.pets.nest.done.body'
                  | translate: { name: p.nickname ?? p.names[locale()] }
              }}
            </p>
            <cdf-app-button
              kind="primary"
              [sentence]="true"
              data-testid="nest-done"
              (buttonClick)="finished.emit()"
            >
              {{ 'student.pets.nest.done.continue' | translate }}
            </cdf-app-button>
          </div>
        }
      }
    }
  `,
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
        gap: var(--cdf-space-3);
      }
      .nc__lead,
      .nc__title {
        margin: 0;
        font-weight: 700;
      }
      .nc__title {
        font-size: var(--cdf-font-size-lg);
        text-align: center;
      }
      .nc__cards {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: var(--cdf-space-2);
      }
      .nc__card {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        min-width: 0;
        padding: var(--cdf-space-3) var(--cdf-space-1);
        border: 1px solid var(--cdf-color-border);
        border-radius: var(--cdf-radius-lg);
        background: var(--cdf-color-surface);
        text-align: center;
      }
      .nc__name {
        font-size: var(--cdf-font-size-sm);
        line-height: 1.25;
        overflow-wrap: anywhere;
      }
      .nc__family,
      .nc__muted {
        font-size: var(--cdf-font-size-xs);
        color: var(--cdf-color-text-muted);
      }
      .nc__family {
        margin-bottom: auto;
        padding-bottom: 4px;
      }
      .nc__muted {
        margin: 0;
      }
      .nc__naming,
      .nc__done {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--cdf-space-2);
        text-align: center;
      }
      .nc__label {
        align-self: stretch;
        text-align: start;
        font-size: var(--cdf-font-size-sm);
        font-weight: 600;
      }
      .nc__input {
        align-self: stretch;
        font: inherit;
        padding: 8px 12px;
        border: 1px solid var(--cdf-color-border);
        border-radius: var(--cdf-radius-md);
        background: var(--cdf-color-surface);
        color: var(--cdf-color-text);
      }
      .nc__error {
        align-self: stretch;
        margin: 0;
        text-align: start;
        color: var(--cdf-color-danger-text);
        font-size: var(--cdf-font-size-sm);
      }
      .nc__actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        align-self: stretch;
        gap: var(--cdf-space-2);
      }
    `,
  ],
})
export class NestCandidates {
  private readonly pets = inject(PetsClient);
  private readonly toast = inject(AppToastService);
  private readonly sound = inject(SoundService);
  private readonly motion = inject(MotionAndSoundService);
  private readonly orchestrator = inject(RewardOrchestrator);

  readonly nest = input.required<NestView>();
  readonly locale = input.required<PetLocale>();
  readonly online = input(true);

  /** The nest after the reroll. */
  readonly nestChange = output<NestView>();
  /** The adoption succeeded (the celebration is showing). */
  readonly adopted = output<AdoptPetResponse>();
  /** "Continuar" after the celebration. */
  readonly finished = output<void>();
  /**
   * The nest changed elsewhere (a lost race: adopted in another tab, pet
   * already owned): the owner reloads the overview.
   */
  readonly stale = output<void>();

  protected readonly nameMax = NICKNAME_MAX_LENGTH;
  /** The nickname failed the name filter (here or on the server). */
  protected readonly nameError = signal(false);
  protected readonly step = signal<Step>('pick');
  protected readonly picked = signal<NestCandidate | null>(null);
  protected readonly draft = signal('');
  protected readonly adopting = signal(false);
  protected readonly rerolling = signal(false);
  protected readonly adoptedPet = signal<AdoptPetResponse | null>(null);

  protected chip(c: NestCandidate): PetChipKind {
    const e = petEntry(c.key);
    return e ? petChipKind(e) : c.rarity;
  }

  /** "Família Selva" (candidates carry no family; the catalog has it). */
  protected family(c: NestCandidate): string {
    const f = petEntry(c.key)?.family;
    return f ? PET_FAMILY_NAMES[this.locale()][f] : '';
  }

  protected pick(c: NestCandidate): void {
    if (!this.online()) return;
    this.picked.set(c);
    this.draft.set('');
    this.nameError.set(false);
    this.step.set('name');
  }

  protected back(): void {
    this.picked.set(null);
    this.step.set('pick');
  }

  protected onDraft(ev: Event): void {
    this.nameError.set(false);
    this.draft.set((ev.target as HTMLInputElement).value);
  }

  protected async reroll(): Promise<void> {
    if (!this.online() || this.rerolling() || this.nest().rerollUsed) return;
    this.rerolling.set(true);
    try {
      this.nestChange.emit(await this.pets.reroll());
      this.sound.playCue('sheetOpen');
    } catch (err) {
      this.failed(err);
    } finally {
      this.rerolling.set(false);
    }
  }

  /**
   * POST adopt with the nickname (`withName`) or none ("Pular"). The name
   * filter runs first; a name it rejects, or the server's 400
   * `pets.name_not_allowed`, shows inline and nothing is adopted.
   */
  protected async adopt(withName: boolean): Promise<void> {
    const c = this.picked();
    if (!c || !this.online() || this.adopting()) return;
    let nickname: string | null = null;
    if (withName) {
      const check = checkName(this.draft(), {
        maxLength: NICKNAME_MAX_LENGTH,
      });
      if (!check.ok) {
        this.nameError.set(true);
        return;
      }
      nickname = check.value;
    }
    this.adopting.set(true);
    try {
      const res = await this.pets.adopt(c.key, nickname);
      this.adoptedPet.set(res);
      this.step.set('done');
      this.celebrate(res);
      this.adopted.emit(res);
    } catch (err) {
      if (petsErrorCode(err) === 'pets.name_not_allowed')
        this.nameError.set(true);
      else this.failed(err);
    } finally {
      this.adopting.set(false);
    }
  }

  /** Toasts the error; a stale nest goes back to the cards and asks for a reload. */
  private failed(err: unknown): void {
    toastNestError(this.toast, err);
    if (!isStaleNestError(err)) return;
    this.back();
    this.stale.emit();
  }

  /**
   * Hop (the template), confetti and the `success` cue, then the new pet
   * says hello; with badges the overlay and its cue come next instead.
   */
  private celebrate(res: AdoptPetResponse): void {
    this.sound.playCue('success');
    if (!res.badgesUnlocked?.length)
      this.sound.playCue(petVoiceCue(res.art), {
        delayMs: 700,
        rate: PET_STAGE_RATE['baby'],
      });
    if (!this.motion.reducedMotion() && typeof window !== 'undefined') {
      void confettiBurst({
        x: window.innerWidth / 2,
        y: window.innerHeight / 3,
      }).catch(() => undefined);
    }
    if (res.badgesUnlocked?.length) {
      // A completed family: the badge overlay, with the flat reward the
      // badge paid (none → display-only, the counters stay).
      const xp = sum(res.badgesUnlocked.map((b) => b.reward?.xp ?? 0));
      const coins = sum(res.badgesUnlocked.map((b) => b.reward?.coins ?? 0));
      void this.orchestrator.grant({
        kind: 'badgeUnlock',
        canonical: { xp, coins },
        badgesUnlocked: res.badgesUnlocked.map((b) => ({
          id: b.id,
          slug: b.slug,
          name: b.name,
          icon: b.icon,
          description: b.description,
        })),
        displayOnly: xp === 0 && coins === 0,
      });
    }
  }
}

function sum(ns: number[]): number {
  return ns.reduce((a, n) => a + Math.max(0, n), 0);
}
