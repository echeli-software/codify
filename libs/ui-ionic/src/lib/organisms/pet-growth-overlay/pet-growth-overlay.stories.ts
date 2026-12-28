import type { Meta, StoryObj } from '@storybook/angular';
import type { PetArt } from '@codify/avatar-art';
import { PetGrowthOverlay } from './pet-growth-overlay.js';

const SAPO: PetArt = {
  kind: 'species',
  species: 'sapo',
  c1: '#6cc644',
  c2: '#ff8a3d',
  material: 'none',
  rarePart: 'none',
  accessory: 'gorro',
};

const meta: Meta<PetGrowthOverlay> = {
  title: 'Organisms/PetGrowthOverlay',
  component: PetGrowthOverlay,
  parameters: { layout: 'fullscreen' },
  args: { art: SAPO, name: 'Pipoca', from: 'baby', stage: 'teen' },
};
export default meta;
type Story = StoryObj<PetGrowthOverlay>;

export const Teen: Story = {};
export const Adult: Story = { args: { from: 'teen', stage: 'adult' } };
export const ReducedMotion: Story = { args: { reducedMotion: true } };
