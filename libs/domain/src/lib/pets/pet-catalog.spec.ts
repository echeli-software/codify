import {
  PET_CATALOG,
  PET_CATALOG_VERSION,
  PET_FAMILY_ORDER,
  petEntry,
} from './pet-catalog.js';

describe('PET_CATALOG', () => {
  it('has 200 entries with unique keys and unique art', () => {
    expect(PET_CATALOG).toHaveLength(200);
    expect(new Set(PET_CATALOG.map((e) => e.key)).size).toBe(200);
    expect(new Set(PET_CATALOG.map((e) => JSON.stringify(e.art))).size).toBe(
      200,
    );
    expect(PET_CATALOG.map((e) => e.no)).toEqual(
      PET_CATALOG.map((_, i) => i + 1),
    );
  });

  it('rarity counts: COMMON 80, UNCOMMON 60, RARE 48 incl. 12 EVENT, LEGENDARY 12; LEGENDARY are TREAT_ONLY', () => {
    const count = (f: (e: (typeof PET_CATALOG)[number]) => boolean) =>
      PET_CATALOG.filter(f).length;
    expect(count((e) => e.rarity === 'COMMON')).toBe(80);
    expect(count((e) => e.rarity === 'UNCOMMON')).toBe(60);
    expect(count((e) => e.rarity === 'RARE')).toBe(48);
    expect(
      count((e) => e.rarity === 'RARE' && e.availability === 'EVENT'),
    ).toBe(12);
    expect(count((e) => e.availability === 'EVENT')).toBe(12);
    expect(count((e) => e.rarity === 'LEGENDARY')).toBe(12);
    expect(count((e) => e.availability === 'TREAT_ONLY')).toBe(12);
    expect(
      PET_CATALOG.filter((e) => e.rarity === 'LEGENDARY').every(
        (e) => e.availability === 'TREAT_ONLY',
      ),
    ).toBe(true);
    expect(
      PET_CATALOG.filter((e) => e.availability === 'EVENT').every(
        (e) => !!e.event,
      ),
    ).toBe(true);
    expect(count((e) => e.availability === 'NEST')).toBe(176);
  });

  it('keys are ASCII', () => {
    PET_CATALOG.forEach((e) => expect(e.key).toMatch(/^[a-z0-9._-]+$/i));
    expect(petEntry('sapo.color.Ceu')?.names['pt-BR']).toBe('Perereca Céu');
    expect(petEntry('coruja.color.Ardosia')?.names['en-US']).toBe('Slate Owl');
  });

  it('entries are deeply frozen', () => {
    const e = petEntry('capivara.base');
    if (!e) throw new Error('missing capivara.base');
    expect(() => {
      (e.art as { c1: string }).c1 = '#000000';
    }).toThrow(TypeError);
    expect(() => {
      (e.names as Record<string, string>)['en-US'] = 'x';
    }).toThrow(TypeError);
    expect(() => {
      (e as { rarity: string }).rarity = 'LEGENDARY';
    }).toThrow(TypeError);
    expect(e.art.c1).toBe('#b5835a');
  });

  it('keys are stable: snapshot of all 200 keys', () => {
    expect(PET_CATALOG.map((e) => e.key)).toMatchSnapshot();
  });

  it('follows the family order and exposes a version', () => {
    const fams = PET_CATALOG.map((e) => PET_FAMILY_ORDER.indexOf(e.family));
    expect(fams.every((f) => f >= 0)).toBe(true);
    expect(fams).toEqual([...fams].sort((a, b) => a - b));
    expect(PET_CATALOG_VERSION).toBeGreaterThanOrEqual(1);
  });

  it('petEntry looks entries up by key', () => {
    expect(petEntry('capivara.base')?.names).toEqual({
      'en-US': 'Capybara',
      'pt-BR': 'Capivara',
    });
    expect(petEntry('coruja.legend')?.rarity).toBe('LEGENDARY');
    expect(petEntry('morcego.event.bruxa')?.availability).toBe('EVENT');
    expect(petEntry('capivara.country.c_br')?.family).toBe('world');
    expect(petEntry('nope')).toBeUndefined();
  });
});
