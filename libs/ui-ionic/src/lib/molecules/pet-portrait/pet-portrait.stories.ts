import { ChangeDetectionStrategy, Component } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular';
import type { PetArt } from '@codify/avatar-art';
import { PetPortrait, type PortraitIdentity } from './pet-portrait.js';

const GATO: PetArt = {
  kind: 'species',
  species: 'gato',
  c1: '#ffb347',
  c2: '#e07b1a',
  material: 'none',
  rarePart: 'none',
  accessory: 'laco',
};
const MONSTRO: PetArt = {
  kind: 'monstro',
  body: 'round',
  eyes: 'two',
  mouth: 'smile',
  top: 'cat',
  pattern: 'belly',
  c1: '#8bd448',
  c2: '#3ddbb0',
  material: 'none',
  rarePart: 'none',
  accessory: 'none',
};

const base: PortraitIdentity = {
  displayName: 'Maria Souza',
  pet: { art: GATO, stage: 'adult', nickname: 'Bolinha' },
  frame: { spriteAssetId: 'frame:leaves' },
  background: { spriteAssetId: 'habitat:jungle' },
  color: 'c08',
};

const IDENTITIES: { label: string; id: PortraitIdentity }[] = [
  { label: 'jungle + leaves', id: base },
  {
    label: 'monstro, space + stars',
    id: {
      ...base,
      pet: { art: MONSTRO, stage: 'teen' },
      frame: { spriteAssetId: 'frame:stars' },
      background: { spriteAssetId: 'habitat:space' },
    },
  },
  {
    label: 'colour bg, no frame',
    id: {
      ...base,
      frame: null,
      background: { spriteAssetId: 'color:#ffd23f' },
    },
  },
  {
    label: 'unknown tokens',
    id: {
      ...base,
      frame: { spriteAssetId: 'frame:nope' },
      background: { spriteAssetId: 'habitat:atlantis' },
    },
  },
  {
    label: 'no pet (initials)',
    id: { ...base, pet: null, color: 'c03' },
  },
  {
    label: 'unrenderable pet',
    id: {
      ...base,
      pet: { art: { ...GATO, c1: 'bad' }, stage: 'adult' },
      color: 'c10',
    },
  },
];

@Component({
  selector: 'sb-portrait-matrix',
  imports: [PetPortrait],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (row of rows; track row.label) {
      <div style="display:flex; gap:16px; align-items:center; margin:12px 0">
        <cdf-pet-portrait [identity]="row.id" variant="badge" />
        <cdf-pet-portrait [identity]="row.id" variant="badge" [size]="56" />
        <cdf-pet-portrait [identity]="row.id" variant="card" [own]="true" />
        <cdf-pet-portrait
          [identity]="row.id"
          variant="scene"
          [own]="true"
          mood="happy"
        />
        <small>{{ row.label }}</small>
      </div>
    }
  `,
})
class PortraitMatrix {
  protected readonly rows = IDENTITIES;
}

const meta: Meta<PetPortrait> = {
  title: 'Molecules/PetPortrait',
  component: PetPortrait,
  argTypes: {
    variant: { control: 'select', options: ['badge', 'card', 'scene'] },
    size: { control: 'number' },
    own: { control: 'boolean' },
    decorative: { control: 'boolean' },
    mood: { control: 'select', options: [undefined, 'happy', 'sleepy'] },
  },
  render: (args) => ({
    props: args,
    template: `<cdf-pet-portrait [identity]="identity" [variant]="variant" [size]="size" [own]="own" [mood]="mood" [decorative]="decorative" />`,
  }),
};
export default meta;
type Story = StoryObj<PetPortrait>;

export const Badge: Story = {
  args: { identity: base, variant: 'badge', decorative: true },
};
export const Card: Story = {
  args: { identity: base, variant: 'card', own: true },
};
export const Scene: Story = {
  args: { identity: base, variant: 'scene', own: true, mood: 'happy' },
};
export const InitialsFallback: Story = {
  args: { identity: { ...base, pet: null, color: 'c03' }, variant: 'card' },
};
export const Matrix: Story = {
  render: () => ({
    moduleMetadata: { imports: [PortraitMatrix] },
    template: `<sb-portrait-matrix />`,
  }),
};
