import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideI18n } from '@codify/i18n';
import { ToastService } from '@codify/ui-bootstrap';
import { PET_CATALOG } from '@codify/domain';
import {
  AdminPetsClient,
  type AdminPetCatalog,
  type AdminPetCatalogEntry,
} from '@codify/api-client';
import {
  PetsCatalogPage,
  allowedOverrides,
  filterPetCatalog,
} from './pets-catalog.page';

const settle = () => new Promise((r) => setTimeout(r, 0));

function entryOf(i: number): AdminPetCatalogEntry {
  const e = PET_CATALOG[i];
  return {
    key: e.key,
    no: e.no,
    rarity: e.rarity,
    family: e.family,
    event: e.event ?? null,
    names: e.names,
    art: e.art,
    availability: e.availability,
    availabilityOverride: null,
    effectiveAvailability: e.availability,
    codexOrder: e.no,
    codexOrderOverride: null,
    releasedAt: '2026-11-01T00:00:00.000Z',
  };
}

const legendaryIdx = PET_CATALOG.findIndex((e) => e.rarity === 'LEGENDARY');
const odds = { COMMON: 0.65, UNCOMMON: 0.28, RARE: 0.07, LEGENDARY: 0 };

function catalog(): AdminPetCatalog {
  return {
    entries: [entryOf(0), entryOf(1), entryOf(legendaryIdx)],
    odds: {
      invite: odds,
      treat: { COMMON: 0.35, UNCOMMON: 0.4, RARE: 0.2, LEGENDARY: 0.05 },
      starter: { COMMON: 0.75, UNCOMMON: 0.25, RARE: 0, LEGENDARY: 0 },
    },
    pityThreshold: 8,
    maxInvites: 3,
    maxTreats: 3,
  };
}

async function mount(update?: jest.Mock) {
  const client = {
    catalog: jest.fn().mockResolvedValue(catalog()),
    updateCatalogEntry:
      update ??
      jest.fn(async (key: string, body: { availabilityOverride: string }) => {
        const e = catalog().entries.find((x) => x.key === key);
        return {
          ...e,
          availabilityOverride: body.availabilityOverride,
          effectiveAvailability: body.availabilityOverride ?? e?.availability,
        };
      }),
  };
  const toast = { success: jest.fn(), error: jest.fn() };
  await TestBed.configureTestingModule({
    imports: [PetsCatalogPage],
    providers: [
      provideRouter([]),
      provideI18n(),
      { provide: AdminPetsClient, useValue: client },
      { provide: ToastService, useValue: toast },
    ],
  }).compileComponents();
  const fixture = TestBed.createComponent(PetsCatalogPage);
  fixture.detectChanges();
  await settle();
  fixture.detectChanges();
  const el: HTMLElement = fixture.nativeElement;
  const refresh = async () => {
    await settle();
    fixture.detectChanges();
    await settle();
    fixture.detectChanges();
  };
  return { fixture, el, client, toast, refresh };
}

describe('filterPetCatalog', () => {
  const all = [entryOf(0), entryOf(1), entryOf(legendaryIdx)];
  const none = {
    query: '',
    rarity: '' as const,
    availability: '' as const,
    onlyOverridden: false,
  };

  it('filters by name, key, codex number, rarity and overrides', () => {
    expect(filterPetCatalog(all, none, 'pt-BR')).toHaveLength(3);
    const name = PET_CATALOG[1].names['pt-BR'];
    expect(
      filterPetCatalog(all, { ...none, query: name.toUpperCase() }, 'pt-BR'),
    ).toEqual([all[1]]);
    expect(
      filterPetCatalog(all, { ...none, query: String(all[0].no) }, 'pt-BR'),
    ).toEqual([all[0]]);
    expect(
      filterPetCatalog(all, { ...none, rarity: 'LEGENDARY' }, 'pt-BR'),
    ).toEqual([all[2]]);
    expect(
      filterPetCatalog(all, { ...none, availability: 'TREAT_ONLY' }, 'pt-BR'),
    ).toEqual([all[2]]);
    const overridden = { ...all[0], availabilityOverride: 'RETIRED' as const };
    expect(
      filterPetCatalog(
        [overridden, all[1]],
        { ...none, onlyOverridden: true },
        'pt-BR',
      ),
    ).toEqual([overridden]);
  });
});

describe('PetsCatalogPage', () => {
  it('renders every entry with cdf-pet and the read-only odds linking to gamification', async () => {
    const { el } = await mount();
    const cards = el.querySelectorAll('[data-testid="pet-grid"] > li');
    expect(cards).toHaveLength(3);
    expect(el.querySelectorAll('cdf-pet svg').length).toBe(3);
    const odds = el.querySelector('[data-testid="pet-odds"]');
    expect(odds?.textContent).toContain('65%');
    expect(odds?.textContent).toContain('5%');
    expect(odds?.querySelector('input, select')).toBeNull();
    expect(
      el.querySelector('[data-testid="odds-edit-link"]')?.getAttribute('href'),
    ).toBe('/gamification');
  });

  it('filters the grid by rarity', async () => {
    const { el, refresh } = await mount();
    const select = el.querySelector('#pet-rarity') as HTMLSelectElement;
    select.value = 'LEGENDARY';
    select.dispatchEvent(new Event('change'));
    await refresh();
    const cards = el.querySelectorAll('[data-testid="pet-grid"] > li');
    expect(cards).toHaveLength(1);
    expect(cards[0].getAttribute('data-key')).toBe(
      PET_CATALOG[legendaryIdx].key,
    );
  });

  it('sets an override, shows the "retiring does not remove" warning, and clears it', async () => {
    const { el, client, toast, refresh } = await mount();
    const key = PET_CATALOG[0].key;
    const card = () => el.querySelector(`[data-key="${key}"]`) as HTMLElement;
    expect(card().querySelector('[role="note"]')).toBeNull();

    const pick = async (value: string) => {
      const select = card().querySelector('select') as HTMLSelectElement;
      select.value = value;
      select.dispatchEvent(new Event('change'));
      await refresh();
    };

    await pick('RETIRED');
    expect(client.updateCatalogEntry).toHaveBeenCalledWith(key, {
      availabilityOverride: 'RETIRED',
    });
    expect(toast.success).toHaveBeenCalled();
    expect(card().querySelector('[role="note"]')?.textContent).toContain(
      'Retiring does not take it from students who already have it',
    );

    await pick('');
    expect(client.updateCatalogEntry).toHaveBeenLastCalledWith(key, {
      availabilityOverride: null,
    });
    expect(card().querySelector('[role="note"]')).toBeNull();
  });
});

describe('allowedOverrides', () => {
  it('offers EVENT only for event entries and never NEST for a legendary', () => {
    expect(allowedOverrides({ event: null, rarity: 'COMMON' })).toEqual([
      'NEST',
      'TREAT_ONLY',
      'RETIRED',
    ]);
    expect(allowedOverrides({ event: 'bruxa', rarity: 'RARE' })).toEqual([
      'NEST',
      'TREAT_ONLY',
      'EVENT',
      'RETIRED',
    ]);
    expect(allowedOverrides({ event: null, rarity: 'LEGENDARY' })).toEqual([
      'TREAT_ONLY',
      'RETIRED',
    ]);
  });
});

describe('PetsCatalogPage override select', () => {
  it('hides the values the API rejects and hints the chosen one', async () => {
    const { el, refresh } = await mount();
    const values = (key: string) =>
      Array.from(el.querySelectorAll(`[data-key="${key}"] select option`)).map(
        (o) => (o as HTMLOptionElement).value,
      );
    expect(values(PET_CATALOG[0].key)).toEqual([
      '',
      'NEST',
      'TREAT_ONLY',
      'RETIRED',
    ]);
    expect(values(PET_CATALOG[legendaryIdx].key)).toEqual([
      '',
      'TREAT_ONLY',
      'RETIRED',
    ]);

    // A non-RETIRED override shows its hint but not the retire warning.
    const card = el.querySelector(
      `[data-key="${PET_CATALOG[0].key}"]`,
    ) as HTMLElement;
    const select = card.querySelector('select') as HTMLSelectElement;
    select.value = 'TREAT_ONLY';
    select.dispatchEvent(new Event('change'));
    await refresh();
    const now = el.querySelector(
      `[data-key="${PET_CATALOG[0].key}"]`,
    ) as HTMLElement;
    expect(
      now.querySelector('[data-testid="override-hint"]')?.textContent,
    ).toContain('Only offered by nests opened with a treat.');
    expect(now.querySelector('[role="note"]')).toBeNull();
  });
});
