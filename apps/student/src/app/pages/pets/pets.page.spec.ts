import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { AuthService } from '@codify/auth';
import {
  IdentityClient,
  ItemsClient,
  PetsClient,
  type InventoryItem,
  type PetCatalog,
  type PetView,
  type PetsOverview,
} from '@codify/api-client';
import { PET_CATALOG, petEntry } from '@codify/domain';
import { SoundService } from '@codify/gamification-engine';
import { I18nService, provideI18n } from '@codify/i18n';
import { NetworkStatusService } from '../../offline/network-status.service';
import { IdentityCacheService } from '../../offline/identity-cache.service';
import { TelemetryService } from '../../telemetry/telemetry.service';
import { OfflineSyncService } from '../../offline/offline-sync.service';
import { AppToastService } from '../../platform/app-toast.service';
import { ActivePetService } from '../../pets/active-pet.service';
import { isNewEntry } from './codex-grid.component';
import { PetsPage, stageProgress } from './pets.page';

const RELEASED = '2026-11-01T00:00:00.000Z';

function view(key: string, over: Partial<PetView> = {}): PetView {
  const e = petEntry(key);
  if (!e) throw new Error(key);
  return {
    key,
    nickname: null,
    source: 'NEST',
    adoptedAt: RELEASED,
    stage: 'baby',
    xp: 0,
    art: e.art,
    rarity: e.rarity,
    family: e.family,
    names: e.names,
    accessoryItemId: null,
    ...over,
  };
}

function catalog(owned: string[]): PetCatalog {
  return {
    version: 1,
    entries: PET_CATALOG.map((e) => ({
      key: e.key,
      no: e.no,
      rarity: e.rarity,
      availability: e.availability,
      family: e.family,
      ...(e.event ? { event: e.event } : {}),
      names: e.names,
      art: e.art,
      codexOrder: e.no,
      releasedAt: RELEASED,
      owned: owned.includes(e.key),
    })),
  };
}

function overview(active: PetView | null, owned: PetView[]): PetsOverview {
  return {
    active,
    owned,
    wallet: { invites: 0, treats: 0, maxInvites: 3, maxTreats: 3 },
    codex: { total: PET_CATALOG.length, owned: owned.length, families: [] },
    starter: { eligible: false, used: true },
    openNest: null,
    mood: 'happy',
    mentoredKey: null,
    growingKey: active && active.stage !== 'adult' ? active.key : null,
    stageXp: { teen: 500, adult: 2000 },
    odds: {
      invite: { COMMON: 0.65, UNCOMMON: 0.28, RARE: 0.07, LEGENDARY: 0 },
      treat: { COMMON: 0.35, UNCOMMON: 0.4, RARE: 0.2, LEGENDARY: 0.05 },
    },
    pityThreshold: 8,
  };
}

const BUILT_IN =
  PET_CATALOG.find((e) => e.art.accessory !== 'none')?.key ?? 'missing';

function owns(id: string, slot: string, spriteAssetId: string): InventoryItem {
  return {
    item: {
      id,
      slug: id,
      name: id === 'bow' ? 'Bow' : id,
      description: null,
      slot,
      categorySlug: 'pet-accessories',
      rarity: 'UNCOMMON',
      costCoins: 150,
      requiredLevel: 1,
      isPremiumOnly: false,
      isLimitedDrop: false,
      dropStartsAt: null,
      dropEndsAt: null,
      spriteAssetId,
      isActive: true,
    } as InventoryItem['item'],
    equipped: false,
    acquiredAt: RELEASED,
    source: 'PURCHASE',
  };
}

async function mount(
  opts: {
    online?: boolean;
    storage?: Record<string, string>;
    extraOwned?: string[];
    inventory?: InventoryItem[];
    /** The bundle's look (undefined: an empty look; null: none cached yet). */
    look?: Record<string, unknown> | null;
    /** Make the active pet (capivara) an adult. */
    activeAdult?: boolean;
    /** Overrides on the overview (mentoredKey, growingKey). */
    overviewOver?: Partial<PetsOverview>;
  } = {},
) {
  localStorage.clear();
  for (const [k, v] of Object.entries(opts.storage ?? {}))
    localStorage.setItem(k, v);
  const capi = view(
    'capivara.base',
    opts.activeAdult
      ? { nickname: 'Capi', xp: 2500, stage: 'adult' }
      : { nickname: 'Capi', xp: 120 },
  );
  const gato = view('gato.base', { stage: 'teen', xp: 800 });
  const pets = {
    overview: jest.fn().mockResolvedValue({
      ...overview(capi, [
        capi,
        gato,
        ...(opts.extraOwned ?? []).map((k) => view(k)),
      ]),
      ...opts.overviewOver,
    }),
    setMentored: jest.fn().mockImplementation(async (key: string | null) => ({
      ...overview(capi, [
        capi,
        gato,
        ...(opts.extraOwned ?? []).map((k) => view(k)),
      ]),
      ...opts.overviewOver,
      mentoredKey: key,
      growingKey: key ?? opts.overviewOver?.growingKey ?? null,
    })),
    catalog: jest
      .fn()
      .mockResolvedValue(catalog(['capivara.base', 'gato.base'])),
    setActive: jest.fn().mockImplementation(async (key: string) => ({
      active: key === 'gato.base' ? gato : capi,
    })),
    rename: jest
      .fn()
      .mockImplementation(async (_key: string, name: string | null) => ({
        ...capi,
        nickname: name,
      })),
    setAccessory: jest
      .fn()
      .mockImplementation(async (key: string, itemId: string | null) => {
        const base = key === 'gato.base' ? gato : capi;
        return {
          ...base,
          accessoryItemId: itemId,
          art: itemId ? { ...base.art, accessory: 'laco' } : base.art,
        };
      }),
  };
  const items = {
    inventory: jest.fn().mockResolvedValue(opts.inventory ?? []),
    equip: jest
      .fn()
      .mockImplementation(async (slot: string, itemId: string) => ({
        config: null,
        equipped: itemId
          ? {
              [slot]: {
                itemId,
                slug: itemId,
                name: itemId,
                slot,
                rarity: 'COMMON',
                spriteAssetId: 'frame:stars',
              },
            }
          : {},
      })),
  };
  const offlineSync = {
    queueIdentityEquip: jest.fn().mockResolvedValue('evt-1'),
  };
  const meIdentity = (over: Record<string, unknown> = {}) => ({
    displayName: 'Ana',
    pet: null,
    equipped: {},
    color: null,
    ...over,
  });
  const identityClient = {
    equip: jest
      .fn()
      .mockImplementation(async (slot: string, itemId: string | null) =>
        meIdentity({
          equipped: itemId
            ? {
                [slot]: {
                  itemId,
                  slug: itemId,
                  name: itemId,
                  slot,
                  rarity: 'COMMON',
                  spriteAssetId: 'frame:stars',
                },
              }
            : {},
        }),
      ),
    setColor: jest
      .fn()
      .mockImplementation(async (color: string | null) =>
        meIdentity({ color }),
      ),
  };
  const bundle = signal<Record<string, unknown>>({
    userId: 'u1',
    serverUserId: 's1',
    displayName: 'Ana',
    look: opts.look === undefined ? { equipped: {}, color: null } : opts.look,
  });
  const identityCache = {
    identity: bundle,
    applyLook: jest.fn().mockResolvedValue(undefined),
    // As the real cache: the bundle signal follows the patch.
    patch: jest.fn(async (p: Record<string, unknown>) =>
      bundle.set({ ...bundle(), ...p }),
    ),
  };
  const telemetry = { track: jest.fn() };
  const online = signal(opts.online ?? true);
  const activePet = {
    pet: signal(null),
    set: jest.fn().mockResolvedValue(undefined),
  };
  const toast = { show: jest.fn(), error: jest.fn() };
  const sound = { playCue: jest.fn() };
  await TestBed.configureTestingModule({
    imports: [PetsPage],
    providers: [
      provideRouter([]),
      provideIonicAngular(),
      provideI18n(),
      { provide: PetsClient, useValue: pets },
      { provide: ItemsClient, useValue: items },
      { provide: AuthService, useValue: { user: signal({ id: 'u1' }) } },
      { provide: NetworkStatusService, useValue: { online } },
      { provide: ActivePetService, useValue: activePet },
      { provide: AppToastService, useValue: toast },
      { provide: SoundService, useValue: sound },
      { provide: OfflineSyncService, useValue: offlineSync },
      { provide: IdentityClient, useValue: identityClient },
      { provide: IdentityCacheService, useValue: identityCache },
      { provide: TelemetryService, useValue: telemetry },
    ],
  }).compileComponents();
  const fixture = TestBed.createComponent(PetsPage);
  fixture.detectChanges();
  await settle(fixture);
  const el = fixture.nativeElement as HTMLElement;
  const tab = async (t: string) => {
    el.querySelector<HTMLButtonElement>(`[data-tab="${t}"]`)?.click();
    await settle(fixture);
  };
  return {
    fixture,
    el,
    pets,
    items,
    activePet,
    online,
    offlineSync,
    identityClient,
    identityCache,
    telemetry,
    toast,
    sound,
    tab,
    capi,
    gato,
  };
}

async function settle(fixture: { detectChanges(): void }) {
  for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 0));
  fixture.detectChanges();
}

const text = (el: Element | null | undefined) =>
  el?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

describe('PetsPage', () => {
  afterEach(() => localStorage.clear());

  it('codex shows 200 cells, owned in colour, missing as silhouette with ??? and hint', async () => {
    const { el, tab } = await mount();
    await tab('codex');
    const cells = el.querySelectorAll('[data-testid="codex-cell"]');
    expect(cells).toHaveLength(200);
    expect(text(el.querySelector('[data-testid="codex-count"]'))).toBe(
      '2 / 200 discovered',
    );

    const cell = (key: string) =>
      el.querySelector(`[data-testid="codex-cell"][data-key="${key}"]`);
    const owned = cell('capivara.base');
    expect(owned?.querySelector('cdf-pet')?.classList).not.toContain(
      'cdf-pet--silhouette',
    );
    expect(text(owned?.querySelector('[data-testid="codex-name"]'))).toBe(
      'Capybara',
    );
    expect(text(owned)).toContain('“Capi”');
    const no = String(petEntry('capivara.base')?.no).padStart(3, '0');
    expect(text(owned)).toContain(`#${no}`);
    expect(owned?.querySelector('[data-testid="codex-hint"]')).toBeNull();

    const missing = cell('sapo.base');
    expect(missing?.querySelector('cdf-pet')?.classList).toContain(
      'cdf-pet--silhouette',
    );
    expect(text(missing?.querySelector('[data-testid="codex-name"]'))).toBe(
      '???',
    );
    // Screen readers hear "Undiscovered pet", not "question mark" ×3.
    expect(
      missing
        ?.querySelector('[data-testid="codex-name"]')
        ?.getAttribute('aria-hidden'),
    ).toBe('true');
    expect(
      text(missing?.querySelector('[data-testid="codex-undiscovered"]')),
    ).toBe('Undiscovered pet');
    expect(
      owned?.querySelector('[data-testid="codex-undiscovered"]'),
    ).toBeNull();
    expect(text(missing?.querySelector('cdf-pet-rarity-chip'))).toBe('Common');
    const hint = (key: string) =>
      text(cell(key)?.querySelector('[data-testid="codex-hint"]'));
    expect(hint('sapo.base')).toBe('appears in nests');
    expect(hint('coruja.legend')).toBe('treat only ✨');
    expect(hint('morcego.event.bruxa')).toBe('event: Halloween');
    expect(
      text(cell('morcego.event.bruxa')?.querySelector('cdf-pet-rarity-chip')),
    ).toBe('Event');
    // A colour variant of an owned species says so; of a missing one, not.
    const capiColor = PET_CATALOG.find((e) =>
      e.key.startsWith('capivara.color.'),
    );
    const sapoColor = PET_CATALOG.find((e) => e.key.startsWith('sapo.color.'));
    expect(hint(capiColor?.key ?? '')).toBe('color variant');
    expect(hint(sapoColor?.key ?? '')).toBe('appears in nests');

    // Every cell is static (no idle animation in a 200-cell grid).
    expect(
      Array.from(cells).every((c) =>
        c.querySelector('cdf-pet')?.classList.contains('cdf-pet--still'),
      ),
    ).toBe(true);
  });

  it('family filter and counts', async () => {
    const { el, tab, fixture } = await mount();
    await tab('codex');
    const visible = () =>
      Array.from(
        el.querySelectorAll<HTMLElement>('[data-testid="codex-cell"]'),
      ).filter((c) => !c.hidden);
    expect(visible()).toHaveLength(200);

    const jungle = PET_CATALOG.filter((e) => e.family === 'jungle');
    const jungleOwned = jungle.filter((e) =>
      ['capivara.base', 'gato.base'].includes(e.key),
    ).length;
    const familyBtn = el.querySelector<HTMLButtonElement>(
      '[data-testid="codex-family"][data-family="jungle"]',
    );
    const family = (btn: Element | null) =>
      `${text(btn?.querySelector('.codex__family-name'))} ${text(
        btn?.querySelector('.codex__family-count'),
      )}`;
    expect(family(familyBtn)).toBe(`Jungle ${jungleOwned}/${jungle.length}`);
    expect(text(familyBtn)).toContain('Complete the family to earn a badge');
    familyBtn?.click();
    fixture.detectChanges();
    expect(visible()).toHaveLength(jungle.length);
    expect(
      visible().every((c) => jungle.some((e) => e.key === c.dataset['key'])),
    ).toBe(true);
    expect(text(el.querySelector('[data-testid="codex-shown"]'))).toBe(
      `Showing ${jungle.length} pets`,
    );

    // Rarity narrows within the family; EVENT is its own chip.
    el.querySelector<HTMLButtonElement>(
      '[data-testid="codex-rarity"][data-kind="COMMON"]',
    )?.click();
    fixture.detectChanges();
    expect(visible()).toHaveLength(
      jungle.filter((e) => e.rarity === 'COMMON' && e.availability !== 'EVENT')
        .length,
    );
    el.querySelector<HTMLButtonElement>(
      '[data-testid="codex-family-all"]',
    )?.click();
    el.querySelector<HTMLButtonElement>(
      '[data-testid="codex-rarity"][data-kind="EVENT"]',
    )?.click();
    fixture.detectChanges();
    expect(visible()).toHaveLength(12);

    // Family names follow the locale.
    await TestBed.inject(I18nService).setLocale('pt-BR');
    fixture.detectChanges();
    expect(family(familyBtn)).toBe(`Selva ${jungleOwned}/${jungle.length}`);
    expect(text(el.querySelector('[data-testid="codex-count"]'))).toBe(
      '2 / 200 descobertos',
    );
  });

  it('set active calls PUT and updates hero', async () => {
    const { el, pets, activePet, gato, fixture } = await mount();
    expect(text(el.querySelector('[data-testid="pets-hero-name"]'))).toBe(
      'Capi',
    );
    expect(text(el.querySelector('[data-testid="pets-hero-stage"]'))).toBe(
      'Baby',
    );
    const card = el.querySelector('cdf-pet-card[data-key="gato.base"]');
    // The active pet has no "Use this one" button.
    expect(
      el.querySelector(
        'cdf-pet-card[data-key="capivara.base"] [data-testid="pet-use"]',
      ),
    ).toBeNull();
    card
      ?.querySelector<HTMLElement>('[data-testid="pet-use"] ion-button')
      ?.click();
    await settle(fixture);

    expect(pets.setActive).toHaveBeenCalledWith('gato.base');
    expect(activePet.set).toHaveBeenCalledWith(gato);
    expect(text(el.querySelector('[data-testid="pets-hero-name"]'))).toBe(
      'Cat',
    );
    expect(text(el.querySelector('[data-testid="pets-hero-stage"]'))).toBe(
      'Young',
    );
    expect(
      el.querySelector(
        'cdf-pet-card[data-key="gato.base"] [data-testid="pet-active-mark"]',
      ),
    ).not.toBeNull();
  });

  describe('mentor', () => {
    const mentorBtn = (el: HTMLElement, key: string) =>
      el.querySelector<HTMLElement>(
        `cdf-pet-card[data-key="${key}"] [data-testid="pet-mentor"]`,
      );

    it('mentor button only on non-adult, non-active pets; disabled offline', async () => {
      const { el, online, fixture, pets } = await mount({
        activeAdult: true,
        extraOwned: ['sapo.base'],
      });
      // gato is teen (not adult), sapo is a baby: both can be mentored.
      expect(mentorBtn(el, 'gato.base')).not.toBeNull();
      expect(mentorBtn(el, 'sapo.base')).not.toBeNull();
      // The active pet never gets the button.
      expect(mentorBtn(el, 'capivara.base')).toBeNull();
      expect(text(mentorBtn(el, 'sapo.base'))).toBe('Mentor this one');
      online.set(false);
      fixture.detectChanges();
      const btn = mentorBtn(el, 'sapo.base')?.querySelector<HTMLButtonElement>(
        'ion-button',
      );
      expect(btn?.disabled).toBe(true);
      btn?.click();
      await settle(fixture);
      expect(pets.setMentored).not.toHaveBeenCalled();
    });

    it('no mentor button on an adult owned pet', async () => {
      const m = await mount({
        activeAdult: true,
        overviewOver: {
          owned: [
            view('capivara.base', { stage: 'adult', xp: 2500 }),
            view('gato.base', { stage: 'adult', xp: 2600 }),
          ],
        },
      });
      expect(mentorBtn(m.el, 'gato.base')).toBeNull();
    });

    it('Growing with line on the growingKey pet only when the active pet is adult', async () => {
      const adult = await mount({
        activeAdult: true,
        overviewOver: { growingKey: 'gato.base' },
      });
      const line = (e: HTMLElement, k: string) =>
        e.querySelector(
          `cdf-pet-card[data-key="${k}"] [data-testid="pet-growing-with"]`,
        );
      expect(text(line(adult.el, 'gato.base'))).toBe('Growing with Capi');
      expect(line(adult.el, 'capivara.base')).toBeNull();
    });

    it('a stored choice: Growing with on the growing pet, "Let it pick for me" on the mentored one', async () => {
      const { el } = await mount({
        activeAdult: true,
        extraOwned: ['sapo.base'],
        overviewOver: { mentoredKey: 'sapo.base', growingKey: 'gato.base' },
      });
      const line = (k: string) =>
        el.querySelector(
          `cdf-pet-card[data-key="${k}"] [data-testid="pet-growing-with"]`,
        );
      expect(text(line('gato.base'))).toBe('Growing with Capi');
      expect(line('sapo.base')).toBeNull();
      expect(text(mentorBtn(el, 'sapo.base'))).toBe('Let it pick for me');
      expect(text(mentorBtn(el, 'gato.base'))).toBe('Mentor this one');
    });

    it('growingKey set while the active pet is below adult: no line', async () => {
      const { el } = await mount({
        overviewOver: { growingKey: 'gato.base' },
      });
      expect(el.querySelector('[data-testid="pet-growing-with"]')).toBeNull();
    });

    it('no Growing with line while the active pet is below adult', async () => {
      const { el } = await mount();
      expect(el.querySelector('[data-testid="pet-growing-with"]')).toBeNull();
    });

    it('choosing calls PUT /pets/mentored and tracks pet_mentor_set', async () => {
      const { el, pets, telemetry, fixture } = await mount({
        activeAdult: true,
        overviewOver: { growingKey: 'gato.base' },
        extraOwned: ['sapo.base'],
      });
      mentorBtn(el, 'sapo.base')?.querySelector('ion-button')?.click();
      await settle(fixture);
      expect(pets.setMentored).toHaveBeenCalledWith('sapo.base');
      expect(telemetry.track).toHaveBeenCalledWith('pet_mentor_set', {
        cleared: false,
      });
      expect(
        text(
          el.querySelector(
            'cdf-pet-card[data-key="sapo.base"] [data-testid="pet-growing-with"]',
          ),
        ),
      ).toBe('Growing with Capi');
      // Tapping the chosen one again returns to automatic.
      expect(text(mentorBtn(el, 'sapo.base'))).toBe('Let it pick for me');
      mentorBtn(el, 'sapo.base')?.querySelector('ion-button')?.click();
      await settle(fixture);
      expect(pets.setMentored).toHaveBeenLastCalledWith(null);
      expect(telemetry.track).toHaveBeenLastCalledWith('pet_mentor_set', {
        cleared: true,
      });
    });
  });

  it('a pet speaks when chosen, named or dressed; other picks click', async () => {
    const { fixture, sound } = await mount();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const page = fixture.componentInstance as any;
    await page.setActive('gato.base');
    expect(sound.playCue).toHaveBeenLastCalledWith(
      'pet-gato',
      expect.objectContaining({ rate: expect.any(Number) }),
    );
    await page.wearAccessory('gato.base', 'acc-1');
    expect(sound.playCue).toHaveBeenLastCalledWith(
      'pet-gato',
      expect.anything(),
    );
    await page.wearAccessory('gato.base', null);
    expect(sound.playCue).toHaveBeenLastCalledWith('toggle');
    await page.setColor('c07');
    expect(sound.playCue).toHaveBeenCalledTimes(4);
  });

  it('rename trims and is disabled offline', async () => {
    const { el, pets, activePet, fixture, online } = await mount();
    el.querySelector<HTMLButtonElement>('[data-testid="pets-rename"]')?.click();
    fixture.detectChanges();
    const input = el.querySelector<HTMLInputElement>(
      '[data-testid="pets-name-input"]',
    );
    expect(input?.value).toBe('Capi');
    expect(input?.maxLength).toBe(20);
    if (!input) throw new Error('no input');
    input.value = '   Dona Capi  ';
    input.dispatchEvent(new Event('input'));
    el.querySelector<HTMLFormElement>(
      '[data-testid="pets-rename-form"]',
    )?.dispatchEvent(new Event('submit'));
    await settle(fixture);
    expect(pets.rename).toHaveBeenCalledWith('capivara.base', 'Dona Capi');
    expect(activePet.set).toHaveBeenCalledWith(
      expect.objectContaining({ key: 'capivara.base', nickname: 'Dona Capi' }),
    );
    expect(text(el.querySelector('[data-testid="pets-hero-name"]'))).toBe(
      'Dona Capi',
    );

    // Offline: rename and "Use this one" are disabled; nothing is sent.
    online.set(false);
    fixture.detectChanges();
    const btn = el.querySelector<HTMLButtonElement>(
      '[data-testid="pets-rename"]',
    );
    expect(btn?.disabled).toBe(true);
    btn?.click();
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="pets-name-input"]')).toBeNull();
    expect(
      (
        el.querySelector(
          'cdf-pet-card[data-key="gato.base"] [data-testid="pet-use"] ion-button',
        ) as HTMLButtonElement | null
      )?.disabled,
    ).toBe(true);
    expect(el.querySelector('[data-testid="pets-offline"]')).not.toBeNull();
    expect(pets.rename).toHaveBeenCalledTimes(1);
  });

  it('a blank nickname clears it', async () => {
    const { el, pets, fixture } = await mount();
    el.querySelector<HTMLButtonElement>('[data-testid="pets-rename"]')?.click();
    fixture.detectChanges();
    const input = el.querySelector<HTMLInputElement>(
      '[data-testid="pets-name-input"]',
    );
    if (!input) throw new Error('no input');
    input.value = '   ';
    input.dispatchEvent(new Event('input'));
    el.querySelector('[data-testid="pets-rename-form"]')?.dispatchEvent(
      new Event('submit'),
    );
    await settle(fixture);
    expect(pets.rename).toHaveBeenCalledWith('capivara.base', null);
    // No nickname: the hero shows the species name.
    expect(text(el.querySelector('[data-testid="pets-hero-name"]'))).toBe(
      'Capybara',
    );
  });

  it('a nickname the filter rejects shows an inline error and is not sent', async () => {
    const { el, pets, fixture } = await mount();
    el.querySelector<HTMLButtonElement>('[data-testid="pets-rename"]')?.click();
    fixture.detectChanges();
    const input = el.querySelector<HTMLInputElement>(
      '[data-testid="pets-name-input"]',
    );
    if (!input) throw new Error('no input');
    const submit = async () => {
      el.querySelector('[data-testid="pets-rename-form"]')?.dispatchEvent(
        new Event('submit'),
      );
      await settle(fixture);
    };
    input.value = 'p0rr4';
    input.dispatchEvent(new Event('input'));
    await submit();
    expect(pets.rename).not.toHaveBeenCalled();
    expect(text(el.querySelector('[data-testid="pets-name-error"]'))).toBe(
      'Pick another name.',
    );
    // The server has the last word: its 400 shows the same message.
    input.value = 'Dona Capi';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="pets-name-error"]')).toBeNull();
    pets.rename.mockRejectedValueOnce(
      new HttpErrorResponse({
        status: 400,
        error: { status: 400, code: 'pets.name_not_allowed' },
      }),
    );
    await submit();
    expect(pets.rename).toHaveBeenCalledWith('capivara.base', 'Dona Capi');
    expect(text(el.querySelector('[data-testid="pets-name-error"]'))).toBe(
      'Pick another name.',
    );
    expect(el.querySelector('[data-testid="pets-name-input"]')).not.toBeNull();
  });

  it('shows the cached collection offline', async () => {
    const first = await mount();
    expect(first.pets.overview).toHaveBeenCalled();
    const saved = { ...localStorage };
    TestBed.resetTestingModule();

    const { el, pets, tab } = await mount({ online: false, storage: saved });
    expect(pets.overview).not.toHaveBeenCalled();
    expect(text(el.querySelector('[data-testid="pets-hero-name"]'))).toBe(
      'Capi',
    );
    await tab('codex');
    expect(el.querySelectorAll('[data-testid="codex-cell"]')).toHaveLength(200);
  });

  it('the Códex stays mounted after the first visit', async () => {
    const { el, tab } = await mount();
    expect(el.querySelector('cdf-codex-grid')).toBeNull();
    await tab('codex');
    const grid = el.querySelector('cdf-codex-grid');
    expect(grid).not.toBeNull();
    await tab('mine');
    expect(el.querySelector('cdf-codex-grid')).toBe(grid);
    expect((grid as HTMLElement).hidden).toBe(true);
    await tab('codex');
    expect(el.querySelector('cdf-codex-grid')).toBe(grid);
    expect((grid as HTMLElement).hidden).toBe(false);
  });

  it('set active and save name never run at once', async () => {
    const { el, pets, fixture } = await mount();
    let finishRename: (v: PetView) => void = () => undefined;
    pets.rename.mockImplementationOnce(
      () => new Promise<PetView>((r) => (finishRename = r)),
    );
    el.querySelector<HTMLButtonElement>('[data-testid="pets-rename"]')?.click();
    fixture.detectChanges();
    el.querySelector('[data-testid="pets-rename-form"]')?.dispatchEvent(
      new Event('submit'),
    );
    fixture.detectChanges();
    const use = () =>
      el.querySelector(
        'cdf-pet-card[data-key="gato.base"] [data-testid="pet-use"] ion-button',
      ) as (HTMLElement & { disabled: boolean }) | null;
    expect(use()?.disabled).toBe(true);
    // Even a forced call is ignored while the name is saving.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (fixture.componentInstance as any).setActive('gato.base');
    expect(pets.setActive).not.toHaveBeenCalled();
    finishRename(view('capivara.base', { nickname: 'Capi' }));
    await settle(fixture);
    expect(use()?.disabled).toBe(false);
  });

  it('accessory picker on pets without a built-in one; wearing updates the card and the active pet', async () => {
    const { el, pets, activePet, fixture, capi } = await mount({
      extraOwned: [BUILT_IN],
      inventory: [
        owns('bow', 'PET_ACCESSORY', 'petacc:laco'),
        owns('hat', 'HAT', 'part:hat.wizard'),
      ],
    });
    const picker = (key: string) =>
      el.querySelector(
        `cdf-pet-card[data-key="${key}"] [data-testid="pet-accessories"]`,
      );
    const choice = (key: string, id: string) =>
      picker(key)?.querySelector<HTMLButtonElement>(
        `[data-accessory="${id}"]`,
      ) ?? null;
    // Only PET_ACCESSORY items, plus "none"; not on a pet with a built-in one.
    expect(
      Array.from(
        picker('capivara.base')?.querySelectorAll('[data-accessory]') ?? [],
      ).map((b) => b.getAttribute('data-accessory')),
    ).toEqual(['none', 'bow']);
    expect(picker(BUILT_IN)).toBeNull();
    expect(choice('capivara.base', 'none')?.getAttribute('aria-pressed')).toBe(
      'true',
    );

    choice('capivara.base', 'bow')?.click();
    await settle(fixture);
    expect(pets.setAccessory).toHaveBeenCalledWith('capivara.base', 'bow');
    // The active pet: the active pet wears it too.
    expect(activePet.set).toHaveBeenCalledWith(
      expect.objectContaining({
        key: 'capivara.base',
        accessoryItemId: 'bow',
        art: { ...capi.art, accessory: 'laco' },
      }),
    );
    expect(choice('capivara.base', 'bow')?.getAttribute('aria-pressed')).toBe(
      'true',
    );

    // Another pet: the active pet is untouched.
    activePet.set.mockClear();
    choice('gato.base', 'bow')?.click();
    await settle(fixture);
    expect(pets.setAccessory).toHaveBeenCalledWith('gato.base', 'bow');
    expect(activePet.set).not.toHaveBeenCalled();
  });

  it('the accessory picker shows cached offline but is online-only', async () => {
    const inventory = [owns('bow', 'PET_ACCESSORY', 'petacc:laco')];
    await mount({ inventory });
    const saved = { ...localStorage };
    TestBed.resetTestingModule();

    const { el, items, pets } = await mount({
      online: false,
      storage: saved,
      inventory,
    });
    expect(items.inventory).not.toHaveBeenCalled();
    const buttons = Array.from(
      el.querySelectorAll<HTMLButtonElement>(
        'cdf-pet-card[data-key="gato.base"] [data-accessory]',
      ),
    );
    expect(buttons).toHaveLength(2);
    expect(buttons.every((b) => b.disabled)).toBe(true);
    buttons[1].click();
    expect(pets.setAccessory).not.toHaveBeenCalled();
  });

  it('re-entering the page reloads the collection and the accessories', async () => {
    const { fixture, el, pets, items } = await mount();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const page = fixture.componentInstance as any;
    page.ionViewWillEnter(); // first entry: the constructor already loaded
    await settle(fixture);
    expect(pets.overview).toHaveBeenCalledTimes(1);
    expect(items.inventory).toHaveBeenCalledTimes(1);

    // Bought in the shop meanwhile (the page stayed alive).
    items.inventory.mockResolvedValue([
      owns('bow', 'PET_ACCESSORY', 'petacc:laco'),
    ]);
    page.ionViewWillEnter();
    await settle(fixture);
    expect(pets.overview).toHaveBeenCalledTimes(2);
    expect(items.inventory).toHaveBeenCalledTimes(2);
    expect(
      el.querySelector(
        'cdf-pet-card[data-key="gato.base"] [data-accessory="bow"]',
      ),
    ).not.toBeNull();
  });

  it('the Ninho tab mounts the nest panel', async () => {
    const { el, tab } = await mount();
    await tab('nest');
    expect(el.querySelector('cdf-nest-panel')).not.toBeNull();
  });
});

describe('stageProgress', () => {
  const s = { teen: 500, adult: 2000 };
  it('fills toward the next stage; adult is full', () => {
    expect(stageProgress({ stage: 'baby', xp: 125 }, s)).toEqual({
      pct: 25,
      toNext: 375,
    });
    expect(stageProgress({ stage: 'teen', xp: 1250 }, s)).toEqual({
      pct: 50,
      toNext: 750,
    });
    expect(stageProgress({ stage: 'adult', xp: 9000 }, s)).toEqual({
      pct: 100,
      toNext: null,
    });
  });
});

describe('isNewEntry', () => {
  const launch = Date.parse('2026-11-01T00:00:00Z');
  const now = Date.parse('2026-12-01T00:00:00Z');
  it('badges entries shipped after launch within 14 days', () => {
    expect(isNewEntry('2026-11-01T00:00:00Z', launch, now)).toBe(false);
    expect(isNewEntry('2026-11-25T00:00:00Z', launch, now)).toBe(true);
    expect(isNewEntry('2026-11-10T00:00:00Z', launch, now)).toBe(false);
  });

  describe('Look', () => {
    const frame = owns('fr1', 'FRAME', 'frame:stars');
    const unworn = (inv: InventoryItem) => ({ ...inv, equipped: false });

    it('the worn state comes from the bundle look, not the inventory', async () => {
      const { el } = await mount({
        inventory: [unworn(frame)],
        look: {
          equipped: { FRAME: { itemId: 'fr1', spriteAssetId: 'frame:stars' } },
          color: null,
        },
      });
      expect(
        el.querySelector('[data-option="fr1"]')?.getAttribute('aria-pressed'),
      ).toBe('true');
    });

    it('the bundle look wins over a stale inventory "equipped" flag', async () => {
      const { el } = await mount({
        inventory: [{ ...frame, equipped: true }],
        look: { equipped: {}, color: null },
      });
      expect(
        el.querySelector('[data-option="fr1"]')?.getAttribute('aria-pressed'),
      ).toBe('false');
    });

    it('falls back to the inventory when no bundle look is cached', async () => {
      const { el } = await mount({
        inventory: [{ ...frame, equipped: true }],
        look: null,
      });
      expect(
        el.querySelector('[data-option="fr1"]')?.getAttribute('aria-pressed'),
      ).toBe('true');
    });

    it('lists owned frames in the Look section under the hero', async () => {
      const { el } = await mount({ inventory: [unworn(frame)] });
      const look = el.querySelector('[data-testid="look-panel"]');
      expect(look).not.toBeNull();
      expect(
        look?.querySelector('[data-slot="FRAME"] [data-option="fr1"]'),
      ).not.toBeNull();
    });

    it('online equip calls PUT /me/identity/equip and refreshes the bundle look', async () => {
      const { el, items, fixture, offlineSync, identityClient, identityCache } =
        await mount({ inventory: [unworn(frame)] });
      el.querySelector<HTMLButtonElement>('[data-option="fr1"]')?.click();
      await settle(fixture);
      expect(identityClient.equip).toHaveBeenCalledWith('FRAME', 'fr1');
      expect(items.equip).not.toHaveBeenCalled();
      expect(offlineSync.queueIdentityEquip).not.toHaveBeenCalled();
      expect(identityCache.applyLook).toHaveBeenCalled();
    });

    it('picking a colour saves it (online), tracks identity_color_set, updates the bundle', async () => {
      const { el, fixture, identityClient, identityCache, telemetry } =
        await mount({ inventory: [unworn(frame)] });
      el.querySelector<HTMLButtonElement>('[data-color="c07"]')?.click();
      await settle(fixture);
      expect(identityClient.setColor).toHaveBeenCalledWith('c07');
      expect(telemetry.track).toHaveBeenCalledWith('identity_color_set', {
        color: 'c07',
      });
      expect(identityCache.applyLook).toHaveBeenCalledWith(
        expect.objectContaining({ color: 'c07' }),
      );
    });

    it('the colour picker is disabled offline', async () => {
      await mount({ inventory: [unworn(frame)] });
      const saved = { ...localStorage };
      TestBed.resetTestingModule();
      const { el, identityClient } = await mount({
        online: false,
        storage: saved,
        inventory: [unworn(frame)],
      });
      const sw = el.querySelector<HTMLButtonElement>('[data-color="c07"]');
      expect(sw?.disabled).toBe(true);
      sw?.click();
      expect(identityClient.setColor).not.toHaveBeenCalled();
    });

    it('offline equip queues it (queueIdentityEquip), not the PUT, and shows it worn', async () => {
      const first = await mount({ inventory: [unworn(frame)] });
      const saved = { ...localStorage };
      TestBed.resetTestingModule();

      const { el, items, fixture, offlineSync, identityClient } = await mount({
        online: false,
        storage: saved,
        inventory: [unworn(frame)],
      });
      expect(first.items.inventory).toHaveBeenCalled();
      expect(items.inventory).not.toHaveBeenCalled();
      const btn = el.querySelector<HTMLButtonElement>('[data-option="fr1"]');
      btn?.click();
      await settle(fixture);
      expect(offlineSync.queueIdentityEquip).toHaveBeenCalledWith([
        { slot: 'FRAME', itemId: 'fr1' },
      ]);
      expect(items.equip).not.toHaveBeenCalled();
      expect(identityClient.equip).not.toHaveBeenCalled();
      expect(
        el.querySelector('[data-option="fr1"]')?.getAttribute('aria-pressed'),
      ).toBe('true');
    });
  });
});
