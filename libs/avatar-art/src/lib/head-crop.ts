// The `badge` crop: a square viewBox around the pet's head, used by pet badges
// on small surfaces (league rows, chips). Coordinates are in the pet's own
// 0 0 120 120 space, adjusted for the growth-stage scale that render-pet.ts
// applies around the feet.

import { MONSTRO_BODIES } from './monstro.js';
import { PET_STAGE_SCALE, type PetArt, type PetStage } from './pet-art.types.js';
import { SPECIES } from './species/index.js';

const SIDE = 84;
/** Room above the head line for hats, antennae and feathers. */
const HEADROOM = 16;
const FEET_Y = 112;

export function headCropViewBox(art: PetArt, stage: PetStage): string {
  const s = PET_STAGE_SCALE[stage].body;
  const top = art.kind === 'species' ? SPECIES[art.species].top : MONSTRO_BODIES[art.body].top;
  const headY = FEET_Y + (top - FEET_Y) * s;
  const y = Math.min(Math.max(headY - HEADROOM, 0), 120 - SIDE);
  const x = (120 - SIDE) / 2;
  const r = (n: number) => +n.toFixed(2);
  return `${r(x)} ${r(y)} ${SIDE} ${SIDE}`;
}
