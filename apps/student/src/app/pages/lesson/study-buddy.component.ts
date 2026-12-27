import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import { AuthService } from '@codify/auth';
import { DEFAULT_SCENE_PET } from '@codify/avatar-art';
import { TranslatePipe } from '@codify/i18n';
import { PetPortrait, type PortraitIdentity } from '@codify/ui-ionic';
import { IdentityCacheService } from '../../offline/identity-cache.service.js';
import { ActivePetService } from '../../pets/active-pet.service.js';
import { ownPortrait } from '../../pets/portrait-identity.js';

/** What the buddy says: an i18n key with its params. */
export interface BuddyLine {
  key: string;
  params?: Record<string, unknown>;
}

/**
 * The learner's pet beside the quiz button, commenting on each check (the
 * Capybara of the welcome scenes until the first adoption). The portrait
 * hops through the app-wide `PetReactionService`. The line repeats what the
 * question's own feedback already announces, so it is hidden from screen
 * readers.
 */
@Component({
  selector: 'cdf-study-buddy',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PetPortrait, TranslatePipe],
  host: { 'aria-hidden': 'true', 'data-testid': 'study-buddy' },
  template: `
    <cdf-pet-portrait
      variant="card"
      [size]="48"
      [own]="true"
      [identity]="portrait()"
    />
    <!-- Tracked by key, so each new line fades in. -->
    @for (l of [line()]; track l.key) {
      <span class="sb__line">{{ l.key | translate: l.params }}</span>
    }
  `,
  styles: [
    `
      :host {
        display: flex;
        align-items: center;
        gap: var(--cdf-space-2);
        flex: 1 1 0;
        min-width: 0;
      }
      cdf-pet-portrait {
        flex: none;
      }
      .sb__line {
        min-width: 0;
        padding: var(--cdf-space-2) var(--cdf-space-3);
        border-radius: 4px 14px 14px 14px;
        background: var(--cdf-color-primary-subtle, rgba(124, 77, 255, 0.12));
        color: var(--cdf-color-text);
        font-size: var(--cdf-font-size-sm);
        line-height: 1.3;
        animation: sb-in 200ms var(--cdf-motion-easing-emphasized) both;
      }
      @keyframes sb-in {
        from {
          opacity: 0;
          transform: translateX(-6px);
        }
      }
      @media (min-width: 768px) {
        :host {
          flex: 0 1 auto;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .sb__line {
          animation: none;
        }
      }
    `,
  ],
})
export class StudyBuddy {
  readonly line = input.required<BuddyLine>();

  private readonly auth = inject(AuthService);
  private readonly identity = inject(IdentityCacheService);
  private readonly activePet = inject(ActivePetService);

  protected readonly portrait = computed<PortraitIdentity>(() => {
    const own = ownPortrait(this.identity.identity(), {
      pet: this.activePet.pet(),
    });
    return own?.pet
      ? own
      : {
          displayName: this.auth.user()?.displayName ?? '',
          pet: { art: DEFAULT_SCENE_PET, stage: 'adult' },
          frame: null,
          background: null,
          color: own?.color ?? 'c12',
        };
  });
}
