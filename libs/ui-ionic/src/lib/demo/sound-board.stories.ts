import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular';
import {
  SFX_BASE_URL,
  SOUND_CUE_NAMES,
  SoundService,
  type SoundCue,
} from '@codify/gamification-engine';
import { AppButton } from '../atoms/app-button/app-button.js';
import { AppCard } from '../atoms/app-card/app-card.js';

/** One button per SoundCue; plays through the real SoundService (samples, synth fallback). */
@Component({
  selector: 'sb-sound-board',
  imports: [AppButton, AppCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <cdf-app-card>
      <h3 class="sb-sound__title">Sound board</h3>
      <div class="sb-sound__grid">
        @for (cue of cues; track cue) {
          <cdf-app-button kind="secondary" (buttonClick)="play(cue)">
            {{ cue }}
          </cdf-app-button>
        }
      </div>
      <label class="sb-sound__toggle"
        ><input
          type="checkbox"
          [checked]="sound.soundEnabled()"
          (change)="sound.setSoundEnabled($any($event.target).checked)"
        />
        Sound</label
      >
    </cdf-app-card>
  `,
  styles: [
    `
      .sb-sound__title {
        margin: 0 0 16px;
      }
      .sb-sound__grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
        gap: 8px;
      }
      .sb-sound__toggle {
        display: block;
        margin-top: 16px;
        font-size: 14px;
      }
    `,
  ],
})
class SoundBoard {
  protected readonly sound = inject(SoundService);
  protected readonly cues: readonly SoundCue[] = SOUND_CUE_NAMES;

  protected play(cue: SoundCue): void {
    this.sound.playCue(cue);
  }
}

const meta: Meta<SoundBoard> = {
  title: 'Demo/SoundBoard',
  component: SoundBoard,
  parameters: { layout: 'padded' },
  decorators: [
    // Storybook serves apps/student/public/assets/sfx at /assets/sfx (staticDirs).
    applicationConfig({
      providers: [{ provide: SFX_BASE_URL, useValue: '/assets/sfx/' }],
    }),
  ],
};
export default meta;
type Story = StoryObj<SoundBoard>;

export const Playground: Story = {};
