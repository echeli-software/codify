import type { SpeciesKey } from './pet-art.types.js';

/**
 * How long each species' small cheer plays once (ms), 400 to 700. The motion
 * is `.cdf-pet--cheer-<species>` in pet-cheers.scss: the whole pet moves,
 * so what it wears moves with it, and only parts nothing sits on (eyes, wings,
 * tail, antenna) move on their own.
 */
export const CHEER_MS: Readonly<Record<SpeciesKey, number>> = {
  capivara: 700,
  sapo: 650,
  morcego: 650,
  coruja: 600,
  pato: 600,
  robo: 600,
  axolote: 700,
  polvo: 650,
  gato: 600,
  dragao: 650,
};
