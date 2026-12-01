// @codify/domain cannot import PetArt (avatar-art depends on domain), so it
// declares a structurally identical PetArtDef. Keep the two in lockstep.

import {
  PET_CATALOG,
  PET_SHOP_ACCESSORY_KEYS,
  type PetArtDef,
} from '@codify/domain';
import { PET_SHOP_ACCESSORIES, type PetArt } from './pet-art.types.js';

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const assertTrue = <T extends true>(v: T) => v;

describe('PetArtDef (domain) ↔ PetArt (avatar-art)', () => {
  it('are mutually assignable', () => {
    expect(assertTrue<Equal<PetArtDef, PetArt>>(true)).toBe(true);
    const arts: PetArt[] = PET_CATALOG.map((e) => e.art);
    expect(arts).toHaveLength(200);
  });
});

describe('PET_SHOP_ACCESSORY_KEYS (domain) ↔ PET_SHOP_ACCESSORIES', () => {
  it('list the same shop accessories', () => {
    expect([...PET_SHOP_ACCESSORY_KEYS]).toEqual([...PET_SHOP_ACCESSORIES]);
  });
});
