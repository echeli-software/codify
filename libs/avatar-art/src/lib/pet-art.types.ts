// Pet art definitions — the JSON shape a catalog entry stores (spec §7.2).

export type PetMaterial = 'none' | 'gold' | 'galaxy' | 'holo';
export type PetRarePart = 'none' | 'crystal' | 'wings' | 'halo';
export type PetAccessory =
  | 'none'
  | 'laco'
  | 'flor'
  | 'estrela'
  | 'coroa'
  | 'laranja'
  | 'bandana'
  | 'bruxa'
  | 'gorro'
  | 'fone'
  | 'cartola'
  | 'carnaval'
  | 'folhas'
  | 'c_br'
  | 'c_mx'
  | 'c_jp'
  | 'c_gr'
  | 'c_cn'
  | 'c_cr';
export type SpeciesKey =
  | 'capivara'
  | 'sapo'
  | 'morcego'
  | 'coruja'
  | 'pato'
  | 'robo'
  | 'axolote'
  | 'polvo'
  | 'gato'
  | 'dragao';

interface PetArtCommon {
  c1: string;
  c2: string;
  material: PetMaterial;
  rarePart: PetRarePart;
  accessory: PetAccessory;
  aura?: boolean;
}

export interface SpeciesArt extends PetArtCommon {
  kind: 'species';
  species: SpeciesKey;
  eyes?: 'open' | 'sleepy';
}

export interface MonstroArt extends PetArtCommon {
  kind: 'monstro';
  body: 'round' | 'egg' | 'blob' | 'pear';
  eyes: 'two' | 'one' | 'three' | 'sleepy';
  mouth: 'smile' | 'open' | 'fang' | 'tongue';
  top: 'none' | 'cat' | 'round' | 'antenna' | 'horns';
  pattern: 'none' | 'belly' | 'spots' | 'stripes' | 'patch';
}

export type PetArt = SpeciesArt | MonstroArt;

export interface RenderPetOptions {
  /** Outline stroke width in viewBox units. Default 1.6. */
  outlineWidth?: number;
  /** Prefix for the SVG's internal ids. Default: a fresh incrementing id. */
  idPrefix?: string;
  /** Seed for the deterministic sparkles, spots and galaxy stars. Default 0. */
  seed?: number;
  /** `sleepy` renders closed eyes regardless of the art's eyes. */
  mood?: 'happy' | 'sleepy';
}

export const SPECIES_KEYS: readonly SpeciesKey[] = [
  'capivara',
  'sapo',
  'morcego',
  'coruja',
  'pato',
  'robo',
  'axolote',
  'polvo',
  'gato',
  'dragao',
];

export const PET_ACCESSORIES: readonly PetAccessory[] = [
  'none',
  'laco',
  'flor',
  'estrela',
  'coroa',
  'laranja',
  'bandana',
  'bruxa',
  'gorro',
  'fone',
  'cartola',
  'carnaval',
  'folhas',
  'c_br',
  'c_mx',
  'c_jp',
  'c_gr',
  'c_cn',
  'c_cr',
];

export const PET_MATERIALS: readonly PetMaterial[] = ['none', 'gold', 'galaxy', 'holo'];
export const PET_RARE_PARTS: readonly PetRarePart[] = ['none', 'crystal', 'wings', 'halo'];
