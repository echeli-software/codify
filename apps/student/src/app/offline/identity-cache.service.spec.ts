import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import {
  BillingClient,
  GamificationClient,
  IdentityClient,
  ItemsClient,
  MeClient,
} from '@codify/api-client';
import { AuthService } from '@codify/auth';
import {
  AssetCacheService,
  PERSISTENT_ASSET_CACHE,
  RETIRED_ASSET_CACHES,
} from './asset-cache.service';
import { IdentityCacheService } from './identity-cache.service';
import { IdentityStore } from './identity-store';
import { NativeSpriteStore } from './native-image-store.service';
import { NetworkStatusService } from './network-status.service';

const HAT = 'https://cdn.test/sprites/hat.png';
const PET = 'https://cdn.test/sprites/pet.webp';
const DEV = '/api/assets/dev/local.png';
const FRAME = 'https://cdn.test/sprites/frame.png';
/** The Clerk `imageUrl` (auth.service.ts) — must never be read or cached. */
const PROVIDER_PHOTO = 'https://img.clerk.test/p.png';

const flush = () => new Promise((r) => setTimeout(r, 0));

const me = (patch: Record<string, unknown> = {}) => ({
  displayName: 'A',
  pet: null,
  equipped: {},
  color: null,
  ...patch,
});

describe('IdentityCacheService — native sprites', () => {
  let sprites: {
    supported: boolean;
    store: jest.Mock;
    retainOnly: jest.Mock;
    clear: jest.Mock;
  };
  let inventory: jest.Mock;

  function setup(native: boolean) {
    sprites = {
      supported: native,
      store: jest.fn().mockResolvedValue({ cached: [], bytes: 0, failed: [] }),
      retainOnly: jest.fn().mockResolvedValue(undefined),
      clear: jest.fn().mockResolvedValue(undefined),
    };
    inventory = jest.fn().mockResolvedValue([
      {
        equipped: true,
        item: {
          id: 'i1',
          slug: 'hat',
          name: 'Hat',
          slot: 'HAT',
          rarity: 'COMMON',
          spriteAssetId: 'a1',
          spriteUrl: HAT,
        },
      },
      {
        equipped: false,
        item: {
          id: 'i2',
          slug: 'pet',
          name: 'Pet',
          slot: 'GLASSES',
          rarity: 'RARE',
          spriteAssetId: 'a2',
          spriteUrl: PET,
        },
      },
      {
        equipped: false,
        item: {
          id: 'i3',
          slug: 'dev',
          name: 'Dev',
          slot: 'TOP',
          rarity: 'COMMON',
          spriteAssetId: 'a3',
          spriteUrl: DEV,
        },
      },
    ]);
    TestBed.configureTestingModule({
      providers: [
        {
          provide: MeClient,
          useValue: {
            me: jest.fn().mockResolvedValue({
              id: 'u1',
              email: 'a@b.test',
              displayName: 'A',
              locale: 'pt-BR',
              role: 'STUDENT',
              totalXp: 0,
              coins: 0,
            }),
          },
        },
        {
          provide: GamificationClient,
          useValue: {
            summary: jest.fn().mockRejectedValue(new Error('x')),
            badges: jest.fn().mockResolvedValue([]),
          },
        },
        {
          provide: IdentityClient,
          useValue: {
            get: jest.fn().mockResolvedValue({
              displayName: 'A',
              pet: null,
              equipped: {
                FRAME: { itemId: 'i1', spriteAssetId: 'a1', spriteUrl: HAT },
                EMOTE: { itemId: 'i9', spriteAssetId: 'trick:spin' },
              },
              color: null,
            }),
          },
        },
        { provide: ItemsClient, useValue: { inventory } },
        {
          provide: BillingClient,
          useValue: {
            mySubscription: jest.fn().mockRejectedValue(new Error()),
          },
        },
        {
          provide: AuthService,
          useValue: {
            user: signal({ id: 'u1', avatarUrl: PROVIDER_PHOTO }),
          },
        },
        { provide: NetworkStatusService, useValue: { online: signal(true) } },
        {
          provide: AssetCacheService,
          useValue: {
            assetUrl: (r: string | null) => r,
            cacheUrls: jest.fn().mockResolvedValue(undefined),
            clear: jest.fn().mockResolvedValue(undefined),
          },
        },
        { provide: NativeSpriteStore, useValue: sprites },
      ],
    });
    return TestBed.inject(IdentityCacheService);
  }

  afterEach(() => {
    jest.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('stores equipped + owned uploaded sprites natively and prunes stale ones', async () => {
    const svc = setup(true);
    await svc.prime();
    await flush();
    expect(sprites.store).toHaveBeenCalledWith([HAT, PET]);
    expect(sprites.retainOnly).toHaveBeenCalledWith([HAT, PET]);
  });

  it('does not prune when the inventory failed to load', async () => {
    const svc = setup(true);
    inventory.mockRejectedValueOnce(new Error('offline'));
    await svc.prime();
    await flush();
    expect(sprites.store).toHaveBeenCalledWith([HAT]);
    expect(sprites.retainOnly).not.toHaveBeenCalled();
  });

  it('caches the active pet from GET /me/identity and keeps it when that fails', async () => {
    const svc = setup(false);
    const items = TestBed.inject(IdentityClient) as unknown as {
      get: jest.Mock;
    };
    const activePet = {
      art: { kind: 'species', species: 'capivara', c1: '#b5835a' },
      stage: 'teen',
      nickname: 'Bolota',
      names: { 'en-US': 'Capybara', 'pt-BR': 'Capivara' },
    };
    items.get.mockResolvedValueOnce(me({ pet: activePet }));
    await svc.prime();
    expect(svc.identity()?.activePet).toEqual(activePet);
    // GET /me/identity fails next time: the stored bundle's pet stays.
    const stored = svc.identity();
    jest.spyOn(IdentityStore, 'get').mockResolvedValue(stored);
    items.get.mockRejectedValueOnce(new Error('offline'));
    await svc.prime();
    expect(svc.identity()?.activePet).toEqual(activePet);
  });

  it('prime keeps a pet mood that refresh() wrote while it was in flight', async () => {
    const svc = setup(false);
    const items = TestBed.inject(IdentityClient) as unknown as {
      get: jest.Mock;
    };
    const activePet = {
      art: { kind: 'species', species: 'capivara', c1: '#b5835a' },
      stage: 'teen',
      nickname: null,
      names: { 'en-US': 'Capybara', 'pt-BR': 'Capivara' },
    };
    items.get.mockResolvedValue(me({ pet: activePet }));
    await svc.prime();
    jest.spyOn(IdentityStore, 'get').mockResolvedValue(svc.identity());
    let release!: () => void;
    items.get.mockReturnValueOnce(
      new Promise((r) => (release = () => r(me({ pet: activePet })))),
    );
    const pending = svc.prime();
    await flush();
    // GET /pets lands first and records today's mood.
    await svc.patch({ activePet: { ...activePet, mood: 'happy' } as never });
    release();
    await pending;
    expect(svc.identity()?.activePet?.mood).toBe('happy');
  });

  it('leaves the web path alone, and clears the native copy on sign-out', async () => {
    const svc = setup(false);
    await svc.prime();
    await flush();
    expect(sprites.store).not.toHaveBeenCalled();
    await svc.clear();
    expect(sprites.clear).toHaveBeenCalled();
  });
  it('prime reads /me/identity and stores look + colour, no avatarUrl', async () => {
    const svc = setup(false);
    const client = TestBed.inject(IdentityClient) as unknown as {
      get: jest.Mock;
    };
    client.get.mockResolvedValueOnce(
      me({
        color: 'c07',
        equipped: {
          FRAME: {
            itemId: 'f1',
            slug: 'frame-stars',
            name: 'Stars',
            slot: 'FRAME',
            rarity: 'RARE',
            spriteAssetId: 'frame:stars',
            spriteUrl: null,
          },
          BACKGROUND: {
            itemId: 'b1',
            spriteAssetId: 'a9',
            spriteUrl: FRAME,
          },
        },
      }),
    );
    const set = jest.spyOn(IdentityStore, 'set');
    await svc.prime();
    const b = svc.identity();
    expect(client.get).toHaveBeenCalled();
    expect(b?.look).toEqual({
      color: 'c07',
      equipped: {
        FRAME: { itemId: 'f1', spriteAssetId: 'frame:stars', spriteUrl: null },
        BACKGROUND: { itemId: 'b1', spriteAssetId: 'a9', spriteUrl: FRAME },
        EMOTE: undefined,
      },
    });
    expect(b).not.toHaveProperty('avatarUrl');
    expect(b).not.toHaveProperty('avatar');
    expect(set).toHaveBeenCalledWith(expect.objectContaining({ look: b?.look }));
  });

  it('applyLook patches the cached look after an identity write', async () => {
    const svc = setup(false);
    await svc.prime();
    await svc.applyLook(
      me({
        color: 'c02',
        equipped: { EMOTE: { itemId: 't1', spriteAssetId: 'trick:dance' } },
      }) as never,
    );
    expect(svc.identity()?.look?.color).toBe('c02');
    expect(svc.identity()?.look?.equipped.EMOTE?.spriteAssetId).toBe(
      'trick:dance',
    );
  });

  it('never requests the provider photo', async () => {
    const svc = setup(true);
    const set = jest.spyOn(IdentityStore, 'set');
    await svc.prime();
    await flush();
    const assets = TestBed.inject(AssetCacheService) as unknown as {
      cacheUrls: jest.Mock;
    };
    const seen = JSON.stringify([
      assets.cacheUrls.mock.calls,
      sprites.store.mock.calls,
      set.mock.calls,
      svc.identity(),
    ]);
    expect(seen).not.toContain(PROVIDER_PHOTO);
  });

  it('prime deletes the pre-v2 asset cache that held the provider photo', async () => {
    localStorage.setItem('codify.rc.u1.avatar', '{"value":{},"savedAt":0}');
    const svc = setup(true);
    await svc.prime();
    await flush();
    const assets = TestBed.inject(AssetCacheService) as unknown as {
      clear: jest.Mock;
      cacheUrls: jest.Mock;
    };
    expect(RETIRED_ASSET_CACHES).toEqual(['codify-assets-v1']);
    expect(PERSISTENT_ASSET_CACHE).toBe('codify-assets-v2');
    expect(assets.clear).toHaveBeenCalledWith('codify-assets-v1');
    // Today's old GET /avatar response copy goes too.
    expect(localStorage.getItem('codify.rc.u1.avatar')).toBeNull();
    // The next prime refills only the new cache.
    for (const [, name] of assets.cacheUrls.mock.calls)
      expect(name).toBe('codify-assets-v2');
  });
});
