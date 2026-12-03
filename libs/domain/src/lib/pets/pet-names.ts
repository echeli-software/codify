// Pet display names (en-US source, pt-BR translation). Port of the `T` table
// and `entryName` from docs/superpowers/specs/assets/pet-prototype/catalog.js.
// Monster names are invented words and are not translated.

import type {
  PetCatalogEntryDef,
  PetEventKey,
  PetFamily,
  PetLocale,
  PetSpeciesKey,
} from './pet-catalog.js';

/** Named colour variants (the prototype's `NAMED` table, keyed by pt-BR word). */
export const PET_NAMED_COLORS = {
  Neve: '#f3e6d6',
  Caramelo: '#c98a4b',
  Noite: '#3a3550',
  Menta: '#3ddbb0',
  Céu: '#4fb3ff',
  Coral: '#ff6f6f',
  Uva: '#9b6bff',
  Sol: '#ffc83d',
  Rosa: '#ff8fcf',
  Lima: '#8bd448',
  Ardósia: '#7c8aa5',
  Laranja: '#ff9a3d',
  Azul: '#5b7cff',
} as const;
export type PetColorName = keyof typeof PET_NAMED_COLORS;

export type PetNameAcc = 'laco' | 'flor' | 'estrela' | 'coroa' | 'laranja';
export type PetNameAdj =
  | 'gold'
  | 'galaxy'
  | 'holo'
  | 'wings'
  | 'halo'
  | 'crystal';
export type PetCountryKey = 'c_br' | 'c_mx' | 'c_jp' | 'c_gr' | 'c_cn' | 'c_cr';

/** How a species variant is named: the prototype's `nm`. */
export type PetNamePart =
  | { kind: 'base' }
  | { kind: 'color'; key: PetColorName }
  | { kind: 'acc'; key: PetNameAcc }
  | { kind: 'adj'; key: PetNameAdj }
  | { kind: 'country'; key: PetCountryKey }
  | { kind: 'event'; key: PetEventKey }
  | { kind: 'legend' };

/** Grammatical gender of each species' pt-BR noun (0 = masculine, 1 = feminine). */
const GENDER: Record<PetSpeciesKey, 0 | 1> = {
  capivara: 1,
  sapo: 1,
  morcego: 0,
  coruja: 1,
  pato: 0,
  robo: 0,
  axolote: 0,
  polvo: 0,
  gato: 0,
  dragao: 0,
};

/** A plain word, or a [masculine, feminine] pair. */
type Word = string | readonly [string, string];

interface NameTable {
  species: Record<PetSpeciesKey, string>;
  color: Record<PetColorName, string>;
  acc: Record<PetNameAcc, Word>;
  adj: Record<PetNameAdj, Word>;
  event: Record<PetEventKey, Word>;
  country: Record<PetCountryKey, Word>;
  legend: Word;
  /** Joins the species noun and the variant word. */
  join: (noun: string, word: string) => string;
}

const NAMES: Record<PetLocale, NameTable> = {
  'en-US': {
    species: {
      capivara: 'Capybara',
      sapo: 'Tree Frog',
      morcego: 'Bat',
      coruja: 'Owl',
      pato: 'Rubber Duck',
      robo: 'Robot',
      axolote: 'Axolotl',
      polvo: 'Octopus',
      gato: 'Cat',
      dragao: 'Little Dragon',
    },
    color: {
      Neve: 'Snow',
      Caramelo: 'Caramel',
      Noite: 'Night',
      Menta: 'Mint',
      Céu: 'Sky',
      Coral: 'Coral',
      Uva: 'Grape',
      Sol: 'Sunny',
      Rosa: 'Pink',
      Lima: 'Lime',
      Ardósia: 'Slate',
      Laranja: 'Orange',
      Azul: 'Blue',
    },
    acc: {
      laco: 'Bow',
      flor: 'Flower',
      estrela: 'Starry',
      coroa: 'Royal',
      laranja: 'Orange-Hat',
    },
    adj: {
      gold: 'Golden',
      galaxy: 'Galactic',
      holo: 'Holographic',
      wings: 'Winged',
      halo: 'Angelic',
      crystal: 'Crystal',
    },
    event: {
      bruxa: 'Witchy',
      gorro: 'Holiday',
      cartola: 'New Year',
      carnaval: 'Carnival',
      fone: 'Dev',
      folhas: 'Earth Day',
    },
    country: {
      c_br: 'Brazilian',
      c_mx: 'Mexican',
      c_jp: 'Japanese',
      c_gr: 'Greek',
      c_cn: 'Chinese',
      c_cr: 'Costa Rican',
    },
    legend: 'Legendary',
    join: (noun, word) => `${word} ${noun}`,
  },
  'pt-BR': {
    species: {
      capivara: 'Capivara',
      sapo: 'Perereca',
      morcego: 'Morcego',
      coruja: 'Coruja',
      pato: 'Pato de borracha',
      robo: 'Robô',
      axolote: 'Axolote',
      polvo: 'Polvo',
      gato: 'Gato',
      dragao: 'Dragãozinho',
    },
    color: {
      Neve: 'Neve',
      Caramelo: 'Caramelo',
      Noite: 'Noite',
      Menta: 'Menta',
      Céu: 'Céu',
      Coral: 'Coral',
      Uva: 'Uva',
      Sol: 'Sol',
      Rosa: 'Rosa',
      Lima: 'Lima',
      Ardósia: 'Ardósia',
      Laranja: 'Laranja',
      Azul: 'Azul',
    },
    acc: {
      laco: ['de Laço', 'de Laço'],
      flor: ['Florido', 'Florida'],
      estrela: ['Estrelado', 'Estrelada'],
      coroa: ['Real', 'Real'],
      laranja: ['com Laranja', 'com Laranja'],
    },
    adj: {
      gold: ['Dourado', 'Dourada'],
      galaxy: ['Galáctico', 'Galáctica'],
      holo: ['Holográfico', 'Holográfica'],
      wings: ['Alado', 'Alada'],
      halo: ['Angelical', 'Angelical'],
      crystal: ['de Cristal', 'de Cristal'],
    },
    event: {
      bruxa: ['Bruxinho', 'Bruxinha'],
      gorro: ['Natalino', 'Natalina'],
      cartola: ['de Ano-Novo', 'de Ano-Novo'],
      carnaval: ['Folião', 'Foliã'],
      fone: ['Dev', 'Dev'],
      folhas: ['do Dia da Terra', 'do Dia da Terra'],
    },
    country: {
      c_br: ['Brasileiro', 'Brasileira'],
      c_mx: ['Mexicano', 'Mexicana'],
      c_jp: ['Japonês', 'Japonesa'],
      c_gr: ['Grego', 'Grega'],
      c_cn: ['Chinês', 'Chinesa'],
      c_cr: ['Costa-riquenho', 'Costa-riquenha'],
    },
    legend: ['Lendário', 'Lendária'],
    join: (noun, word) => `${noun} ${word}`,
  },
};

/** Codex family titles. */
export const PET_FAMILY_NAMES: Record<PetLocale, Record<PetFamily, string>> = {
  'en-US': {
    jungle: 'Jungle',
    night: 'Night Owls',
    dev: 'Dev',
    water: 'Ocean',
    home: 'Home',
    fantasy: 'Fantasy',
    world: 'Around the World',
    fire: 'Fire',
    aqua: 'Water',
    forest: 'Forest',
    sweets: 'Sweets',
    shadow: 'Shadow',
    cosmic: 'Cosmic',
    events: 'Events',
  },
  'pt-BR': {
    jungle: 'Selva',
    night: 'Noturnos',
    dev: 'Dev',
    water: 'Oceano',
    home: 'Lar',
    fantasy: 'Fantasia',
    world: 'Ao redor do mundo',
    fire: 'Fogo',
    aqua: 'Água',
    forest: 'Floresta',
    sweets: 'Doces',
    shadow: 'Sombra',
    cosmic: 'Cósmicos',
    events: 'Eventos',
  },
};

/** The event each event entry belongs to. */
export const PET_EVENT_NAMES: Record<PetLocale, Record<PetEventKey, string>> = {
  'en-US': {
    bruxa: 'Halloween',
    gorro: 'Winter Holidays',
    cartola: 'New Year',
    carnaval: 'Carnival',
    fone: "Programmers' Day",
    folhas: 'Earth Day',
  },
  'pt-BR': {
    bruxa: 'Halloween',
    gorro: 'Festas de fim de ano',
    cartola: 'Ano-Novo',
    carnaval: 'Carnaval',
    fone: 'Dia do Programador',
    folhas: 'Dia da Terra',
  },
};

const pickWord = (w: Word, f: 0 | 1): string =>
  typeof w === 'string' ? w : w[f];

/** Display name of a species variant (the prototype's `entryName`). */
export function speciesVariantName(
  species: PetSpeciesKey,
  part: PetNamePart,
  locale: PetLocale,
): string {
  const L = NAMES[locale];
  const f = GENDER[species];
  const noun = L.species[species];
  switch (part.kind) {
    case 'base':
      return noun;
    case 'color':
      return L.join(noun, L.color[part.key]);
    case 'acc':
      return L.join(noun, pickWord(L.acc[part.key], f));
    case 'adj':
      return L.join(noun, pickWord(L.adj[part.key], f));
    case 'event':
      return L.join(noun, pickWord(L.event[part.key], f));
    case 'country':
      return L.join(noun, pickWord(L.country[part.key], f));
    case 'legend':
      return L.join(noun, pickWord(L.legend, f));
  }
}

/** The bare species noun ("Owl", "Coruja"), with no variant word. */
export function petSpeciesName(
  species: PetSpeciesKey,
  locale: PetLocale,
): string {
  return NAMES[locale].species[species];
}

/**
 * The name other people see (spec §5.3): the bare species noun for a species
 * variant, so no colour, accessory, material, event, country or "Legendary"
 * word reaches a public payload. A monster keeps its invented name, which is
 * random syllables with no variant word. The owner's views keep the full
 * entry names.
 */
export function publicPetNames(
  entry: Pick<PetCatalogEntryDef, 'art' | 'names'>,
): Record<PetLocale, string> {
  const { art } = entry;
  if (art.kind !== 'species') return { ...entry.names };
  return {
    'en-US': petSpeciesName(art.species, 'en-US'),
    'pt-BR': petSpeciesName(art.species, 'pt-BR'),
  };
}

/**
 * Every word that names a variant in `locale`: colours, accessories,
 * materials and rare parts, events, countries, "Legendary", plus the family
 * and event titles. Built from the same tables as the names, for the public
 * string scan tests.
 */
export function petVariantWords(locale: PetLocale): string[] {
  const L = NAMES[locale];
  const words = (w: Word) => (typeof w === 'string' ? [w] : [...w]);
  return [
    ...new Set([
      ...Object.values(L.color),
      ...Object.values(L.acc).flatMap(words),
      ...Object.values(L.adj).flatMap(words),
      ...Object.values(L.event).flatMap(words),
      ...Object.values(L.country).flatMap(words),
      ...words(L.legend),
      ...Object.values(PET_FAMILY_NAMES[locale]),
      ...Object.values(PET_EVENT_NAMES[locale]),
    ]),
  ];
}
