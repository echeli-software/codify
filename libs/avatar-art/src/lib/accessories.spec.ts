import { ACCESSORIES } from './accessories.js';
import { MONSTRO_BODIES } from './monstro.js';
import { PET_SHOP_ACCESSORIES, SPECIES_KEYS, type PetAccessory, type PetStage } from './pet-art.types.js';
import { renderPetSvg } from './render-pet.js';

const NEW_KEYS: PetAccessory[] = ['oculos', 'gravata', 'antena', 'pena', 'chapeu', 'medalha', 'festa', 'cogumelo'];
const STAGES: PetStage[] = ['baby', 'teen', 'adult'];
const common = { c1: '#b5835a', c2: '#4ade80', material: 'none', rarePart: 'none' } as const;

describe('shop accessories', () => {
  it('every shop accessory has a draw function', () => {
    for (const k of PET_SHOP_ACCESSORIES) expect(ACCESSORIES[k]).toBeDefined();
    for (const k of NEW_KEYS) expect(PET_SHOP_ACCESSORIES).toContain(k);
  });

  it('each new accessory renders on every species and monster body at 3 stages without throwing', () => {
    for (const accessory of NEW_KEYS)
      for (const stage of STAGES) {
        for (const species of SPECIES_KEYS) {
          const svg = renderPetSvg({ kind: 'species', species, accessory, ...common }, { stage, idPrefix: 'a' });
          expect(svg.length).toBeGreaterThan(500);
        }
        for (const body of Object.keys(MONSTRO_BODIES) as (keyof typeof MONSTRO_BODIES)[])
          for (const eyes of ['two', 'one', 'three', 'sleepy'] as const)
            expect(() =>
              renderPetSvg(
                { kind: 'monstro', body, eyes, mouth: 'smile', top: 'none', pattern: 'none', accessory, ...common },
                { stage, idPrefix: 'a' },
              ),
            ).not.toThrow();
      }
  });
});
