import { signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { AuthService } from '@codify/auth';
import {
  IdentityClient,
  ItemsClient,
  PetsClient,
  type AdoptPetResponse,
  type NestView,
  type PetCatalog,
  type PetView,
  type PetsOverview,
} from '@codify/api-client';
import { PET_CATALOG, petEntry } from '@codify/domain';
import {
  MotionAndSoundService,
  RewardOrchestrator,
  SoundService,
} from '@codify/gamification-engine';
import { I18nService, provideI18n } from '@codify/i18n';
import { NetworkStatusService } from '../../offline/network-status.service';
import { OfflineSyncService } from '../../offline/offline-sync.service';
import { AppToastService } from '../../platform/app-toast.service';
import { ActivePetService } from '../../pets/active-pet.service';
import { IdentityCacheService } from '../../offline/identity-cache.service';
import { TelemetryService } from '../../telemetry/telemetry.service';
import { PetsPage } from './pets.page';

const AT = '2026-11-01T00:00:00.000Z';
const COMMONS = PET_CATALOG.filter(
  (e) => e.rarity === 'COMMON' && e.availability === 'NEST',
).map((e) => e.key);
const FIRST = COMMONS.slice(0, 3);
const SECOND = COMMONS.slice(3, 6);

const INVITE_ODDS = { COMMON: 0.65, UNCOMMON: 0.28, RARE: 0.07, LEGENDARY: 0 };
const TREAT_ODDS = { COMMON: 0.35, UNCOMMON: 0.4, RARE: 0.2, LEGENDARY: 0.05 };

function view(key: string, over: Partial<PetView> = {}): PetView {
  const e = petEntry(key);
  if (!e) throw new Error(key);
  return {
    key,
    nickname: null,
    source: 'NEST',
    adoptedAt: AT,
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

function nest(keys: string[], over: Partial<NestView> = {}): NestView {
  return {
    id: 'nest-1',
    kind: 'invite',
    candidates: keys.map((key) => {
      const e = petEntry(key);
      if (!e) throw new Error(key);
      return { key, rarity: e.rarity, names: e.names, art: e.art };
    }),
    rerollUsed: false,
    odds: INVITE_ODDS,
    pity: { count: 2, threshold: 8 },
    ...over,
  };
}

function overview(over: Partial<PetsOverview> = {}): PetsOverview {
  return {
    active: null,
    owned: [],
    wallet: { invites: 2, treats: 0, maxInvites: 3, maxTreats: 3 },
    codex: { total: PET_CATALOG.length, owned: 0, families: [] },
    starter: { eligible: false, used: true },
    openNest: null,
    mentoredKey: null,
    growingKey: null,
    mood: 'happy',
    stageXp: { teen: 500, adult: 2000 },
    odds: { invite: INVITE_ODDS, treat: TREAT_ODDS },
    pityThreshold: 8,
    ...over,
  };
}

function catalog(): PetCatalog {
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
      releasedAt: AT,
      owned: false,
    })),
  };
}

const conflict = (code: string) =>
  new HttpErrorResponse({ status: 409, error: { status: 409, code } });

async function mount(
  o: PetsOverview = overview(),
  opts: { online?: boolean } = {},
) {
  localStorage.clear();
  const pets = {
    overview: jest.fn().mockResolvedValue(o),
    catalog: jest.fn().mockResolvedValue(catalog()),
    openNest: jest.fn().mockResolvedValue(nest(FIRST)),
    reroll: jest
      .fn()
      .mockResolvedValue(nest(SECOND, { id: 'nest-1', rerollUsed: true })),
    currentNest: jest.fn().mockResolvedValue(nest(FIRST)),
    adopt: jest.fn().mockImplementation(
      async (
        key: string,
        nickname?: string | null,
      ): Promise<AdoptPetResponse> => ({
        ...view(key, { nickname: nickname ?? null }),
        badgesUnlocked: [],
      }),
    ),
    setActive: jest.fn(),
    rename: jest.fn(),
  };
  const online = signal(opts.online ?? true);
  const activePet = {
    pet: signal(null),
    set: jest.fn().mockResolvedValue(undefined),
    refresh: jest.fn().mockResolvedValue(undefined),
  };
  const toast = { show: jest.fn(), error: jest.fn() };
  const sound = { playCue: jest.fn() };
  const orchestrator = { grant: jest.fn().mockResolvedValue({}) };
  await TestBed.configureTestingModule({
    imports: [PetsPage],
    providers: [
      provideRouter([]),
      provideIonicAngular(),
      provideI18n(),
      { provide: PetsClient, useValue: pets },
      { provide: ItemsClient, useValue: { inventory: async () => [] } },
      { provide: AuthService, useValue: { user: signal({ id: 'u1' }) } },
      { provide: NetworkStatusService, useValue: { online } },
      { provide: ActivePetService, useValue: activePet },
      { provide: AppToastService, useValue: toast },
      { provide: OfflineSyncService, useValue: {} },
      { provide: SoundService, useValue: sound },
      {
        provide: MotionAndSoundService,
        useValue: { reducedMotion: signal(true) },
      },
      { provide: RewardOrchestrator, useValue: orchestrator },
      { provide: IdentityClient, useValue: {} },
      { provide: TelemetryService, useValue: { track: jest.fn() } },
      {
        provide: IdentityCacheService,
        useValue: { identity: signal(null), applyLook: jest.fn() },
      },
    ],
  }).compileComponents();
  const fixture = TestBed.createComponent(PetsPage);
  fixture.detectChanges();
  await settle(fixture);
  const el = fixture.nativeElement as HTMLElement;
  el.querySelector<HTMLButtonElement>('[data-tab="nest"]')?.click();
  await settle(fixture);
  const click = async (sel: string, root: ParentNode = el) => {
    const host = root.querySelector(sel);
    if (!host) throw new Error(`missing ${sel}`);
    (
      host.querySelector<HTMLElement>('ion-button') ?? (host as HTMLElement)
    ).click();
    await settle(fixture);
  };
  return {
    fixture,
    el,
    pets,
    activePet,
    online,
    toast,
    sound,
    orchestrator,
    click,
  };
}

async function settle(fixture: { detectChanges(): void }) {
  for (let i = 0; i < 3; i++) {
    await new Promise((r) => setTimeout(r, 0));
    fixture.detectChanges();
  }
}

const text = (el: Element | null | undefined) =>
  el?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
const all = (el: ParentNode, sel: string) =>
  Array.from(el.querySelectorAll<HTMLElement>(sel));

describe('NestPanel', () => {
  afterEach(() => localStorage.clear());

  it('open nest shows 3 cards and the odds table', async () => {
    const { el, pets, sound, click } = await mount();
    expect(text(el.querySelector('[data-testid="nest-invites"]'))).toBe(
      '🎟️ 2 invites max 3',
    );
    expect(text(el.querySelector('[data-testid="nest-treats"]'))).toBe(
      '✨ 0 treats max 3',
    );
    // The odds are visible before any nest is open.
    const odds = () => el.querySelector('[data-testid="nest-odds"]');
    expect(odds()).not.toBeNull();

    await click('[data-testid="nest-open-btn"]');
    expect(sound.playCue).toHaveBeenCalledWith('chest');
    expect(pets.openNest).toHaveBeenCalledWith({ useTreat: false });
    expect(text(el.querySelector('[data-testid="nest-invites"]'))).toBe(
      '🎟️ 1 invite max 3',
    );

    const cards = all(el, '[data-testid="nest-candidate"]');
    expect(cards.map((c) => c.dataset['key'])).toEqual(FIRST);
    for (const [i, card] of cards.entries()) {
      const e = petEntry(FIRST[i]);
      expect(card.querySelector('cdf-pet')).not.toBeNull();
      expect(
        card.querySelector('cdf-pet-rarity-chip')?.getAttribute('data-kind'),
      ).toBe('COMMON');
      expect(text(card)).toContain(e?.names['en-US'] ?? '?');
      expect(text(card.querySelector('[data-testid="nest-adopt"]'))).toBe(
        'Adopt',
      );
    }
    expect(text(el)).toContain('The others will find another home');

    // Odds: invite and treat columns, one row per rarity, and the pity line.
    expect(odds()).not.toBeNull();
    expect(
      all(odds() as Element, 'thead th[data-kind]').map(
        (t) => t.dataset['kind'],
      ),
    ).toEqual(['invite', 'treat']);
    const rows = all(odds() as Element, 'tbody tr');
    expect(rows.map((r) => r.dataset['rarity'])).toEqual([
      'COMMON',
      'UNCOMMON',
      'RARE',
      'LEGENDARY',
    ]);
    expect(all(rows[0], 'td').map(text)).toEqual(['65%', '35%']);
    expect(all(rows[3], 'td').map(text)).toEqual(['0%', '5%']);
    expect(text(el.querySelector('[data-testid="nest-pity"]'))).toBe(
      'Every 8 nests without a rare, the next one brings a rare, if any are left',
    );
  });

  it('pt-BR wallet chips, odds and pity copy', async () => {
    const { el, fixture } = await mount(overview({ openNest: nest(FIRST) }));
    await TestBed.inject(I18nService).setLocale('pt-BR');
    await settle(fixture);
    expect(text(el.querySelector('[data-testid="nest-invites"]'))).toBe(
      '🎟️ 2 convites máx. 3',
    );
    expect(text(el.querySelector('[data-testid="nest-pity"]'))).toBe(
      'A cada 8 ninhos sem raro, o próximo traz um raro, se ainda houver',
    );
    expect(text(el.querySelector('[data-testid="nest-reroll"]'))).toBe(
      'Ver outros 3 (grátis 1×)',
    );
    expect(text(el)).toContain('Os outros encontram outro lar');
  });

  it('treat toggle only when treats > 0', async () => {
    const none = await mount();
    expect(none.el.querySelector('[data-testid="nest-use-treat"]')).toBeNull();
    TestBed.resetTestingModule();

    const { el, pets, fixture, click } = await mount(
      overview({
        wallet: { invites: 1, treats: 1, maxInvites: 3, maxTreats: 3 },
      }),
    );
    const toggle = el.querySelector<HTMLInputElement>(
      '[data-testid="nest-use-treat"]',
    );
    expect(toggle).not.toBeNull();
    // The treat column is highlighted while the toggle is on.
    toggle?.click();
    await settle(fixture);
    expect(
      el
        .querySelector('[data-testid="nest-odds"] thead th.odds--on')
        ?.getAttribute('data-kind'),
    ).toBe('treat');
    pets.openNest.mockResolvedValueOnce(
      nest(FIRST, { kind: 'treat', odds: TREAT_ODDS }),
    );
    await click('[data-testid="nest-open-btn"]');
    expect(pets.openNest).toHaveBeenCalledWith({ useTreat: true });
    expect(text(el.querySelector('[data-testid="nest-treats"]'))).toBe(
      '✨ 0 treats max 3',
    );
    expect(
      el.querySelector('[data-testid="nest-open"]')?.getAttribute('data-kind'),
    ).toBe('treat');
  });

  it('reroll button disappears after use', async () => {
    const { el, pets, sound, click } = await mount(
      overview({ openNest: nest(FIRST) }),
    );
    expect(el.querySelector('[data-testid="nest-reroll"]')).not.toBeNull();
    await click('[data-testid="nest-reroll"]');
    expect(pets.reroll).toHaveBeenCalledTimes(1);
    expect(sound.playCue).toHaveBeenCalledWith('sheetOpen');
    expect(
      all(el, '[data-testid="nest-candidate"]').map((c) => c.dataset['key']),
    ).toEqual(SECOND);
    expect(el.querySelector('[data-testid="nest-reroll"]')).toBeNull();
  });

  it('adopt → name → collection updated', async () => {
    const { el, pets, activePet, sound, orchestrator, fixture, click } =
      await mount(overview({ openNest: nest(FIRST) }));
    const target = FIRST[1];
    await click(
      `[data-testid="nest-candidate"][data-key="${target}"] [data-testid="nest-adopt"]`,
    );
    // The naming step: optional, max 20 characters.
    const input = el.querySelector<HTMLInputElement>(
      '[data-testid="nest-name-input"]',
    );
    expect(input?.maxLength).toBe(20);
    expect(el.querySelector('[data-testid="nest-name-skip"]')).not.toBeNull();
    expect(pets.adopt).not.toHaveBeenCalled();
    if (!input) throw new Error('no input');
    input.value = '  Bolinha  ';
    input.dispatchEvent(new Event('input'));
    await settle(fixture);
    await click('[data-testid="nest-name-confirm"]');
    expect(pets.adopt).toHaveBeenCalledWith(target, 'Bolinha');

    // Celebration: hop, success cue (confetti is skipped under reduced motion).
    const done = el.querySelector('[data-testid="nest-celebration"]');
    expect(text(done)).toContain('Welcome, Bolinha!');
    expect(done?.querySelector('cdf-pet')?.classList.contains('cdf-pet')).toBe(
      true,
    );
    expect(sound.playCue).toHaveBeenCalledWith('success');
    // Then the new pet says hello in its species' voice.
    expect(sound.playCue).toHaveBeenLastCalledWith(
      expect.stringMatching(/^pet-/),
      expect.objectContaining({ delayMs: 700 }),
    );
    expect(orchestrator.grant).not.toHaveBeenCalled();
    // No active pet before: the new one becomes active everywhere.
    expect(activePet.set).toHaveBeenCalledWith(
      expect.objectContaining({ key: target, nickname: 'Bolinha' }),
    );
    expect(activePet.set.mock.calls[0][0]).not.toHaveProperty('badgesUnlocked');

    await click('[data-testid="nest-done"]');
    expect(el.querySelector('[data-testid="nest-open"]')).toBeNull();
    // Wallet still has an invite: back to "Abrir ninho".
    expect(el.querySelector('[data-testid="nest-open-btn"]')).not.toBeNull();

    // The pet joined the collection (Meus pets) and the Códex.
    await click('[data-tab="mine"]');
    expect(text(el.querySelector('[data-testid="pets-hero-name"]'))).toBe(
      'Bolinha',
    );
    expect(
      el.querySelector(`cdf-pet-card[data-key="${target}"]`),
    ).not.toBeNull();
    await click('[data-tab="codex"]');
    expect(text(el.querySelector('[data-testid="codex-count"]'))).toBe(
      `1 / ${PET_CATALOG.length} discovered`,
    );
  });

  it('a name the filter rejects shows an inline error and is not sent', async () => {
    const { el, pets, fixture, click } = await mount(
      overview({ openNest: nest(FIRST) }),
    );
    await click(
      `[data-testid="nest-candidate"][data-key="${FIRST[0]}"] [data-testid="nest-adopt"]`,
    );
    const input = el.querySelector<HTMLInputElement>(
      '[data-testid="nest-name-input"]',
    );
    if (!input) throw new Error('no input');
    expect(el.querySelector('[data-testid="nest-name-error"]')).toBeNull();
    input.value = 'sh1t';
    input.dispatchEvent(new Event('input'));
    await settle(fixture);
    await click('[data-testid="nest-name-confirm"]');
    expect(pets.adopt).not.toHaveBeenCalled();
    expect(text(el.querySelector('[data-testid="nest-name-error"]'))).toBe(
      'Pick another name.',
    );
    // Editing clears it; a server-side rejection shows the same message.
    input.value = 'Bolinha';
    input.dispatchEvent(new Event('input'));
    await settle(fixture);
    expect(el.querySelector('[data-testid="nest-name-error"]')).toBeNull();
    pets.adopt.mockRejectedValueOnce(
      new HttpErrorResponse({
        status: 400,
        error: { status: 400, code: 'pets.name_not_allowed' },
      }),
    );
    await click('[data-testid="nest-name-confirm"]');
    expect(pets.adopt).toHaveBeenCalledWith(FIRST[0], 'Bolinha');
    expect(text(el.querySelector('[data-testid="nest-name-error"]'))).toBe(
      'Pick another name.',
    );
    expect(el.querySelector('[data-testid="nest-naming"]')).not.toBeNull();
  });

  it('"Pular" adopts without a name; a family badge goes to the overlay', async () => {
    const capi = view('capivara.base', { nickname: 'Capi' });
    const { el, pets, activePet, orchestrator, click } = await mount(
      overview({ openNest: nest(FIRST), active: capi, owned: [capi] }),
    );
    const badge = {
      id: 'b1',
      slug: 'pet-family-world',
      name: 'World family complete',
      icon: 'ribbon',
    };
    pets.adopt.mockImplementationOnce(async (key: string) => ({
      ...view(key),
      badgesUnlocked: [badge],
    }));
    await click(
      `[data-testid="nest-candidate"][data-key="${FIRST[0]}"] [data-testid="nest-adopt"]`,
    );
    await click('[data-testid="nest-name-skip"]');
    expect(pets.adopt).toHaveBeenCalledWith(FIRST[0], null);
    expect(orchestrator.grant).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'badgeUnlock',
        displayOnly: true,
        badgesUnlocked: [expect.objectContaining({ slug: 'pet-family-world' })],
      }),
    );
    // There was an active pet already: it stays.
    expect(activePet.set).not.toHaveBeenCalled();
    await click('[data-testid="nest-done"]');
    await click('[data-tab="mine"]');
    expect(text(el.querySelector('[data-testid="pets-hero-name"]'))).toBe(
      'Capi',
    );
    expect(
      el.querySelector(`cdf-pet-card[data-key="${FIRST[0]}"]`),
    ).not.toBeNull();
  });

  it('a family badge with a reward moves the counters (not display-only)', async () => {
    const { pets, orchestrator, click } = await mount(
      overview({ openNest: nest(FIRST) }),
    );
    pets.adopt.mockImplementationOnce(async (key: string) => ({
      ...view(key),
      badgesUnlocked: [
        {
          id: 'b1',
          slug: 'pet-family-world',
          name: 'World family complete',
          icon: 'ribbon',
          reward: { xp: 50, coins: 10 },
        },
      ],
    }));
    await click(
      `[data-testid="nest-candidate"][data-key="${FIRST[0]}"] [data-testid="nest-adopt"]`,
    );
    await click('[data-testid="nest-name-skip"]');
    expect(orchestrator.grant).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'badgeUnlock',
        canonical: { xp: 50, coins: 10 },
        displayOnly: false,
      }),
    );
  });

  it.each([
    ['pets.already_owned', 'alreadyOwned'],
    ['pets.not_a_candidate', 'notACandidate'],
    ['pets.no_open_nest', 'noOpenNest'],
  ])(
    'a lost adopt race (%s) toasts and re-reads the overview',
    async (code, key) => {
      const { el, pets, toast, click } = await mount(
        overview({ openNest: nest(FIRST) }),
      );
      expect(pets.overview).toHaveBeenCalledTimes(1);
      pets.adopt.mockRejectedValueOnce(conflict(code));
      // The nest was resolved elsewhere: the reload shows no open nest.
      pets.overview.mockResolvedValueOnce(overview());
      await click(
        `[data-testid="nest-candidate"][data-key="${FIRST[0]}"] [data-testid="nest-adopt"]`,
      );
      await click('[data-testid="nest-name-skip"]');
      expect(toast.show).toHaveBeenCalledWith({
        message: `student.pets.nest.error.${key}`,
        kind: 'error',
      });
      expect(pets.overview).toHaveBeenCalledTimes(2);
      expect(el.querySelector('[data-testid="nest-open"]')).toBeNull();
      expect(el.querySelector('[data-testid="nest-open-btn"]')).not.toBeNull();
    },
  );

  it('a reroll on a nest resolved elsewhere re-reads the overview', async () => {
    const { pets, click } = await mount(overview({ openNest: nest(FIRST) }));
    pets.reroll.mockRejectedValueOnce(conflict('pets.no_open_nest'));
    await click('[data-testid="nest-reroll"]');
    expect(pets.overview).toHaveBeenCalledTimes(2);
  });

  it('empty states: no invites (nest scene) and a complete collection', async () => {
    const empty = await mount(
      overview({
        wallet: { invites: 0, treats: 0, maxInvites: 3, maxTreats: 3 },
      }),
    );
    const state = empty.el.querySelector('[data-testid="nest-no-invites"]');
    expect(
      state?.querySelector('cdf-spot-illustration')?.getAttribute('data-scene'),
    ).toBe('welcome3');
    expect(text(state)).toContain(
      'Earn invites by studying: 7-day streaks, completed courses, every 5 levels',
    );
    expect(empty.el.querySelector('[data-testid="nest-open-btn"]')).toBeNull();
    expect(empty.el.querySelector('[data-testid="nest-odds"]')).not.toBeNull();
    TestBed.resetTestingModule();

    const full = await mount();
    full.pets.openNest.mockRejectedValueOnce(
      conflict('pets.collection_complete'),
    );
    await full.click('[data-testid="nest-open-btn"]');
    expect(
      text(full.el.querySelector('[data-testid="nest-complete"]')),
    ).toContain(
      'You already have every available pet! New ones are coming soon',
    );
    // The invite was kept.
    expect(text(full.el.querySelector('[data-testid="nest-invites"]'))).toBe(
      '🎟️ 2 invites max 3',
    );
    expect(full.toast.error).not.toHaveBeenCalled();
  });

  it('nest actions are online-only', async () => {
    const goOffline = async (m: Awaited<ReturnType<typeof mount>>) => {
      m.online.set(false);
      await settle(m.fixture);
    };
    const disabled = (el: HTMLElement, sel: string) =>
      all(el, `${sel} ion-button`).map(
        (b) => (b as HTMLElement & { disabled: boolean }).disabled,
      );

    const idle = await mount(
      overview({
        wallet: { invites: 1, treats: 1, maxInvites: 3, maxTreats: 3 },
      }),
    );
    await goOffline(idle);
    expect(disabled(idle.el, '[data-testid="nest-open-btn"]')).toEqual([true]);
    expect(
      idle.el.querySelector<HTMLInputElement>('[data-testid="nest-use-treat"]')
        ?.disabled,
    ).toBe(true);
    TestBed.resetTestingModule();

    const open = await mount(overview({ openNest: nest(FIRST) }));
    await goOffline(open);
    expect(disabled(open.el, '[data-testid="nest-adopt"]')).toEqual([
      true,
      true,
      true,
    ]);
    expect(disabled(open.el, '[data-testid="nest-reroll"]')).toEqual([true]);
    await open.click('[data-testid="nest-reroll"]');
    expect(open.pets.reroll).not.toHaveBeenCalled();
  });

  it('no buy/purchase affordance exists in nest UI', async () => {
    const forbidden =
      /\b(buy|purchase|price|coins?)\b|compr|preço|moedas?\b|R\$|\$/i;
    const check = (el: HTMLElement) => {
      expect(text(el)).not.toMatch(forbidden);
      expect(
        el.querySelector(
          'cdf-coin-badge, [data-testid*="price"], [data-testid*="buy"], [data-testid*="coin"]',
        ),
      ).toBeNull();
    };
    const states: PetsOverview[] = [
      overview({
        wallet: { invites: 2, treats: 2, maxInvites: 3, maxTreats: 3 },
      }),
      overview({
        wallet: { invites: 0, treats: 0, maxInvites: 3, maxTreats: 3 },
      }),
      overview({ openNest: nest(FIRST) }),
    ];
    for (const o of states) {
      for (const locale of ['en-US', 'pt-BR'] as const) {
        const { el, fixture } = await mount(o);
        await TestBed.inject(I18nService).setLocale(locale);
        await settle(fixture);
        const panel = el.querySelector<HTMLElement>('cdf-nest-panel');
        if (!panel) throw new Error('no panel');
        check(panel);
        TestBed.resetTestingModule();
      }
    }
  });
});
