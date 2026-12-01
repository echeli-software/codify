// Fidelity guard: the port must produce the same SVG markup as the approved
// prototype (docs/superpowers/specs/assets/pet-prototype), apart from the
// root <svg> attributes. Runs the prototype's own JS in a VM sandbox.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { rng } from './color.js';
import {
  PET_ACCESSORIES,
  PET_MATERIALS,
  PET_RARE_PARTS,
  SPECIES_KEYS,
  type MonstroArt,
  type PetArt,
} from './pet-art.types.js';
import { renderPetSvg } from './render-pet.js';

const PROTO_DIR = resolve(__dirname, '../../../../docs/superpowers/specs/assets/pet-prototype');

interface Proto {
  petSVG: (g: Record<string, unknown>, style: string) => string;
  reset: (olw: number) => void;
}

function loadPrototype(): Proto {
  const core = readFileSync(resolve(PROTO_DIR, 'core.js'), 'utf8');
  // Only the species/accessory part of catalog.js (stop before the i18n table).
  const catalog = readFileSync(resolve(PROTO_DIR, 'catalog.js'), 'utf8').split('\nconst T = {')[0];
  const sandbox: { out?: Proto } = {};
  runInNewContext(
    `${core}\n${catalog}\nout = { petSVG, reset: (w) => { olw = w; uid = 0; } };`,
    sandbox,
  );
  if (!sandbox.out) throw new Error('prototype did not load');
  return sandbox.out;
}

const proto = loadPrototype();
const stripRoot = (svg: string) => svg.replace(/^<svg[^>]*>/, '<svg>');

function toPrototypeGenes(art: PetArt, seed: number): Record<string, unknown> {
  const common = {
    c1: art.c1,
    c2: art.c2,
    material: art.material,
    rare: art.rarePart,
    acc: art.accessory,
    aura: !!art.aura,
    seed,
  };
  return art.kind === 'species'
    ? { ...common, species: art.species, eyes: art.eyes === 'sleepy' ? 'sleepy' : undefined }
    : {
        ...common,
        species: 'monstro',
        body: art.body,
        eyes: art.eyes,
        mouth: art.mouth,
        ears: art.top,
        pattern: art.pattern,
      };
}

function expectParity(art: PetArt, seed: number, olw = 1.6) {
  proto.reset(olw);
  const expected = proto.petSVG(toPrototypeGenes(art, seed), 'outline');
  const actual = renderPetSvg(art, {
    idPrefix: art.kind === 'species' ? 's1' : 'p1',
    seed,
    outlineWidth: olw,
  });
  expect(stripRoot(actual)).toBe(stripRoot(expected));
}

describe('prototype parity', () => {
  it('every species × accessory × material × rare part matches the prototype', () => {
    let seed = 9000;
    for (const species of SPECIES_KEYS) {
      for (const accessory of PET_ACCESSORIES)
        expectParity(
          { kind: 'species', species, c1: '#b5835a', c2: '#4ade80', material: 'none', rarePart: 'none', accessory },
          seed++,
        );
      for (const material of PET_MATERIALS)
        for (const rarePart of PET_RARE_PARTS)
          for (const aura of [false, true])
            expectParity(
              { kind: 'species', species, c1: '#ff9ecf', c2: '#7c4dff', material, rarePart, accessory: 'coroa', aura },
              seed++,
            );
      expectParity(
        { kind: 'species', species, c1: '#f3e6d6', c2: '#cbb79e', material: 'none', rarePart: 'none', accessory: 'none', eyes: 'sleepy' },
        seed++,
        2.4,
      );
    }
  });

  it('600 random monstrinhos match the prototype', () => {
    const r = rng(123);
    const pickOf = <T>(a: readonly T[]) => a[Math.floor(r() * a.length)];
    const colors = ['#8bd448', '#4fb3ff', '#ff6f6f', '#9b6bff', '#ffc83d', '#3ddbb0'];
    for (let i = 0; i < 600; i++) {
      const art: MonstroArt = {
        kind: 'monstro',
        body: pickOf(['round', 'egg', 'blob', 'pear'] as const),
        eyes: pickOf(['two', 'one', 'three', 'sleepy'] as const),
        mouth: pickOf(['smile', 'open', 'fang', 'tongue'] as const),
        top: pickOf(['none', 'cat', 'round', 'antenna', 'horns'] as const),
        pattern: pickOf(['none', 'belly', 'spots', 'stripes', 'patch'] as const),
        c1: pickOf(colors),
        c2: pickOf(colors),
        material: pickOf(PET_MATERIALS),
        rarePart: pickOf(PET_RARE_PARTS),
        accessory: pickOf(PET_ACCESSORIES),
        aura: r() < 0.3,
      };
      expectParity(art, 9000 + i, i % 2 ? 1.6 : 2.4);
    }
  });
});
