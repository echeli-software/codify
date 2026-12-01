import type { SpeciesKey } from '../pet-art.types.js';
import { axolote } from './axolote.js';
import { capivara } from './capivara.js';
import { coruja } from './coruja.js';
import { dragao } from './dragao.js';
import { gato } from './gato.js';
import { morcego } from './morcego.js';
import { pato } from './pato.js';
import { polvo } from './polvo.js';
import { robo } from './robo.js';
import { sapo } from './sapo.js';
import type { SpeciesDef } from './species-kit.js';

export const SPECIES: Record<SpeciesKey, SpeciesDef> = {
  capivara,
  sapo,
  morcego,
  coruja,
  pato,
  robo,
  axolote,
  polvo,
  gato,
  dragao,
};
