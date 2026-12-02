import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
} from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import {
  BillingClient,
  GamificationClient,
  ItemsClient,
  type ShopItem,
} from '@codify/api-client';
import { RewardOrchestrator, SoundService } from '@codify/gamification-engine';
import { PET_CATALOG, petEntry } from '@codify/domain';
import { I18nService, provideI18n } from '@codify/i18n';
import { NetworkStatusService } from '../offline/network-status.service';
import { DownloadService } from '../offline/download.service';
import { OfflineSyncService } from '../offline/offline-sync.service';
import { CapabilityService } from '../platform/capability.service';
import { AppToastService } from '../platform/app-toast.service';
import { TelemetryService } from '../telemetry/telemetry.service';
import { ActivePetService } from '../pets/active-pet.service';
import { ShopPage } from './shop.page';

function shopItem(over: Partial<ShopItem> = {}): ShopItem {
  return {
    id: 'i1',
    slug: 'i1',
    name: 'Item',
    description: null,
    slot: 'BACKGROUND',
    categorySlug: 'habitats',
    rarity: 'COMMON',
    costCoins: 100,
    requiredLevel: 1,
    isPremiumOnly: false,
    isLimitedDrop: false,
    dropStartsAt: null,
    dropEndsAt: null,
    availableUntil: null,
    returnsYearly: false,
    spriteAssetId: 'habitat:sky',
    isActive: true,
    owned: false,
    canBuy: true,
    reason: 'ok',
    ...over,
  };
}

const builtIn = PET_CATALOG.find((e) => e.art.accessory !== 'none');
const bare = petEntry('capivara.base');

async function mount(
  items: ShopItem[],
  pet: 'none' | 'builtin' | 'bare' = 'bare',
) {
  const itemsClient = {
    shop: jest.fn().mockResolvedValue(items),
    avatar: jest.fn().mockResolvedValue({ config: null, equipped: {} }),
  };
  const entry = pet === 'builtin' ? builtIn : bare;
  await TestBed.configureTestingModule({
    imports: [ShopPage],
    providers: [
      provideRouter([]),
      provideIonicAngular(),
      provideI18n(),
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { queryParamMap: convertToParamMap({}) } },
      },
      { provide: ItemsClient, useValue: itemsClient },
      {
        provide: GamificationClient,
        useValue: {
          summary: jest.fn().mockResolvedValue({ coins: 500, level: 5 }),
        },
      },
      {
        provide: BillingClient,
        useValue: {
          mySubscription: jest.fn().mockResolvedValue({ activePlanIds: [] }),
        },
      },
      {
        provide: ActivePetService,
        useValue: {
          pet: signal(
            pet === 'none' || !entry
              ? null
              : {
                  art: entry.art,
                  stage: 'baby',
                  nickname: null,
                  names: entry.names,
                },
          ),
        },
      },
      { provide: OfflineSyncService, useValue: { flush: jest.fn() } },
      {
        provide: DownloadService,
        useValue: {
          downloads: signal([]),
          hydrate: jest.fn().mockResolvedValue(undefined),
        },
      },
      {
        provide: CapabilityService,
        useValue: { available: () => () => true },
      },
      { provide: RewardOrchestrator, useValue: { reconcile: jest.fn() } },
      { provide: SoundService, useValue: { playCue: jest.fn() } },
      { provide: NetworkStatusService, useValue: { online: signal(true) } },
      {
        provide: AppToastService,
        useValue: { show: jest.fn(), error: jest.fn() },
      },
      { provide: TelemetryService, useValue: { track: jest.fn() } },
    ],
  }).compileComponents();
  await TestBed.inject(I18nService).use?.('en-US');
  const fixture = TestBed.createComponent(ShopPage);
  fixture.detectChanges();
  for (let i = 0; i < 4; i++) await new Promise((r) => setTimeout(r, 0));
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const page = fixture.componentInstance as any;
  return { fixture, el, page };
}

const text = (el: Element | null | undefined) =>
  el?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

/** The tiles the shop grids render (virtual scroll renders what fits). */
const notes = (el: HTMLElement) =>
  [...el.querySelectorAll('.cdf-shop__note')].map((n) => text(n));

describe('ShopPage', () => {
  it('formats the last inclusive day in UTC whatever the viewer timezone', async () => {
    const spy = jest.spyOn(Intl, 'DateTimeFormat');
    try {
      const { page } = await mount([
        shopItem({
          isLimitedDrop: true,
          dropEndsAt: '2027-01-01T00:00:00.000Z',
          availableUntil: '2027-01-01T00:00:00.000Z',
        }),
      ]);
      expect(page.limitedUi()[0].note).toBe('Available until Dec 31.');
      expect(spy).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ timeZone: 'UTC' }),
      );
    } finally {
      spy.mockRestore();
    }
  });

  it('limited strip shows a plain date and no countdown element', async () => {
    const { el, page } = await mount([
      shopItem({
        isLimitedDrop: true,
        dropEndsAt: '2027-01-01T00:00:00.000Z',
        availableUntil: '2027-01-01T00:00:00.000Z',
      }),
    ]);
    const limited = el.querySelector('[data-testid="limited-section"]');
    expect(limited).not.toBeNull();
    expect(el.querySelector('[data-testid="limited-countdown"]')).toBeNull();
    expect(text(limited)).not.toMatch(/ends in|termina em/i);
    expect(page.limitedUi()[0].note).toBe('Available until Dec 31.');
  });

  it('seasonal card says it returns next year', async () => {
    const { page } = await mount([
      shopItem({
        isLimitedDrop: true,
        returnsYearly: true,
        availableUntil: '2027-01-07T00:00:00.000Z',
        dropEndsAt: '2027-01-07T00:00:00.000Z',
      }),
    ]);
    expect(page.limitedUi()[0].note).toBe(
      'Available until Jan 6. Returns next year.',
    );
  });

  it('accessory card shows fits 164; buy sheet warns when the active pet has a built-in accessory', async () => {
    const acc = shopItem({
      id: 'a1',
      slot: 'PET_ACCESSORY',
      spriteAssetId: 'petacc:bow',
      categorySlug: 'pet-accessories',
    });
    const free = await mount([acc], 'bare');
    expect(free.page.regularUi()[0].note).toBe(
      'Fits 164 of your 200 possible pets',
    );
    free.page.open(free.page.regularUi()[0]);
    free.fixture.detectChanges();
    expect(document.querySelector('[data-testid="cant-wear"]')).toBeNull();

    free.fixture.destroy();
    TestBed.resetTestingModule();
    const worn = await mount([acc], 'builtin');
    worn.page.open(worn.page.regularUi()[0]);
    worn.fixture.detectChanges();
    expect(text(document.querySelector('[data-testid="cant-wear"]'))).toContain(
      "can't wear this one",
    );
  });

  it('a locked premium card says "Premium" and nothing more', async () => {
    const { el, page } = await mount([
      shopItem({
        isPremiumOnly: true,
        canBuy: false,
        reason: 'premium_required',
        isLimitedDrop: true,
        returnsYearly: true,
        availableUntil: '2027-01-07T00:00:00.000Z',
        dropEndsAt: '2027-01-07T00:00:00.000Z',
      }),
    ]);
    const tile = el.querySelector('.cdf-shop__tile[data-state="premium"]');
    expect(tile).not.toBeNull();
    expect(text(tile?.querySelector('.cdf-shop__status'))).toBe('Premium');
    expect(tile?.querySelector('.cdf-shop__note')).toBeNull();
    expect(tile?.querySelector('cdf-app-button')).toBeNull();
    expect(notes(el)).toEqual([]);
    expect(page.limitedUi()).toHaveLength(1);
  });
});
