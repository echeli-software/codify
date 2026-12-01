import type { Meta, StoryObj } from '@storybook/angular';
import { Component, signal } from '@angular/core';
import {
  ADVENTURER,
  DEFAULT_AVATAR_CONFIG,
  HAIR_COLORS,
  SHIRT_COLORS,
  SKIN_COLORS,
  type AvatarConfig,
} from '@codify/ui-core';
import { AvatarRenderer } from '../avatar-renderer/avatar-renderer.js';
import {
  AvatarOptionGrid,
  type AvatarOptionField,
} from './avatar-option-grid.js';

const LOOK: AvatarConfig = {
  ...DEFAULT_AVATAR_CONFIG,
  seed: 'story',
  hair: 'long05',
  hairColor: HAIR_COLORS[2],
  skinColor: SKIN_COLORS[4],
  features: ['freckles'],
};

const meta: Meta<AvatarOptionGrid> = {
  title: 'Molecules/AvatarOptionGrid',
  component: AvatarOptionGrid,
  args: { config: LOOK, field: 'mouth', options: ADVENTURER.mouth },
  render: (args) => ({
    props: args,
    template: `<div style="max-width: 398px"><cdf-avatar-option-grid [config]="config" [field]="field" [options]="options" /></div>`,
  }),
};
export default meta;
type Story = StoryObj<AvatarOptionGrid>;

export const Mouth: Story = {};
/** 45 options: tiles use content-visibility:auto. */
export const Hair: Story = {
  args: { field: 'hair', options: ADVENTURER.hair },
};
export const Glasses: Story = {
  args: { field: 'glasses', options: ADVENTURER.glasses },
};
export const Features: Story = {
  args: { field: 'features', options: ADVENTURER.features },
};
/** Colour fields render swatches. */
export const SkinColour: Story = {
  args: { field: 'skinColor', options: SKIN_COLORS },
};

const SECTIONS: {
  field: AvatarOptionField;
  title: string;
  options: readonly string[];
}[] = [
  { field: 'skinColor', title: 'Skin', options: SKIN_COLORS },
  { field: 'hair', title: 'Hair', options: ADVENTURER.hair },
  { field: 'hairColor', title: 'Hair colour', options: HAIR_COLORS },
  { field: 'eyes', title: 'Eyes', options: ADVENTURER.eyes },
  { field: 'eyebrows', title: 'Eyebrows', options: ADVENTURER.eyebrows },
  { field: 'mouth', title: 'Mouth', options: ADVENTURER.mouth },
  { field: 'glasses', title: 'Glasses', options: ADVENTURER.glasses },
  { field: 'earrings', title: 'Earrings', options: ADVENTURER.earrings },
  { field: 'features', title: 'Details', options: ADVENTURER.features },
  { field: 'shirtColor', title: 'Shirt colour', options: SHIRT_COLORS },
];

/** The dressing room's look editor: live preview + every section. */
@Component({
  selector: 'cdf-story-look-editor',
  imports: [AvatarOptionGrid, AvatarRenderer],
  template: `
    <div style="display:flex;flex-direction:column;gap:8px;max-width:398px">
      <div style="display:flex;justify-content:center">
        <cdf-avatar-renderer [config]="look()" [size]="160" />
      </div>
      @for (s of sections; track s.field) {
        <h3 style="margin:12px 0 4px;font:600 14px system-ui">{{ s.title }}</h3>
        <cdf-avatar-option-grid
          [config]="look()"
          [field]="s.field"
          [options]="s.options"
          [label]="s.title"
          (pick)="apply($event)"
        />
      }
    </div>
  `,
})
class LookEditorStory {
  protected readonly sections = SECTIONS;
  protected readonly look = signal<AvatarConfig>(LOOK);
  protected apply(patch: Partial<AvatarConfig>): void {
    this.look.update((l) => ({ ...l, ...patch }));
  }
}

export const DressingRoom: StoryObj = {
  render: () => ({
    moduleMetadata: { imports: [LookEditorStory] },
    template: `<cdf-story-look-editor />`,
  }),
};
