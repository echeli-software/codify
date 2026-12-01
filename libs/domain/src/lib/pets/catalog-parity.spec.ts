// Fidelity guard: the ported catalog must match the approved prototype
// (docs/superpowers/specs/assets/pet-prototype) entry by entry — order, art,
// rarity, family and names. Runs the prototype's own JS in a VM sandbox.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import {
  PET_CATALOG,
  type PetArtDef,
  type PetCatalogEntryDef,
} from './pet-catalog.js';

const PROTO_DIR = resolve(
  __dirname,
  '../../../../../docs/superpowers/specs/assets/pet-prototype',
);

type ProtoEntry = Record<string, unknown> & {
  species: string;
  rarity: string;
  family: string;
  no: number;
  seed: number;
};
interface Proto {
  all: ProtoEntry[];
  entryName: (e: ProtoEntry, loc: 'en' | 'pt-BR') => string;
}

function loadPrototype(): Proto {
  const core = readFileSync(resolve(PROTO_DIR, 'core.js'), 'utf8');
  const catalog = readFileSync(resolve(PROTO_DIR, 'catalog.js'), 'utf8');
  const sandbox: { out?: Proto } = {};
  runInNewContext(
    `${core}\n${catalog}\nout = { all: buildCatalog().all, entryName };`,
    sandbox,
  );
  if (!sandbox.out) throw new Error('prototype did not load');
  return sandbox.out;
}

const RARITY: Record<string, string> = {
  comum: 'COMMON',
  incomum: 'UNCOMMON',
  raro: 'RARE',
  lendario: 'LEGENDARY',
  evento: 'RARE',
};

function protoArt(e: ProtoEntry): PetArtDef {
  const common = {
    c1: e['c1'],
    c2: e['c2'],
    material: e['material'],
    rarePart: e['rare'],
    accessory: e['acc'],
    aura: e['aura'],
  };
  return (
    e.species === 'monstro'
      ? {
          kind: 'monstro',
          body: e['body'],
          eyes: e['eyes'],
          mouth: e['mouth'],
          top: e['ears'],
          pattern: e['pattern'],
          ...common,
        }
      : {
          kind: 'species',
          species: e.species,
          ...(e['eyes'] === 'sleepy' ? { eyes: 'sleepy' } : {}),
          ...common,
        }
  ) as PetArtDef;
}

const sortKeys = (o: object) => JSON.stringify(o, Object.keys(o).sort());

describe('pet catalog prototype parity', () => {
  const proto = loadPrototype();

  it('names match the prototype entryName for both locales (parity)', () => {
    expect(PET_CATALOG).toHaveLength(proto.all.length);
    proto.all.forEach((p, i) => {
      const e: PetCatalogEntryDef = PET_CATALOG[i];
      expect(e.names['en-US']).toBe(proto.entryName(p, 'en'));
      expect(e.names['pt-BR']).toBe(proto.entryName(p, 'pt-BR'));
    });
  });

  it('order, art, rarity, family, no and seed match the prototype entry by entry', () => {
    proto.all.forEach((p, i) => {
      const e = PET_CATALOG[i];
      expect({
        no: e.no,
        seed: e.seed,
        family: e.family,
        rarity: e.rarity,
      }).toEqual({
        no: p.no,
        seed: p.seed,
        family: p.family,
        rarity: RARITY[p.rarity],
      });
      expect(sortKeys(e.art)).toBe(sortKeys(protoArt(p)));
      expect(e.availability).toBe(
        p.rarity === 'evento'
          ? 'EVENT'
          : p.rarity === 'lendario'
            ? 'TREAT_ONLY'
            : 'NEST',
      );
      expect(e.event).toBe(p['event']);
      if (p.species === 'monstro')
        expect(e.key).toBe(`monstro.${String(p['mname']).toLowerCase()}`);
      else {
        const nm = p['nm'] as { kind: string; key?: string };
        expect(e.key).toBe(
          [
            p.species,
            nm.kind,
            nm.key?.normalize('NFD').replace(/[\u0300-\u036f]/g, ''),
          ]
            .filter(Boolean)
            .join('.'),
        );
      }
    });
  });
});
