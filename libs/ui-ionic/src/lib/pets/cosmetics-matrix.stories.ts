import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular';
import {
  PET_SHOP_ACCESSORIES,
  PetComponent,
  SPECIES_KEYS,
  type MonstroArt,
  type PetArt,
  type PetStage,
} from '@codify/avatar-art';
import { FRAME_KEYS, HABITAT_KEYS } from '@codify/domain';
import { PetPortrait, type PortraitIdentity } from '../molecules/pet-portrait/pet-portrait.js';

/** Product sign-off matrix (spec §5): every cosmetic on every body. */

const STAGES: PetStage[] = ['baby', 'teen', 'adult'];
const BODIES: MonstroArt['body'][] = ['round', 'egg', 'blob', 'pear'];
const SPECIES_COLORS: Record<string, [string, string]> = {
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

interface Body {
  label: string;
  make: (accessory: string) => PetArt;
}
const BODY_DEFS: Body[] = [
  ...SPECIES_KEYS.map((species) => ({
    label: species,
    make: (accessory: string) =>
      ({
        kind: 'species',
        species,
        c1: SPECIES_COLORS[species][0],
        c2: SPECIES_COLORS[species][1],
        material: 'none',
        rarePart: 'none',
        accessory,
      }) as PetArt,
  })),
  ...BODIES.map((body) => ({
    label: `monstro ${body}`,
    make: (accessory: string) =>
      ({
        kind: 'monstro',
        body,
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
  })),
];

const CELLS = BODY_DEFS.flatMap((b) =>
  STAGES.map((stage) => ({ label: `${b.label} / ${stage}`, body: b, stage })),
);

@Component({
  selector: 'sb-accessory-matrix',
  imports: [PetComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (acc of accessories; track acc) {
      <h3 style="margin:16px 0 4px">{{ acc }} ({{ cells.length }} cells)</h3>
      <div style="display:flex; flex-wrap:wrap; gap:4px">
        @for (cell of cells; track cell.label) {
          <figure style="margin:0; text-align:center; font-size:9px; width:64px">
            <cdf-pet [art]="cell.body.make(acc)" [stage]="cell.stage" [size]="56" [animate]="false" />
            <figcaption>{{ cell.label }}</figcaption>
          </figure>
        }
      </div>
    }
  `,
})
class AccessoryMatrix {
  protected readonly accessories = PET_SHOP_ACCESSORIES;
  protected readonly cells = CELLS;
}

const SIZES = [32, 96, 160];
const THEMES = [
  { name: 'light', bg: '#ffffff', fg: '#1b1a24' },
  { name: 'dark', bg: '#16151d', fg: '#f1eff7' },
];
const PET: PetArt = BODY_DEFS[8].make('none'); // gato

@Component({
  selector: 'sb-scene-matrix',
  imports: [PetPortrait],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (theme of themes; track theme.name) {
      <section [style.background]="theme.bg" [style.color]="theme.fg" style="padding:12px; margin:8px 0">
        <h3 style="margin:0 0 8px">{{ kind() }} — {{ theme.name }}</h3>
        @for (key of keys(); track key) {
          <div style="display:flex; gap:12px; align-items:flex-end; margin:6px 0">
            <small style="width:110px">{{ key }}</small>
            @for (px of sizes; track px) {
              <cdf-pet-portrait
                [identity]="identityOf(key)"
                [variant]="px === 32 ? 'badge' : px === 96 ? 'card' : 'scene'"
                [size]="px"
              />
            }
          </div>
        }
      </section>
    }
  `,
})
class SceneMatrix {
  readonly kind = input<'habitats' | 'frames'>('habitats');
  protected readonly keys = computed<readonly string[]>(() =>
    this.kind() === 'habitats' ? HABITAT_KEYS : FRAME_KEYS,
  );
  protected readonly themes = THEMES;
  protected readonly sizes = SIZES;
  protected identityOf(key: string): PortraitIdentity {
    return {
      displayName: 'Maria Souza',
      pet: { art: PET, stage: 'adult' },
      background: this.kind() === 'habitats' ? { spriteAssetId: `habitat:${key}` } : { spriteAssetId: 'habitat:sky' },
      frame: this.kind() === 'frames' ? { spriteAssetId: `frame:${key}` } : null,
      color: 'c08',
    };
  }
}

const meta: Meta = { title: 'Pets/Cosmetics matrix' };
export default meta;
type Story = StoryObj;

export const Accessories: Story = {
  render: () => ({
    moduleMetadata: { imports: [AccessoryMatrix] },
    template: `<sb-accessory-matrix />`,
  }),
};
export const Habitats: Story = {
  render: () => ({
    moduleMetadata: { imports: [SceneMatrix] },
    template: `<sb-scene-matrix kind="habitats" />`,
  }),
};
export const Frames: Story = {
  render: () => ({
    moduleMetadata: { imports: [SceneMatrix] },
    template: `<sb-scene-matrix kind="frames" />`,
  }),
};
