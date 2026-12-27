import { signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { AuthService } from '@codify/auth';
import {
  PetsClient,
  type NestView,
  type PetsOverview,
} from '@codify/api-client';
import { PET_CATALOG, petEntry } from '@codify/domain';
import {
  MotionAndSoundService,
  OverlayHostService,
  RewardOrchestrator,
  SoundService,
} from '@codify/gamification-engine';
import { provideI18n } from '@codify/i18n';
import { NetworkStatusService } from '../offline/network-status.service';
import { ActivePetService } from '../pets/active-pet.service';
import { AppToastService } from '../platform/app-toast.service';
import { StarterNestPromptComponent } from './starter-nest-prompt.component';

const STARTER_ODDS = { COMMON: 0.75, UNCOMMON: 0.25, RARE: 0, LEGENDARY: 0 };
const KEYS = PET_CATALOG.filter((e) => e.rarity === 'COMMON')
  .slice(0, 3)
  .map((e) => e.key);

function starterNest(): NestView {
  return {
    id: 'starter-1',
    kind: 'starter',
    candidates: KEYS.map((key) => {
      const e = petEntry(key);
      if (!e) throw new Error(key);
      return { key, rarity: e.rarity, names: e.names, art: e.art };
    }),
    rerollUsed: false,
    odds: STARTER_ODDS,
    pity: { count: 0, threshold: 8 },
  };
}

function overview(over: Partial<PetsOverview> = {}): PetsOverview {
  return {
    active: null,
    owned: [],
    wallet: { invites: 0, treats: 0, maxInvites: 3, maxTreats: 3 },
    codex: { total: 200, owned: 0, families: [] },
    starter: { eligible: true, used: false },
    openNest: null,
    mentoredKey: null,
    growingKey: null,
    mood: 'happy',
    stageXp: { teen: 500, adult: 2000 },
    odds: {
      invite: { COMMON: 0.65, UNCOMMON: 0.28, RARE: 0.07, LEGENDARY: 0 },
      treat: { COMMON: 0.35, UNCOMMON: 0.4, RARE: 0.2, LEGENDARY: 0.05 },
    },
    pityThreshold: 8,
    ...over,
  };
}

async function mount(
  o: PetsOverview,
  opts: {
    celebrating?: boolean;
    dismissed?: boolean;
    last?: PetsOverview;
  } = {},
) {
  sessionStorage.clear();
  if (opts.dismissed)
    sessionStorage.setItem('codify.starterNest.later.u1', '1');
  const pets = {
    overview: jest.fn().mockResolvedValue(o),
    openStarterNest: jest.fn().mockResolvedValue(starterNest()),
    adopt: jest
      .fn()
      .mockImplementation(async (key: string, nickname?: string | null) => {
        const e = petEntry(key);
        if (!e) throw new Error(key);
        return {
          key,
          nickname: nickname ?? null,
          source: 'STARTER_NEST',
          adoptedAt: '2026-12-01T00:00:00.000Z',
          stage: 'baby',
          xp: 0,
          art: e.art,
          rarity: e.rarity,
          family: e.family,
          names: e.names,
          accessoryItemId: null,
          badgesUnlocked: [],
        };
      }),
    reroll: jest.fn(),
  };
  // ActivePetService shares GET /pets: both go through pets.overview here.
  const activePet = {
    pet: signal(null),
    set: jest.fn().mockResolvedValue(undefined),
    overview: jest.fn(() => pets.overview()),
    refresh: jest.fn(() => pets.overview()),
    lastOverview: jest.fn(() => opts.last ?? null),
  };
  const sound = { playCue: jest.fn() };
  const toast = { show: jest.fn(), error: jest.fn() };
  await TestBed.configureTestingModule({
    imports: [StarterNestPromptComponent],
    providers: [
      provideIonicAngular(),
      provideI18n(),
      { provide: PetsClient, useValue: pets },
      {
        provide: AuthService,
        useValue: { user: signal({ id: 'u1' }), role: signal('STUDENT') },
      },
      { provide: NetworkStatusService, useValue: { online: signal(true) } },
      { provide: ActivePetService, useValue: activePet },
      { provide: AppToastService, useValue: toast },
      { provide: SoundService, useValue: sound },
      {
        provide: MotionAndSoundService,
        useValue: { reducedMotion: signal(true) },
      },
      { provide: RewardOrchestrator, useValue: { grant: jest.fn() } },
    ],
  }).compileComponents();
  if (opts.celebrating)
    void TestBed.inject(OverlayHostService).showStreakMilestone({
      days: 7,
    } as never);
  const fixture = TestBed.createComponent(StarterNestPromptComponent);
  fixture.detectChanges();
  await settle(fixture);
  return { fixture, pets, activePet, sound, toast };
}

async function settle(fixture: { detectChanges(): void }) {
  for (let i = 0; i < 3; i++) {
    await new Promise((r) => setTimeout(r, 0));
    fixture.detectChanges();
  }
}

// The bottom sheet portals its content to <body>.
const sheet = () =>
  document.body.querySelector<HTMLElement>('[data-testid="starter-nest"]');
const text = (el: Element | null | undefined) =>
  el?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
const click = async (fixture: { detectChanges(): void }, sel: string) => {
  const host = document.body.querySelector(sel);
  if (!host) throw new Error(`missing ${sel}`);
  (
    host.querySelector<HTMLElement>('ion-button') ?? (host as HTMLElement)
  ).click();
  await settle(fixture);
};

describe('StarterNestPromptComponent', () => {
  afterEach(() => {
    sessionStorage.clear();
    TestBed.resetTestingModule();
  });

  it('starter prompt appears only when eligible and opens the starter nest', async () => {
    // Not eligible (no lesson yet, or already used): nothing is opened.
    const ineligible = await mount(
      overview({ starter: { eligible: false, used: false } }),
    );
    expect(ineligible.pets.openStarterNest).not.toHaveBeenCalled();
    expect(sheet()).toBeNull();
    TestBed.resetTestingModule();

    // Dismissed this session: not even asked.
    const later = await mount(overview(), { dismissed: true });
    expect(later.pets.overview).not.toHaveBeenCalled();
    expect(sheet()).toBeNull();
    TestBed.resetTestingModule();

    const { fixture, pets, activePet, sound } = await mount(overview());
    expect(pets.openStarterNest).toHaveBeenCalledTimes(1);
    expect(
      text(document.body.querySelector('.cdf-sheet__title, h2')),
    ).toContain('Choose your first pet!');
    const cards = Array.from(
      document.body.querySelectorAll<HTMLElement>(
        '[data-testid="nest-candidate"]',
      ),
    );
    expect(cards.map((c) => c.dataset['key'])).toEqual(KEYS);
    // Starter odds are shown, without the pity line.
    expect(
      Array.from(
        document.body.querySelectorAll(
          '[data-testid="nest-odds"] thead th[data-kind]',
        ),
      ).map((t) => t.getAttribute('data-kind')),
    ).toEqual(['starter']);
    expect(document.body.querySelector('[data-testid="nest-pity"]')).toBeNull();

    // The same adopt-and-name flow.
    await click(
      fixture,
      `[data-testid="nest-candidate"][data-key="${KEYS[0]}"] [data-testid="nest-adopt"]`,
    );
    await click(fixture, '[data-testid="nest-name-skip"]');
    expect(pets.adopt).toHaveBeenCalledWith(KEYS[0], null);
    expect(sound.playCue).toHaveBeenCalledWith('success');
    expect(activePet.set).toHaveBeenCalledWith(
      expect.objectContaining({ key: KEYS[0] }),
    );
    expect(
      document.body.querySelector('[data-testid="nest-celebration"]'),
    ).not.toBeNull();
    expect(
      document.body.querySelector('[data-testid="starter-nest-later"]'),
    ).toBeNull();
    expect(
      text(document.body.querySelector('.cdf-sheet__title, h2')),
    ).toContain('Welcome home!');
    await click(fixture, '[data-testid="nest-done"]');
    expect(sheet()).toBeNull();
  });

  it('waits for a celebration to close before opening', async () => {
    const { fixture } = await mount(overview(), { celebrating: true });
    expect(sheet()).toBeNull();
    TestBed.inject(OverlayHostService).dismiss();
    await settle(fixture);
    expect(sheet()).not.toBeNull();
  });

  it('an already-open starter nest is shown again; "Not now" hides it for the session', async () => {
    const { fixture, pets } = await mount(
      overview({
        starter: { eligible: false, used: true },
        openNest: starterNest(),
      }),
    );
    expect(pets.openStarterNest).not.toHaveBeenCalled();
    expect(sheet()).not.toBeNull();
    await click(fixture, '[data-testid="starter-nest-later"]');
    expect(sheet()).toBeNull();
    expect(sessionStorage.getItem('codify.starterNest.later.u1')).toBe('1');
  });

  it('asks GET /pets through the shared active-pet overview, and not at all once the starter is done', async () => {
    const shared = await mount(overview());
    expect(shared.activePet.overview).toHaveBeenCalledTimes(1);
    expect(shared.pets.overview).toHaveBeenCalledTimes(1);
    TestBed.resetTestingModule();

    const done = overview({ starter: { eligible: false, used: true } });
    const skipped = await mount(done, { last: done });
    expect(skipped.activePet.overview).not.toHaveBeenCalled();
    expect(skipped.pets.overview).not.toHaveBeenCalled();
    expect(sheet()).toBeNull();
  });

  it('a starter nest adopted elsewhere (lost race) refreshes and closes the sheet', async () => {
    const { fixture, pets, activePet, toast } = await mount(overview());
    expect(sheet()).not.toBeNull();
    pets.adopt.mockRejectedValueOnce(
      new HttpErrorResponse({
        status: 409,
        error: { status: 409, code: 'pets.already_owned' },
      }),
    );
    // The refresh finds the nest resolved.
    pets.overview.mockResolvedValueOnce(
      overview({ starter: { eligible: false, used: true } }),
    );
    await click(
      fixture,
      `[data-testid="nest-candidate"][data-key="${KEYS[0]}"] [data-testid="nest-adopt"]`,
    );
    await click(fixture, '[data-testid="nest-name-skip"]');
    expect(toast.show).toHaveBeenCalledWith({
      message: 'student.pets.nest.error.alreadyOwned',
      kind: 'error',
    });
    expect(activePet.refresh).toHaveBeenCalledTimes(1);
    expect(sheet()).toBeNull();
  });

  it('an open invite nest blocks the starter nest prompt', async () => {
    const { pets } = await mount(
      overview({ openNest: { ...starterNest(), kind: 'invite' } }),
    );
    expect(pets.openStarterNest).not.toHaveBeenCalled();
    expect(sheet()).toBeNull();
  });
});
