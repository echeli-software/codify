import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { PetComponent, type PetArt, type PetStage } from '@codify/avatar-art';
import { TranslatePipe } from '@codify/i18n';
import { AppButton } from '../../atoms/app-button/app-button.js';

/** When the pet changes. */
export const PET_GROWTH_FLASH_MS = 1000;
/** When the button shows. */
export const PET_GROWTH_DONE_MS = 2000;

let seq = 0;

/**
 * A pet grows up: its old stage, a flash, the new one, its name and a
 * button. A tap, Enter or Space goes straight to the end (Enter or Space again
 * closes it); Escape closes it at any time.
 * With `reducedMotion` it opens at the end, with no flash. Shown through the
 * RewardOrchestrator; the host plays the cue on `grew`.
 */
@Component({
  selector: 'cdf-pet-growth-overlay',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AppButton, CdkTrapFocus, PetComponent, TranslatePipe],
  template: `
    <div
      #dialog
      class="grow"
      role="dialog"
      aria-modal="true"
      tabindex="-1"
      data-testid="pet-growth-scene"
      [attr.data-phase]="phase()"
      [attr.aria-labelledby]="eyebrowId"
      cdkTrapFocus
      (click)="finish()"
      (keydown.enter)="advance($event)"
      (keydown.space)="advance($event)"
      (keydown.tab)="holdTab($event)"
      (keydown.escape)="dismissed.emit()"
    >
      <!-- The new stage shows a second after the dialog took the focus. -->
      <p class="grow__spoken" aria-live="polite">
        @if (grown()) {
          {{ 'ui.petGrowth.' + stage() | translate: { name: name() } }}
        }
      </p>
      <div class="grow__card">
        <p class="grow__eyebrow" [id]="eyebrowId">
          {{ 'ui.petGrowth.eyebrow' | translate }}
        </p>
        <div class="grow__stage">
          <cdf-pet
            [art]="art()"
            [stage]="grown() ? stage() : from()"
            [size]="200"
            [animate]="!reducedMotion()"
            [reaction]="grown() ? 'hop' : 'none'"
          />
          @if (phase() === 'after') {
            <span class="grow__flash" aria-hidden="true"></span>
          }
        </div>
        <div class="grow__end" [class.grow__end--hidden]="!grown()">
          <h2 class="grow__title">
            {{ 'ui.petGrowth.' + stage() | translate: { name: name() } }}
          </h2>
        </div>
        <div class="grow__end" [class.grow__end--hidden]="phase() !== 'done'">
          <cdf-app-button
            kind="primary"
            size="lg"
            data-testid="pet-growth-scene-close"
            (buttonClick)="dismissed.emit()"
          >
            {{ 'common.continue' | translate }}
          </cdf-app-button>
        </div>
      </div>
    </div>
  `,
  styleUrl: './pet-growth-overlay.scss',
})
export class PetGrowthOverlay {
  readonly art = input.required<PetArt>();
  readonly from = input.required<PetStage>();
  readonly stage = input.required<PetStage>();
  /** Nickname, or the pet's public name. */
  readonly name = input.required<string>();
  readonly reducedMotion = input(false);

  /** The new stage is on screen: time for its sound. */
  readonly grew = output<void>();
  readonly dismissed = output<void>();

  protected readonly eyebrowId = `cdf-pet-growth-title-${++seq}`;
  private readonly step = signal<'before' | 'after' | 'done'>('before');
  protected readonly phase = computed(() =>
    this.reducedMotion() ? 'done' : this.step(),
  );
  protected readonly grown = computed(() => this.phase() !== 'before');
  private readonly dialog =
    viewChild.required<ElementRef<HTMLElement>>('dialog');
  private readonly timers = [
    setTimeout(() => this.step.set('after'), PET_GROWTH_FLASH_MS),
    setTimeout(() => this.finish(), PET_GROWTH_DONE_MS),
  ];

  constructor() {
    const before = document.activeElement as HTMLElement | null;
    effect(() => {
      if (this.grown()) this.grew.emit();
    });
    afterNextRender(() => this.dialog().nativeElement.focus());
    inject(DestroyRef).onDestroy(() => {
      this.timers.forEach(clearTimeout);
      before?.focus?.();
    });
  }

  /** Enter or Space on the dialog itself; the button handles its own. */
  protected advance(ev: Event): void {
    // A key held down since the last overlay is not an answer to this one.
    if (ev.target !== this.dialog().nativeElement) return;
    if ((ev as KeyboardEvent).repeat) return;
    if (this.phase() === 'done') this.dismissed.emit();
    else this.finish();
  }

  /** Nothing to tab to until the button shows: keep focus on the dialog. */
  protected holdTab(ev: Event): void {
    if (this.phase() !== 'done') ev.preventDefault();
  }

  protected finish(): void {
    this.timers.forEach(clearTimeout);
    this.step.set('done');
  }
}
