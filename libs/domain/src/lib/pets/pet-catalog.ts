// Pets 2.0 catalog: a fixed, shared list of 200 pets (spec §7.2). Entries are
// generated deterministically by `catalog-build.ts` (a port of the approved
// prototype) and their keys never change once shipped.

import { buildPetCatalog } from './catalog-build.js';

export type PetLocale = 'en-US' | 'pt-BR';
export type PetRarity = 'COMMON' | 'UNCOMMON' | 'RARE' | 'LEGENDARY';
export type PetAvailability = 'NEST' | 'TREAT_ONLY' | 'EVENT' | 'RETIRED';
export type PetFamily =
  | 'world'
  | 'jungle'
  | 'night'
  | 'dev'
  | 'water'
  | 'home'
  | 'fantasy'
  | 'fire'
  | 'aqua'
  | 'forest'
  | 'sweets'
  | 'shadow'
  | 'cosmic'
  | 'events';
export type PetEventKey =
  | 'bruxa'
  | 'gorro'
  | 'cartola'
  | 'carnaval'
  | 'fone'
  | 'folhas';
export type PetSpeciesKey =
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

// Art definition. Structurally identical to `PetArt` in @codify/avatar-art
// (which depends on this lib, so it cannot be imported here); an avatar-art
// spec asserts the two stay assignable both ways.
export type PetArtMaterial = 'none' | 'gold' | 'galaxy' | 'holo';
export type PetArtRarePart = 'none' | 'crystal' | 'wings' | 'halo';
export type PetArtAccessory =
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

interface PetArtDefCommon {
  c1: string;
  c2: string;
  material: PetArtMaterial;
  rarePart: PetArtRarePart;
  accessory: PetArtAccessory;
  aura?: boolean;
}
export interface SpeciesArtDef extends PetArtDefCommon {
  kind: 'species';
  species: PetSpeciesKey;
  eyes?: 'open' | 'sleepy';
}
export interface MonstroArtDef extends PetArtDefCommon {
  kind: 'monstro';
  body: 'round' | 'egg' | 'blob' | 'pear';
  eyes: 'two' | 'one' | 'three' | 'sleepy';
  mouth: 'smile' | 'open' | 'fang' | 'tongue';
  top: 'none' | 'cat' | 'round' | 'antenna' | 'horns';
  pattern: 'none' | 'belly' | 'spots' | 'stripes' | 'patch';
}
export type PetArtDef = SpeciesArtDef | MonstroArtDef;

export interface PetCatalogEntryDef {
  /** Stable id: `<species>.<kind>[.<key>]` or `monstro.<name lowercase>`. */
  key: string;
  /** Codex number, 1-based, in codex order. */
  no: number;
  art: PetArtDef;
  rarity: PetRarity;
  availability: PetAvailability;
  family: PetFamily;
  event?: PetEventKey;
  names: Record<PetLocale, string>;
  /** Render seed for the deterministic sparkles, spots and galaxy stars. */
  seed: number;
}

/** Bump when entries are added (keys of existing entries never change). */
export const PET_CATALOG_VERSION = 1;

export const PET_FAMILY_ORDER: readonly PetFamily[] = [
  'world',
  'jungle',
  'night',
  'dev',
  'water',
  'home',
  'fantasy',
  'fire',
  'aqua',
  'forest',
  'sweets',
  'shadow',
  'cosmic',
  'events',
];

/** All 200 entries, in codex order. */
export const PET_CATALOG: readonly PetCatalogEntryDef[] = Object.freeze(
  buildPetCatalog(PET_FAMILY_ORDER),
);

const BY_KEY = new Map(PET_CATALOG.map((e) => [e.key, e]));

export function petEntry(key: string): PetCatalogEntryDef | undefined {
  return BY_KEY.get(key);
}
