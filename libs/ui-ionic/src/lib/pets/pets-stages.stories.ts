import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular';
import { PetComponent, type PetArt, type PetStage } from '@codify/avatar-art';

const STAGES: PetStage[] = ['baby', 'teen', 'adult'];

const PETS: { label: string; art: PetArt }[] = [
  { label: 'capivara', art: { kind: 'species', species: 'capivara', c1: '#b5835a', c2: '#7a5233', material: 'none', rarePart: 'none', accessory: 'none' } },
  { label: 'gato', art: { kind: 'species', species: 'gato', c1: '#ffb347', c2: '#e07b1a', material: 'none', rarePart: 'none', accessory: 'laco' } },
  { label: 'monstrinho', art: { kind: 'monstro', body: 'round', eyes: 'two', mouth: 'smile', top: 'cat', pattern: 'belly', c1: '#8bd448', c2: '#3ddbb0', material: 'none', rarePart: 'none', accessory: 'none' } },
];

@Component({
  selector: 'sb-pets-stages',
  imports: [PetComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (pet of pets; track pet.label) {
      <h3 style="margin:16px 0 4px">{{ pet.label }}</h3>
      <div style="display:flex; gap:16px; align-items:flex-end">
        @for (stage of stages; track stage) {
          <figure style="margin:0; text-align:center; font-size:12px">
            <cdf-pet [art]="pet.art" [stage]="stage" [size]="size()" [animate]="animate()" />
            <figcaption>{{ stage }}</figcaption>
          </figure>
        }
        <figure style="margin:0; text-align:center; font-size:12px">
          <cdf-pet [art]="pet.art" [size]="size()" [silhouette]="true" />
          <figcaption>silhouette</figcaption>
        </figure>
      </div>
    }
  `,
})
class PetsStages {
  readonly size = input(120);
  readonly animate = input(true);
  protected readonly stages = STAGES;
  protected readonly pets = PETS;
}

const meta: Meta<PetsStages> = {
  title: 'Pets/Stages',
  component: PetsStages,
  argTypes: { size: { control: 'number' }, animate: { control: 'boolean' } },
  render: (args) => ({
    props: args,
    template: `<sb-pets-stages [size]="size" [animate]="animate" />`,
  }),
};
export default meta;

export const Stages: StoryObj<PetsStages> = { args: { size: 120, animate: false } };
