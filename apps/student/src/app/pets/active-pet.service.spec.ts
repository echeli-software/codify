import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import {
  PetsClient,
  type PetView,
  type PetsOverview,
} from '@codify/api-client';
import { DEFAULT_SCENE_PET } from '@codify/avatar-art';
import { IdentityCacheService } from '../offline/identity-cache.service';
import type { CachedIdentity } from '../offline/identity-store';
import { NetworkStatusService } from '../offline/network-status.service';
import {
  ActivePetService,
  currentMood,
  deviceDay,
  type ActivePet,
} from './active-pet.service';

const ART = {
  kind: 'species',
  species: 'capivara',
  c1: '#123456',
  c2: '#654321',
  material: 'none',
  rarePart: 'none',
  accessory: 'none',
} as const;

const CACHED: ActivePet = {
  art: { ...ART, c1: '#0a0a0a' },
  stage: 'adult',
  nickname: 'Old',
  names: { 'en-US': 'Capybara', 'pt-BR': 'Capivara' },
  mood: 'sleepy',
};

describe('ActivePetService', () => {
  let online: ReturnType<typeof signal<boolean>>;
  let identity: ReturnType<typeof signal<CachedIdentity | null>>;
  let patch: jest.Mock;
  let overview: jest.Mock;

  function setup(cached: ActivePet | null) {
    online = signal(true);
    identity = signal<CachedIdentity | null>({
      userId: 'u1',
      email: 'a@b.test',
      displayName: 'A',
      locale: 'en-US',
      role: 'STUDENT',
      totalXp: 0,
      coins: 0,
      activePet: cached,
      fetchedAt: 0,
    });
    patch = jest.fn(async (p: Partial<CachedIdentity>) => {
      identity.update((i) => (i ? { ...i, ...p } : i));
    });
    overview = jest.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: NetworkStatusService, useValue: { online } },
        { provide: IdentityCacheService, useValue: { identity, patch } },
        { provide: PetsClient, useValue: { overview } },
      ],
    });
    return TestBed.inject(ActivePetService);
  }

  afterEach(() => TestBed.resetTestingModule());

  it('active pet cached and shown offline', async () => {
    const svc = setup(CACHED);
    // Before any fetch: the cached pet.
    expect(svc.pet()).toEqual(CACHED);
    expect(svc.sceneArt()).toEqual(CACHED.art);

    // Online: GET /pets → the active pet + mood, written to the cache.
    overview.mockResolvedValueOnce({
      active: {
        key: 'capivara.base',
        nickname: 'Bolota',
        stage: 'teen',
        art: ART,
        names: { 'en-US': 'Capybara', 'pt-BR': 'Capivara' },
      } as unknown as PetView,
      mood: 'happy',
    } as PetsOverview);
    await svc.refresh();
    const fresh: ActivePet = {
      art: ART,
      stage: 'teen',
      nickname: 'Bolota',
      names: { 'en-US': 'Capybara', 'pt-BR': 'Capivara' },
      mood: 'happy',
      moodDate: deviceDay(),
    };
    expect(svc.pet()).toEqual(fresh);
    expect(patch).toHaveBeenCalledWith({ activePet: fresh });

    // Offline: no request, the cached pet keeps showing.
    online.set(false);
    await svc.refresh();
    expect(overview).toHaveBeenCalledTimes(1);
    expect(svc.pet()).toEqual(fresh);
  });

  it('server unreachable keeps the cached pet', async () => {
    const svc = setup(CACHED);
    overview.mockRejectedValueOnce(new Error('down'));
    await svc.refresh();
    expect(svc.pet()).toEqual(CACHED);
    expect(patch).not.toHaveBeenCalled();
  });

  it('no active pet: null pet, default scene pet', async () => {
    const svc = setup(CACHED);
    overview.mockResolvedValueOnce({ active: null, mood: 'sleepy' });
    await svc.refresh();
    expect(svc.pet()).toBeNull();
    expect(svc.sceneArt()).toBe(DEFAULT_SCENE_PET);
    expect(patch).toHaveBeenCalledWith({ activePet: null });
  });

  it('a cached mood from another day shows as sleepy until refreshed', async () => {
    const yesterday = deviceDay(new Date(Date.now() - 86_400_000));
    const svc = setup({ ...CACHED, mood: 'happy', moodDate: yesterday });
    expect(svc.pet()?.mood).toBe('sleepy');
    // A mood cached before moodDate existed: unknown day → sleepy too.
    identity.update((i) =>
      i ? { ...i, activePet: { ...CACHED, mood: 'happy' } } : i,
    );
    expect(svc.pet()?.mood).toBe('sleepy');
    // Today's mood stands.
    identity.update((i) =>
      i
        ? {
            ...i,
            activePet: { ...CACHED, mood: 'happy', moodDate: deviceDay() },
          }
        : i,
    );
    expect(svc.pet()?.mood).toBe('happy');
    expect(
      currentMood({ mood: 'happy', moodDate: '2026-11-30' }, '2026-12-01'),
    ).toBe('sleepy');
    expect(currentMood({}, '2026-12-01')).toBeUndefined();
  });

  it('concurrent callers share one GET /pets; overview() reuses a fresh result', async () => {
    const svc = setup(null);
    const o = { active: null, mood: 'happy' } as unknown as PetsOverview;
    let resolve!: (v: unknown) => void;
    overview.mockReturnValueOnce(new Promise((r) => (resolve = r)));
    const a = svc.refresh();
    const b = svc.overview();
    resolve(o);
    expect(await a).toBe(o);
    expect(await b).toBe(o);
    expect(overview).toHaveBeenCalledTimes(1);
    // Within the reuse window: no new request.
    expect(await svc.overview()).toBe(o);
    expect(svc.lastOverview()).toBe(o);
    expect(overview).toHaveBeenCalledTimes(1);
    // A zero max age (or refresh()) asks again.
    overview.mockResolvedValueOnce(o);
    await svc.overview(0);
    expect(overview).toHaveBeenCalledTimes(2);
    // Another user: nothing cached for them.
    identity.update((i) => (i ? { ...i, userId: 'u2' } : i));
    expect(svc.lastOverview()).toBeNull();
  });

  it('keeps a response when the stored identity loads during the request', async () => {
    const svc = setup(null);
    const loaded = identity();
    identity.set(null); // a reload: the bundle is still being read
    let answer: (o: PetsOverview) => void = () => undefined;
    overview.mockReturnValue(
      new Promise<PetsOverview>((resolve) => (answer = resolve)),
    );
    const refreshed = svc.refresh();
    identity.set(loaded);
    const o = { active: null, mood: 'happy' } as unknown as PetsOverview;
    answer(o);
    expect(await refreshed).toBe(o);
    expect(svc.lastOverview()).toBe(o);
  });

  it('ignores a response that lands after the user changed', async () => {
    const svc = setup(null);
    let resolve!: (o: unknown) => void;
    overview.mockReturnValueOnce(new Promise((r) => (resolve = r)));
    const pending = svc.refresh();
    identity.update((i) => (i ? { ...i, userId: 'u2' } : i));
    resolve({ active: null, mood: 'happy' });
    await pending;
    expect(patch).not.toHaveBeenCalled();
  });
});
