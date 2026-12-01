import type { Meta, StoryObj } from '@storybook/angular';
import { ADVENTURER, HAIR_COLORS, SKIN_COLORS } from '@codify/ui-core';
import {
  AvatarRenderer,
  type AvatarSlot,
  type AvatarSprite,
} from './avatar-renderer.js';
import { SAMPLE_SPRITE_URLS } from '../../atoms/item-sprite/sample-sprites.js';

/**
 * The sample sprites are `data:image/svg+xml` URIs, which the composite's
 * URL filter rejects (only png/webp/jpeg/gif data URIs pass). Serve them as
 * `blob:` URLs instead, like a locally cached upload.
 */
const asBlobUrl = (dataUri: string): string =>
  URL.createObjectURL(
    new Blob([decodeURIComponent(dataUri.slice(dataUri.indexOf(',') + 1))], {
      type: 'image/svg+xml',
    }),
  );
const SPRITES = {
  crown: asBlobUrl(SAMPLE_SPRITE_URLS.crown),
  scarf: asBlobUrl(SAMPLE_SPRITE_URLS.scarf),
  frame: asBlobUrl(SAMPLE_SPRITE_URLS.frame),
};

const FULL: Partial<Record<AvatarSlot, AvatarSprite>> = {
  BACKGROUND: { spriteAssetId: 'part:background.sky', name: 'Sky' },
  HAT: { spriteAssetId: 'part:hat.cap', name: 'Cap' },
  GLASSES: { spriteAssetId: 'part:glasses.round', name: 'Round glasses' },
  TOP: { spriteAssetId: 'part:top.hoodie', name: 'Hoodie' },
  HELD: { spriteAssetId: 'part:held.mug', name: 'Mug' },
  PET: { spriteAssetId: 'emoji:🐈', name: 'Cat' },
  FRAME: { spriteAssetId: 'color:#ffd700', name: 'Gold Frame' },
};

const meta: Meta<AvatarRenderer> = {
  title: 'Molecules/AvatarRenderer',
  component: AvatarRenderer,
  render: (args) => ({
    props: args,
    template: `<cdf-avatar-renderer [config]="config" [equipped]="equipped" [size]="size" [level]="level" [showLevelRing]="showLevelRing" [animate]="animate" [interactive]="interactive" [reaction]="reaction" />`,
  }),
  args: {
    animate: false,
    interactive: false,
    reaction: 'none',
  },
};
export default meta;
type Story = StoryObj<AvatarRenderer>;

export const BaseOnly: Story = {
  args: {
    config: { skinColor: SKIN_COLORS[3] },
    equipped: {},
    size: 180,
    level: null,
    showLevelRing: false,
  },
};

export const FullyDressed: Story = {
  args: {
    config: {
      skinColor: SKIN_COLORS[2],
      hair: 'long05',
      hairColor: HAIR_COLORS[3],
    },
    equipped: FULL,
    size: 180,
    level: 14,
    showLevelRing: true,
  },
};

/** The sizes the app uses: leaderboard 32, Today 72, profile 96, pages 160. */
export const Sizes: Story = {
  render: () => ({
    props: { sizes: [32, 72, 96, 160], equipped: FULL },
    template: `
      <div style="display:flex; gap:24px; align-items:flex-end;">
        @for (s of sizes; track s) {
          <cdf-avatar-renderer
            [config]="{ seed: 'sizes', hair: 'short05', skinColor: '#b9875a' }"
            [equipped]="equipped"
            [size]="s"
            [showLevelRing]="s >= 72"
            [level]="12"
          />
        }
      </div>
    `,
    moduleMetadata: { imports: [AvatarRenderer] },
  }),
};

/** Uploaded sprites (API `spriteUrl`) mixed with parts. */
export const UploadedSprites: Story = {
  args: {
    config: { skinColor: SKIN_COLORS[3] },
    equipped: {
      BACKGROUND: { spriteAssetId: 'color:#e7f5ff', name: 'Sky' },
      HAT: {
        spriteAssetId: '01960000-0000-7000-8000-000000000001',
        spriteUrl: SPRITES.crown,
        name: 'Crown',
      },
      ACCESSORY: {
        spriteAssetId: '01960000-0000-7000-8000-000000000002',
        spriteUrl: SPRITES.scarf,
        name: 'Scarf',
      },
      FRAME: {
        spriteAssetId: '01960000-0000-7000-8000-000000000003',
        spriteUrl: SPRITES.frame,
        name: 'Royal frame',
      },
    },
    size: 180,
    level: null,
    showLevelRing: false,
  },
};

/** All 8 skin colours. */
export const SkinTones: Story = {
  render: () => ({
    props: { tones: SKIN_COLORS },
    template: `
      <div style="display:flex; gap:12px; flex-wrap:wrap;">
        @for (tone of tones; track tone) {
          <cdf-avatar-renderer [config]="{ skinColor: tone }" [size]="96" />
        }
      </div>
    `,
    moduleMetadata: { imports: [AvatarRenderer] },
  }),
};

/** Hair options × hair colours. */
export const Hair: Story = {
  render: () => ({
    props: { styles: ADVENTURER.hair, colors: HAIR_COLORS },
    template: `
      <div style="display:flex; gap:12px; flex-wrap:wrap;">
        @for (h of styles; track h; let i = $index) {
          <cdf-avatar-renderer
            [config]="{ hair: h, hairColor: colors[i % colors.length], skinColor: '#b9875a' }"
            [size]="96"
          />
        }
      </div>
    `,
    moduleMetadata: { imports: [AvatarRenderer] },
  }),
};

/**
 * Reactions: a cheer hop (400ms) and a wave tilt (600ms). Click a button to
 * replay; nothing moves under reduced motion.
 */
export const Reactions: Story = {
  render: () => ({
    props: { reaction: 'none', equipped: FULL },
    template: `
      <div style="display:flex; gap:12px; align-items:center;">
        <cdf-avatar-renderer
          [config]="{ seed: 'react', hair: 'short05', skinColor: '#93603b' }"
          [equipped]="equipped"
          [reaction]="reaction"
          [animate]="true"
          [size]="140"
        />
        <button type="button" (click)="reaction = 'cheer'" data-testid="cheer">Cheer</button>
        <button type="button" (click)="reaction = 'wave'" data-testid="wave">Wave</button>
        <button type="button" (click)="reaction = 'none'">Reset</button>
      </div>
    `,
    moduleMetadata: { imports: [AvatarRenderer] },
  }),
};

/** Rarity glow per item (a filter applied by the composite). */
export const RarityGlow: Story = {
  args: {
    config: { skinColor: SKIN_COLORS[1], hair: 'long05' },
    equipped: {
      HAT: {
        spriteAssetId: 'part:hat.crown',
        name: 'Crown',
        rarity: 'LEGENDARY',
      },
      GLASSES: {
        spriteAssetId: 'part:glasses.visor',
        name: 'Visor',
        rarity: 'RARE',
      },
      PET: { spriteAssetId: 'emoji:🐉', name: 'Dragon', rarity: 'EPIC' },
    },
    size: 180,
    level: null,
    showLevelRing: false,
  },
};

/** Tap-to-customize: a focusable button that emits `avatarClick`. */
export const Interactive: Story = {
  args: {
    config: { skinColor: SKIN_COLORS[6] },
    equipped: FULL,
    size: 140,
    level: 3,
    showLevelRing: true,
    interactive: true,
    animate: true,
  },
};
