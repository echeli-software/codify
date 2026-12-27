import {
  ChangeDetectionStrategy,
  Component,
  input,
  signal,
} from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular';
import {
  CHEER_MS,
  PET_SHOP_ACCESSORIES,
  PetComponent,
  SPECIES_KEYS,
  type PetArt,
  type PetStage,
  type SpeciesKey,
} from '@codify/avatar-art';

/**
 * Every species' cheer at every stage, wearing something: the accessory must
 * stay in place. Press "Cheer" to play them all; the monster hops.
 */

const STAGES: PetStage[] = ['baby', 'teen', 'adult'];
const COLORS: Record<SpeciesKey, [string, string]> = {
  capivara: ['#b5835a', '#7a5233'],
  sapo: ['#6cc644', '#ff8a3d'],
  morcego: ['#6b5aa6', '#ffb347'],
  coruja: ['#a47551', '#ffb347'],
  pato: ['#ffd23f', '#ff8a1f'],
  robo: ['#9aa8bd', '#4ade80'],
  axolote: ['#ff9ecf', '#ff4f9a'],
  polvo: ['#b388ff', '#7c4dff'],
  gato: ['#ffb347', '#e07b1a'],
  dragao: ['#4cc38a', '#ffd23f'],
};
const ROWS: { label: string; make: (accessory: string) => PetArt }[] = [
  ...SPECIES_KEYS.map((species) => ({
    label: `${species} ${CHEER_MS[species]} ms`,
    make: (accessory: string) =>
      ({
        kind: 'species',
        species,
        c1: COLORS[species][0],
        c2: COLORS[species][1],
        material: 'none',
        rarePart: 'none',
        accessory,
      }) as PetArt,
  })),
  {
    label: 'monster (hop)',
    make: (accessory: string) =>
      ({
        kind: 'monstro',
        body: 'round',
        eyes: 'two',
        mouth: 'smile',
        top: 'none',
        pattern: 'belly',
        c1: '#8bd448',
        c2: '#3ddbb0',
        material: 'none',
        rarePart: 'none',
        accessory,
      }) as PetArt,
  },
];

@Component({
  selector: 'sb-pets-cheers',
  imports: [PetComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" (click)="play()">Cheer</button>
    <div style="display:flex; flex-wrap:wrap; gap:16px; margin-top:16px">
      @for (row of rows; track row.label) {
        <figure style="margin:0; text-align:center; font-size:12px">
          @for (stage of stages; track stage) {
            <cdf-pet
              [art]="row.make(accessory())"
              [stage]="stage"
              [size]="size()"
              [reaction]="reaction()"
            />
          }
          <figcaption>{{ row.label }}</figcaption>
        </figure>
      }
    </div>
  `,
})
class PetsCheers {
  readonly accessory = input('gorro');
  readonly size = input(96);
  protected readonly stages = STAGES;
  protected readonly rows = ROWS;
  protected readonly reaction = signal<'none' | 'hop'>('none');

  protected play(): void {
    this.reaction.set('none');
    setTimeout(() => this.reaction.set('hop'));
  }
}

const meta: Meta<PetsCheers> = {
  title: 'Pets/Cheers',
  component: PetsCheers,
  argTypes: {
    accessory: { control: 'select', options: PET_SHOP_ACCESSORIES },
    size: { control: 'number' },
  },
  render: (args) => ({
    props: args,
    template: `<sb-pets-cheers [accessory]="accessory" [size]="size" />`,
  }),
};
export default meta;

export const Cheers: StoryObj<PetsCheers> = {
  args: { accessory: 'gorro', size: 96 },
};
