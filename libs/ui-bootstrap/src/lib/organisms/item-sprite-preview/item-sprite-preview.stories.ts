import type { Meta, StoryObj } from '@storybook/angular';
import { ItemSpritePreview, type PreviewItem } from './item-sprite-preview.js';

const BOW: PreviewItem = {
  name: 'Bow',
  slot: 'PET_ACCESSORY',
  rarity: 'UNCOMMON',
  spriteAssetId: 'petacc:laco',
  costCoins: 150,
  requiredLevel: 1,
};

const meta: Meta<ItemSpritePreview> = {
  title: 'Organisms/ItemSpritePreview',
  component: ItemSpritePreview,
  args: { size: 200 },
};
export default meta;
type Story = StoryObj<ItemSpritePreview>;

export const PetAccessory: Story = { args: { item: BOW } };
export const Habitat: Story = {
  args: {
    item: {
      name: 'Castle',
      slot: 'BACKGROUND',
      rarity: 'EPIC',
      spriteAssetId: 'habitat:castle',
      isPremiumOnly: true,
    },
  },
};
export const Frame: Story = {
  args: {
    item: {
      name: 'Laurel',
      slot: 'FRAME',
      rarity: 'RARE',
      spriteAssetId: 'frame:laurel',
    },
  },
};
export const Trick: Story = {
  args: {
    item: {
      name: 'Spin',
      slot: 'EMOTE',
      rarity: 'COMMON',
      spriteAssetId: 'trick:spin',
    },
  },
};
export const Untitled: Story = {
  args: {
    item: { name: '', slot: 'PET_ACCESSORY', spriteAssetId: 'petacc:coroa' },
    size: 140,
  },
};
