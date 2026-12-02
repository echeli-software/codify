import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular';
import {
  PET_ACCESSORIES,
  PET_MATERIALS,
  PET_SHOP_ACCESSORIES,
  PET_RARE_PARTS,
  PetComponent,
  SPECIES_KEYS,
  type MonstroArt,
  type PetAccessory,
  type PetArt,
  type SpeciesKey,
} from '@codify/avatar-art';

/** Base colours of each species, as in the prototype's codex-200.html. */
const BASE: Record<SpeciesKey, [string, string]> = {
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

const species = (key: SpeciesKey, extra: Partial<PetArt> = {}): PetArt =>
  ({
    kind: 'species',
    species: key,
    c1: BASE[key][0],
    c2: BASE[key][1],
    material: 'none',
    rarePart: 'none',
    accessory: 'none',
    ...extra,
  }) as PetArt;

interface Cell {
  label: string;
  art: PetArt;
}

const ROWS: { title: string; cells: Cell[] }[] = SPECIES_KEYS.map((key) => ({
  title: key,
  cells: [
    { label: 'base', art: species(key) },
    { label: 'sleepy', art: species(key, { eyes: 'sleepy' }) },
    ...PET_MATERIALS.filter((m) => m !== 'none').map((material) => ({
      label: material,
      art: species(key, { material, aura: material === 'galaxy' }),
    })),
    ...PET_RARE_PARTS.filter((p) => p !== 'none').map((rarePart) => ({
      label: rarePart,
      art: species(key, { rarePart }),
    })),
  ],
}));

const ACCESSORY_ROW: Cell[] = [
  ...new Set<PetAccessory>([...PET_ACCESSORIES, ...PET_SHOP_ACCESSORIES]),
]
  .filter((a) => a !== 'none')
  .map((accessory) => ({
    label: accessory,
    art: species(accessory.startsWith('c_') ? 'capivara' : 'gato', { accessory }),
  }));

const monstro = (extra: Partial<MonstroArt>): MonstroArt => ({
  kind: 'monstro',
  body: 'round',
  eyes: 'two',
  mouth: 'smile',
  top: 'none',
  pattern: 'none',
  c1: '#8bd448',
  c2: '#3ddbb0',
  material: 'none',
  rarePart: 'none',
  accessory: 'none',
  ...extra,
});

const MONSTRO_ROW: Cell[] = [
  { label: 'round/cat/belly', art: monstro({ top: 'cat', pattern: 'belly' }) },
  { label: 'egg/one/spots', art: monstro({ body: 'egg', eyes: 'one', pattern: 'spots', c1: '#4fb3ff', c2: '#5b7cff' }) },
  { label: 'blob/three/stripes', art: monstro({ body: 'blob', eyes: 'three', mouth: 'fang', top: 'horns', pattern: 'stripes', c1: '#ff6f6f', c2: '#ff9a3d' }) },
  { label: 'pear/sleepy/patch', art: monstro({ body: 'pear', eyes: 'sleepy', mouth: 'tongue', top: 'round', pattern: 'patch', c1: '#9b6bff', c2: '#ff8fcf' }) },
  { label: 'antenna/gold/halo', art: monstro({ mouth: 'open', top: 'antenna', material: 'gold', rarePart: 'halo', aura: true }) },
  { label: 'galaxy/wings', art: monstro({ body: 'egg', material: 'galaxy', rarePart: 'wings' }) },
  { label: 'holo/crystal', art: monstro({ body: 'blob', material: 'holo', rarePart: 'crystal', accessory: 'coroa' }) },
];

@Component({
  selector: 'sb-pets-gallery',
  imports: [PetComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (row of rows; track row.title) {
      <h3 style="margin:16px 0 4px; text-transform:capitalize">{{ row.title }}</h3>
      <div style="display:flex; flex-wrap:wrap; gap:8px">
        @for (cell of row.cells; track cell.label) {
          <figure style="margin:0; text-align:center; font-size:12px">
            <cdf-pet [art]="cell.art" [size]="size()" [animate]="animate()" />
            <figcaption>{{ cell.label }}</figcaption>
          </figure>
        }
      </div>
    }
  `,
})
class PetsGallery {
  readonly size = input(112);
  readonly animate = input(true);
  protected readonly rows = [
    ...ROWS,
    { title: 'accessories', cells: ACCESSORY_ROW },
    { title: 'monstrinhos', cells: MONSTRO_ROW },
  ];
}

const meta: Meta<PetsGallery> = {
  title: 'Pets/Gallery',
  component: PetsGallery,
  argTypes: {
    size: { control: 'number' },
    animate: { control: 'boolean' },
  },
  render: (args) => ({
    props: args,
    template: `<sb-pets-gallery [size]="size" [animate]="animate" />`,
  }),
};
export default meta;
type Story = StoryObj<PetsGallery>;

export const Gallery: Story = { args: { size: 112, animate: true } };
export const Still: Story = { args: { size: 112, animate: false } };
