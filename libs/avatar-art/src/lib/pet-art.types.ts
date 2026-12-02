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
  | 'oculos'
  | 'gravata'
  | 'antena'
  | 'pena'
  | 'chapeu'
  | 'medalha'
  | 'festa'
  | 'cogumelo'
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

/** Pets never get sad: `happy` (studied today) or `sleepy`. */
export type PetMood = 'happy' | 'sleepy';

export interface RenderPetOptions {
  /** Outline stroke width in viewBox units. Default 1.6. */
  outlineWidth?: number;
  /** Prefix for the SVG's internal ids. Default: a fresh incrementing id. */
  idPrefix?: string;
  /** Seed for the deterministic sparkles, spots and galaxy stars. Default 0. */
  seed?: number;
  /** `sleepy` renders closed eyes regardless of the art's eyes. */
  mood?: PetMood;
  /** Growth stage. `baby`/`teen` shrink the pet around its feet and enlarge the eyes. Default `adult` (unchanged output). */
  stage?: PetStage;
  /** Overrides the default viewBox (e.g. the badge head crop). */
  viewBox?: string;
}

export type PetStage = 'baby' | 'teen' | 'adult';

/** Body scale (around the feet) and eye-radius multiplier per growth stage. */
export const PET_STAGE_SCALE: Record<PetStage, { body: number; eyes: number }> = {
  baby: { body: 0.82, eyes: 1.25 },
  teen: { body: 0.91, eyes: 1.1 },
  adult: { body: 1, eyes: 1 },
};

/** Accessories sold in the pet shop (`petacc:<key>`). */
export const PET_SHOP_ACCESSORIES = [
  'laco',
  'flor',
  'estrela',
  'coroa',
  'oculos',
  'gravata',
  'antena',
  'pena',
  'chapeu',
  'medalha',
  'festa',
  'cogumelo',
] as const;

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

/** The accessories of the pet prototype (parity-checked); the shop-only ones are in PET_SHOP_ACCESSORIES. */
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
