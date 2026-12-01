// Deterministic generator for the pet catalog. A faithful port of
// docs/superpowers/specs/assets/pet-prototype/catalog.js (from `NAMED` on):
// same rng, same draw order, same sort. `catalog-parity.spec.ts` keeps them
// in lockstep — do not change draw order, tables or the sort.

import type {
  MonstroArtDef,
  PetArtAccessory,
  PetArtMaterial,
  PetArtRarePart,
  PetArtDef,
  PetCatalogEntryDef,
  PetEventKey,
  PetFamily,
  PetRarity,
  PetSpeciesKey,
} from './pet-catalog.js';
import {
  PET_NAMED_COLORS,
  speciesVariantName,
  type PetColorName,
  type PetCountryKey,
  type PetNameAcc,
  type PetNameAdj,
  type PetNamePart,
} from './pet-names.js';
import { mulberry32, pick, type Rng } from './rng.js';

type ProtoRarity = 'comum' | 'incomum' | 'raro' | 'lendario' | 'evento';

/** The prototype's gene object (only the fields the catalog uses). */
interface Gene {
  species: PetSpeciesKey | 'monstro';
  body: MonstroArtDef['body'];
  eyes: MonstroArtDef['eyes'];
  mouth: MonstroArtDef['mouth'];
  ears: MonstroArtDef['top'];
  pattern: MonstroArtDef['pattern'];
  rare: PetArtRarePart;
  material: PetArtMaterial;
  aura: boolean;
  acc: PetArtAccessory;
  c1: string;
  c2: string;
  rarity: ProtoRarity;
  family: PetFamily;
  event?: PetEventKey;
  nm?: PetNamePart;
  mname?: string;
}

/** Default colours per species (prototype `SP[species].c1/c2`). */
const SPECIES_COLORS: Record<PetSpeciesKey, [string, string]> = {
  capivara: ['#b5835a', '#7a5233'],
  morcego: ['#6b5aa6', '#ffb347'],
  gato: ['#ffb347', '#e07b1a'],
  axolote: ['#ff9ecf', '#ff4f9a'],
  pato: ['#ffd23f', '#ff8a1f'],
  robo: ['#9aa8bd', '#4ade80'],
  coruja: ['#a47551', '#ffb347'],
  polvo: ['#b388ff', '#7c4dff'],
  dragao: ['#4cc38a', '#ffd23f'],
  sapo: ['#6cc644', '#ff8a3d'],
};

/** Monster palette (prototype core.js `COLORS`). */
// prettier-ignore
const COLORS = ['#8bd448', '#4fb3ff', '#ff6f6f', '#9b6bff', '#ffc83d', '#3ddbb0', '#ff8fcf', '#ff9a3d', '#7c8aa5', '#5b7cff'];
const BODY_KEYS: readonly MonstroArtDef['body'][] = [
  'round',
  'egg',
  'blob',
  'pear',
];

const SPECIES_FAMILY: Record<PetSpeciesKey, PetFamily> = {
  capivara: 'jungle',
  sapo: 'jungle',
  morcego: 'night',
  coruja: 'night',
  pato: 'dev',
  robo: 'dev',
  axolote: 'water',
  polvo: 'water',
  gato: 'home',
  dragao: 'fantasy',
};

interface SpeciesPlan {
  a: PetColorName;
  b: PetColorName;
  accA: PetNameAcc & PetArtAccessory;
  accB?: PetNameAcc & PetArtAccessory;
  world?: PetCountryKey;
  mat: PetNameAdj & PetArtMaterial;
  rare: PetNameAdj & PetArtRarePart;
  ev?: PetEventKey;
  leg?: { material: PetArtMaterial; rare: PetArtRarePart };
}

// Insertion order matters (it is the prototype's iteration order).
// prettier-ignore
const SPECIES_PLAN: [PetSpeciesKey, SpeciesPlan][] = [
  ['capivara', { a: 'Neve', b: 'Caramelo', accA: 'laranja', world: 'c_br', mat: 'gold', rare: 'halo', ev: 'folhas' }],
  ['sapo', { a: 'Céu', b: 'Sol', accA: 'flor', world: 'c_cr', mat: 'holo', rare: 'halo', ev: 'carnaval' }],
  ['morcego', { a: 'Noite', b: 'Rosa', accA: 'laco', accB: 'estrela', mat: 'galaxy', rare: 'crystal', ev: 'bruxa' }],
  ['coruja', { a: 'Neve', b: 'Ardósia', accA: 'flor', world: 'c_gr', mat: 'gold', rare: 'crystal', leg: { material: 'galaxy', rare: 'halo' } }],
  ['pato', { a: 'Rosa', b: 'Menta', accA: 'estrela', accB: 'laco', mat: 'gold', rare: 'wings', ev: 'fone' }],
  ['robo', { a: 'Sol', b: 'Ardósia', accA: 'estrela', accB: 'coroa', mat: 'gold', rare: 'halo', leg: { material: 'holo', rare: 'crystal' } }],
  ['axolote', { a: 'Uva', b: 'Sol', accA: 'laco', world: 'c_mx', mat: 'holo', rare: 'wings', leg: { material: 'gold', rare: 'halo' } }],
  ['polvo', { a: 'Coral', b: 'Menta', accA: 'flor', accB: 'estrela', mat: 'galaxy', rare: 'crystal', ev: 'cartola' }],
  ['gato', { a: 'Noite', b: 'Neve', accA: 'laco', world: 'c_jp', mat: 'holo', rare: 'wings', ev: 'gorro' }],
  ['dragao', { a: 'Coral', b: 'Uva', accA: 'estrela', world: 'c_cn', mat: 'galaxy', rare: 'halo', leg: { material: 'gold', rare: 'crystal' } }],
];

const BASE = {
  body: 'round',
  eyes: 'two',
  mouth: 'smile',
  ears: 'none',
  pattern: 'none',
  rare: 'none',
  material: 'none',
  aura: false,
  acc: 'none',
} as const;

function speciesEntries(): Gene[] {
  const out: Gene[] = [];
  for (const [sp, p] of SPECIES_PLAN) {
    const [c1, c2] = SPECIES_COLORS[sp];
    const family = SPECIES_FAMILY[sp];
    const e = (nm: PetNamePart, rarity: ProtoRarity, x: Partial<Gene>) =>
      out.push({ ...BASE, species: sp, c1, c2, nm, rarity, family, ...x });
    e({ kind: 'base' }, 'comum', {});
    e({ kind: 'color', key: p.a }, 'comum', { c1: PET_NAMED_COLORS[p.a] });
    e({ kind: 'color', key: p.b }, 'incomum', { c1: PET_NAMED_COLORS[p.b] });
    e({ kind: 'acc', key: p.accA }, 'incomum', { acc: p.accA });
    if (p.world)
      e({ kind: 'country', key: p.world }, 'incomum', {
        acc: p.world,
        family: 'world',
      });
    else if (p.accB)
      e({ kind: 'acc', key: p.accB }, 'incomum', {
        acc: p.accB,
        c1: PET_NAMED_COLORS[p.a],
        eyes: 'sleepy',
      });
    e({ kind: 'adj', key: p.mat }, 'raro', { material: p.mat });
    e({ kind: 'adj', key: p.rare }, 'raro', {
      rare: p.rare,
      c1: PET_NAMED_COLORS[p.b],
    });
    if (p.ev)
      e({ kind: 'event', key: p.ev }, 'evento', { acc: p.ev, event: p.ev });
    else if (p.leg)
      e({ kind: 'legend' }, 'lendario', {
        material: p.leg.material,
        rare: p.leg.rare,
        aura: true,
      });
  }
  return out;
}

const MONSTER_FAMILY: Record<string, PetFamily> = {
  '#ff6f6f': 'fire',
  '#ff9a3d': 'fire',
  '#ffc83d': 'fire',
  '#4fb3ff': 'aqua',
  '#5b7cff': 'aqua',
  '#3ddbb0': 'aqua',
  '#8bd448': 'forest',
  '#9b6bff': 'sweets',
  '#ff8fcf': 'sweets',
  '#7c8aa5': 'shadow',
};
// prettier-ignore
const BANNED = new Set(['pato', 'gato', 'bobo', 'pipi', 'popo', 'cuca', 'bunda', 'bicha', 'mimi', 'pica', 'piru', 'toba', 'xixi', 'memi', 'kaka', 'kaki', 'dado', 'tatu', 'bebe', 'bibi', 'moto', 'bolo', 'lulu', 'nunu', 'meme', 'papa', 'mama', 'titi', 'nene', 'poop', 'pipo', 'kiki', 'fufu', 'dumb']);
// prettier-ignore
const SYL = ['bo', 'lu', 'zi', 'pi', 'ka', 'mo', 'nu', 'fi', 'gu', 'te', 'ri', 'xu', 'po', 'bi', 'da', 'me', 'to', 'vi', 'ju', 'ne', 'ba', 'lo', 'zu', 'pa', 'fu', 'ki', 'mi', 'no', 'ta'];
const EVENT_KEYS: readonly PetEventKey[] = [
  'bruxa',
  'gorro',
  'cartola',
  'carnaval',
  'fone',
  'folhas',
];

/** Prototype core.js `mix`: blends hex colour `h` towards `to` by `p`. */
function mix(h: string, to: string, p: number): string {
  const hex2 = (x: string) =>
    [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
  const a = hex2(h),
    b = hex2(to);
  return (
    '#' +
    a
      .map((v, i) =>
        Math.round(v + (b[i] - v) * p)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

const sigOf = (g: Gene) =>
  JSON.stringify([
    g.species,
    g.body,
    g.eyes,
    g.mouth,
    g.ears,
    g.pattern,
    g.rare,
    g.material,
    g.aura,
    g.acc,
    g.c1,
    g.pattern === 'none' ? '' : g.c2,
  ]);

function monsterEntries(seen: Set<string>): Gene[] {
  const r: Rng = mulberry32(424242);
  const out: Gene[] = [];
  const names = new Set<string>();
  const name = (): string => {
    for (;;) {
      const n =
        pick(r, SYL) +
        pick(r, SYL) +
        (r() < 0.3 ? pick(r, ['x', 'ck', 'm', 'li', 'po']) : '');
      const N = n[0].toUpperCase() + n.slice(1);
      if (!names.has(N) && !BANNED.has(n)) {
        names.add(N);
        return N;
      }
    }
  };
  const want: [ProtoRarity, number][] = [
    ['comum', 60],
    ['incomum', 30],
    ['raro', 16],
    ['lendario', 8],
    ['evento', 6],
  ];
  for (const [rar, n] of want) {
    let made = 0,
      guard = 0;
    while (made < n && guard++ < 5000) {
      const c1 = pick(r, COLORS);
      let c2 = pick(r, COLORS);
      if (c2 === c1) c2 = mix(c1, '#1b1030', 0.35);
      const g: Gene = {
        ...BASE,
        species: 'monstro',
        body: pick(r, BODY_KEYS),
        eyes: pick(r, ['two', 'two', 'one', 'three', 'sleepy'] as const),
        mouth: pick(r, ['smile', 'open', 'fang', 'tongue'] as const),
        ears: pick(r, ['none', 'cat', 'round', 'antenna', 'horns'] as const),
        c1,
        c2,
        rarity: rar,
        family: 'shadow', // assigned below, after the sig check (as in the prototype)
      };
      if (rar === 'incomum') {
        if (r() < 0.65)
          g.pattern = pick(r, ['belly', 'spots', 'stripes', 'patch'] as const);
        else g.acc = pick(r, ['laco', 'flor', 'estrela'] as const);
      }
      if (rar === 'raro') {
        if (r() < 0.5) g.rare = pick(r, ['crystal', 'wings', 'halo'] as const);
        else g.material = pick(r, ['gold', 'galaxy', 'holo'] as const);
        if (r() < 0.4)
          g.pattern = pick(r, ['belly', 'spots', 'patch'] as const);
      }
      if (rar === 'lendario') {
        g.material = pick(r, ['gold', 'galaxy', 'holo'] as const);
        g.rare = pick(r, ['crystal', 'wings', 'halo'] as const);
        g.aura = true;
        if (g.rare === 'crystal' && g.ears === 'horns') g.ears = 'none';
      }
      if (rar === 'evento') {
        g.acc = EVENT_KEYS[made];
        g.event = EVENT_KEYS[made];
        if (g.ears !== 'none') g.ears = 'round';
      }
      const sig = sigOf(g);
      if (seen.has(sig)) continue;
      seen.add(sig);
      g.mname = name();
      g.family =
        rar === 'lendario'
          ? 'cosmic'
          : rar === 'evento'
            ? 'events'
            : (MONSTER_FAMILY[c1] ?? 'shadow');
      out.push(g);
      made++;
    }
  }
  return out;
}

const englishName = (g: Gene): string =>
  g.species === 'monstro'
    ? (g.mname as string)
    : speciesVariantName(g.species, g.nm as PetNamePart, 'en-US');

const RARITY: Record<ProtoRarity, PetRarity> = {
  comum: 'COMMON',
  incomum: 'UNCOMMON',
  raro: 'RARE',
  lendario: 'LEGENDARY',
  evento: 'RARE',
};
const RARITY_ORDER: Record<ProtoRarity, number> = {
  comum: 0,
  incomum: 1,
  raro: 2,
  lendario: 3,
  evento: 4,
};

function toArt(g: Gene): PetArtDef {
  const common = {
    c1: g.c1,
    c2: g.c2,
    material: g.material,
    rarePart: g.rare,
    accessory: g.acc,
    aura: g.aura,
  };
  if (g.species === 'monstro')
    return {
      kind: 'monstro',
      body: g.body,
      eyes: g.eyes,
      mouth: g.mouth,
      top: g.ears,
      pattern: g.pattern,
      ...common,
    };
  return {
    kind: 'species',
    species: g.species,
    ...(g.eyes === 'sleepy' ? { eyes: 'sleepy' as const } : {}),
    ...common,
  };
}

/** Folds diacritics so keys stay ASCII (`Céu` → `Ceu`). */
const ascii = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function keyOf(g: Gene): string {
  if (g.species === 'monstro')
    return `monstro.${(g.mname as string).toLowerCase()}`;
  const nm = g.nm as PetNamePart;
  return 'key' in nm
    ? `${g.species}.${nm.kind}.${ascii(nm.key)}`
    : `${g.species}.${nm.kind}`;
}

function toEntry(g: Gene, i: number): PetCatalogEntryDef {
  const names =
    g.species === 'monstro'
      ? { 'en-US': g.mname as string, 'pt-BR': g.mname as string }
      : {
          'en-US': speciesVariantName(g.species, g.nm as PetNamePart, 'en-US'),
          'pt-BR': speciesVariantName(g.species, g.nm as PetNamePart, 'pt-BR'),
        };
  return {
    key: keyOf(g),
    no: i + 1,
    art: toArt(g),
    rarity: RARITY[g.rarity],
    availability:
      g.rarity === 'evento'
        ? 'EVENT'
        : g.rarity === 'lendario'
          ? 'TREAT_ONLY'
          : 'NEST',
    family: g.family,
    ...(g.event ? { event: g.event } : {}),
    names,
    seed: 9000 + i,
  };
}

function deepFreeze(e: PetCatalogEntryDef): PetCatalogEntryDef {
  Object.freeze(e.art);
  Object.freeze(e.names);
  return Object.freeze(e);
}

/** Builds the 200 entries in codex order (family, species-before-monster, rarity, English name). */
export function buildPetCatalog(
  familyOrder: readonly PetFamily[],
): PetCatalogEntryDef[] {
  const seen = new Set<string>();
  const sp = speciesEntries();
  sp.forEach((e) => seen.add(sigOf(e)));
  const all = sp.concat(monsterEntries(seen));
  const isMonster = (g: Gene) => (g.species === 'monstro' ? 1 : 0);
  all.sort(
    (a, b) =>
      familyOrder.indexOf(a.family) - familyOrder.indexOf(b.family) ||
      isMonster(a) - isMonster(b) ||
      RARITY_ORDER[a.rarity] - RARITY_ORDER[b.rarity] ||
      englishName(a).localeCompare(englishName(b), 'en'),
  );
  return all.map((g, i) => deepFreeze(toEntry(g, i)));
}
