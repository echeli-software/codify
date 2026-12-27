import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
  Router,
} from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import {
  BillingClient,
  GamificationClient,
  IdentityClient,
  ItemsClient,
  type ShopItem,
} from '@codify/api-client';
import { RewardOrchestrator, SoundService } from '@codify/gamification-engine';
import { AuthService } from '@codify/auth';
import { PET_CATALOG, defaultIdentityColor, petEntry } from '@codify/domain';
import { I18nService, provideI18n } from '@codify/i18n';
import { NetworkStatusService } from '../offline/network-status.service';
import { DownloadService } from '../offline/download.service';
import { OfflineSyncService } from '../offline/offline-sync.service';
import { MutationTracker } from '../platform/mutation-tracker';
import { CapabilityService } from '../platform/capability.service';
import { AppToastService } from '../platform/app-toast.service';
import { TelemetryService } from '../telemetry/telemetry.service';
import { ActivePetService } from '../pets/active-pet.service';
import { IdentityCacheService } from '../offline/identity-cache.service';
import { ShopPage, shopRank } from './shop.page';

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
    thumbnailAssetId: null,
    isActive: true,
    owned: false,
    canBuy: true,
    reason: 'ok',
    ...over,
  };
}

const builtIn = PET_CATALOG.find((e) => e.art.accessory !== 'none');
const bare = petEntry('capivara.base');

const flush = async () => {
  for (let i = 0; i < 4; i++) await new Promise((r) => setTimeout(r, 0));
};

async function mount(
  items: ShopItem[],
  pet: 'none' | 'builtin' | 'bare' = 'bare',
  opts: {
    bundle?: Record<string, unknown> | null;
    meColor?: string | null;
    coins?: number;
    goal?: string;
  } = {},
) {
  const itemsClient = {
    shop: jest.fn().mockResolvedValue(items),
    setGoal: jest.fn().mockResolvedValue({}),
    clearGoal: jest.fn().mockResolvedValue(undefined),
    purchase: jest.fn().mockResolvedValue({ coins: 0, equipped: false }),
  };
  const me = {
    displayName: 'Ana',
    pet: null,
    equipped: {
      FRAME: {
        itemId: 'f1',
        slug: 'f1',
        name: 'Stars',
        slot: 'FRAME',
        rarity: 'COMMON',
        spriteAssetId: 'frame:stars',
        spriteUrl: null,
      },
    },
    color: opts.meColor === undefined ? 'c06' : opts.meColor,
  };
  const identityClient = {
    get: jest.fn().mockResolvedValue(me),
    equip: jest
      .fn()
      .mockImplementation(async (slot: string, itemId: string) => ({
        ...me,
        equipped: {
          ...me.equipped,
          [slot]: { itemId, spriteAssetId: 'habitat:sky' },
        },
      })),
  };
  const identityCache = {
    identity: signal(
      opts.bundle === undefined
        ? { userId: 'u1', serverUserId: 's1', displayName: 'Ana' }
        : opts.bundle,
    ),
    applyLook: jest.fn().mockResolvedValue(undefined),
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
      { provide: IdentityClient, useValue: identityClient },
      { provide: IdentityCacheService, useValue: identityCache },
      {
        provide: AuthService,
        useValue: { user: signal({ id: 'u1', displayName: 'Ana' }) },
      },
      {
        provide: GamificationClient,
        useValue: {
          summary: jest.fn().mockResolvedValue({
            coins: opts.coins ?? 500,
            level: 5,
            savingsGoal: opts.goal ? { itemId: opts.goal } : null,
          }),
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
  TestBed.inject(I18nService).setLocale('en-US');
  const fixture = TestBed.createComponent(ShopPage);
  fixture.detectChanges();
  for (let i = 0; i < 4; i++) await new Promise((r) => setTimeout(r, 0));
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const page = fixture.componentInstance as any;
  return { fixture, el, page, itemsClient, identityClient, identityCache };
}

const text = (el: Element | null | undefined) =>
  el?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

/** The tiles the shop grids render (virtual scroll renders what fits). */
const notes = (el: HTMLElement) =>
  Array.from(el.querySelectorAll('.cdf-shop__note')).map((n) => text(n));

describe('ShopPage', () => {
  it('a failed load shows an error state with retry, not "nothing here"', async () => {
    const { fixture, el, itemsClient } = await mount([]);
    expect(el.querySelector('[data-testid="shop-error"]')).toBeNull();
    (itemsClient.shop as jest.Mock).mockRejectedValueOnce({ status: 429 });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (fixture.componentInstance as any).retry();
    for (let i = 0; i < 4; i++) await new Promise((r) => setTimeout(r, 0));
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="shop-error"]')).not.toBeNull();
    expect(el.querySelector('cdf-empty-state')).toBeNull();
  });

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

  it('try-on is my own card portrait with the selected habitat swapped in', async () => {
    const { el, page, fixture } = await mount([shopItem()]);
    page.open({ id: 'i1' });
    fixture.detectChanges();
    const portrait = el.ownerDocument.querySelector(
      '[data-testid="try-on-portrait"]',
    );
    expect(portrait?.getAttribute('data-variant')).toBe('card');
    const id = page.preview();
    expect(id?.background?.spriteAssetId).toBe('habitat:sky');
    // What I already wear stays on.
    expect(id?.frame?.spriteAssetId).toBe('frame:stars');
    expect(id?.color).toBe('c06');
  });

  it('try-on colour resolves against the server id, else the auth id (never "")', async () => {
    let { page } = await mount([shopItem()], 'bare', { meColor: null });
    expect(page.preview()?.color).toBe(defaultIdentityColor('s1'));
    TestBed.resetTestingModule();
    ({ page } = await mount([shopItem()], 'bare', {
      bundle: null,
      meColor: null,
    }));
    expect(page.preview()?.color).toBe(defaultIdentityColor('u1'));
    expect(page.preview()?.color).not.toBe(defaultIdentityColor(''));
  });

  it('links to /pets, never /avatar', async () => {
    const { el } = await mount([shopItem()]);
    const link = el.querySelector('a.sh__link');
    expect(link?.getAttribute('href')).toBe('/pets');
    expect(el.querySelector('a[href="/avatar"]')).toBeNull();
  });

  it('wearing an owned habitat equips through the identity API', async () => {
    const { page, identityClient, identityCache } = await mount([
      shopItem({ owned: true }),
    ]);
    await page.equip(shopItem({ owned: true }));
    expect(identityClient.equip).toHaveBeenCalledWith('BACKGROUND', 'i1');
    expect(identityCache.applyLook).toHaveBeenCalled();
  });

  it('a pet accessory is never equipped from the shop: it goes to Meus pets', async () => {
    const acc = shopItem({
      owned: true,
      slot: 'PET_ACCESSORY',
      categorySlug: 'pet-accessories',
      spriteAssetId: 'petacc:laco',
    });
    const { page, identityClient } = await mount([acc]);
    const router = TestBed.inject(Router);
    const nav = jest.spyOn(router, 'navigate').mockResolvedValue(true);
    await page.equip(acc);
    expect(identityClient.equip).not.toHaveBeenCalled();
    expect(nav).toHaveBeenCalledWith(['/pets']);
  });

  it('only offers the 4 pet-identity slot filters', async () => {
    const { page } = await mount([shopItem()]);
    expect(page.slotFilters).toEqual([
      null,
      'PET_ACCESSORY',
      'BACKGROUND',
      'FRAME',
      'EMOTE',
    ]);
  });
});

describe('shopRank', () => {
  it('puts buyable items first and owned ones last', () => {
    const items = [
      { id: 'locked', owned: false, canBuy: false },
      { id: 'owned', owned: true, canBuy: false },
      { id: 'buyable', owned: false, canBuy: true },
    ];
    const order = [...items]
      .sort((a, b) => shopRank(a) - shopRank(b))
      .map((i) => i.id);
    expect(order).toEqual(['buyable', 'locked', 'owned']);
  });
});

describe('ShopPage savings goal', () => {
  const short = { canBuy: false, reason: 'insufficient_coins' };
  const forest = shopItem({
    id: 'f',
    name: 'Forest',
    costCoins: 250,
    ...short,
  });
  const btn = () =>
    document.querySelector<HTMLElement>('[data-testid=save-for] ion-button');

  it('puts the three cheapest an owner of enough coins could buy first', async () => {
    const { el, page, fixture } = await mount([
      shopItem({
        id: 'l',
        name: 'Level',
        canBuy: false,
        reason: 'level_locked',
      }),
      shopItem({
        id: 'p',
        name: 'Prem',
        canBuy: false,
        reason: 'premium_required',
      }),
      shopItem({
        id: 'o',
        name: 'Owned',
        owned: true,
        canBuy: false,
        reason: 'owned',
      }),
      shopItem({ id: 'd', name: 'Dear', costCoins: 900, ...short }),
      shopItem({ id: 'm', name: 'Mid', costCoins: 400, ...short }),
      forest,
      shopItem({ id: 'c', name: 'Cheap', costCoins: 50 }),
    ]);
    const names = () =>
      [...el.querySelectorAll('[data-testid=within-reach] li span')]
        .map((n) => text(n))
        .filter((t) => /[a-z]/i.test(t));
    expect(names()).toEqual(['Cheap', 'Forest', 'Mid']);
    page.limitedOnly.set(true);
    fixture.detectChanges();
    expect(names()).toEqual([]);
  });

  it('saves for an item from its sheet, shows how far, and stops', async () => {
    const { page, fixture, itemsClient } = await mount([forest], 'bare', {
      coins: 75,
    });
    page.show(forest);
    fixture.detectChanges();
    expect(text(btn())).toBe('Save for this');
    expect(document.querySelector('[data-testid=sheet-goal]')).toBeNull();
    // Buying and wearing it now is not on offer.
    expect(document.querySelector('[data-testid=buy-equip-btn]')).toBeNull();
    await page.toggleGoal(forest);
    fixture.detectChanges();
    expect(itemsClient.setGoal).toHaveBeenCalledWith('f');
    expect(text(document.querySelector('[data-testid=savings-count]'))).toBe(
      '75 of 250 coins',
    );
    expect(text(btn())).toBe('Stop saving for this');
    await page.toggleGoal(forest);
    expect(itemsClient.clearGoal).toHaveBeenCalledWith('f');
    expect(page.goalId()).toBeNull();
  });

  it('is offered only when coins are all that is missing', async () => {
    const { page } = await mount([]);
    for (const reason of ['ok', 'level_locked', 'premium_required'])
      expect(page.canSave(shopItem({ canBuy: reason === 'ok', reason }))).toBe(
        false,
      );
    expect(page.canSave(forest)).toBe(true);
  });

  it('a goal in reach can still be dropped, and buying it ends it', async () => {
    const it = shopItem({ id: 'f', costCoins: 250 });
    const { page } = await mount([it], 'bare', { goal: 'f' });
    expect(page.goalId()).toBe('f');
    expect(page.canSave(it)).toBe(true);
    await page.buy(it, false);
    expect(page.goalId()).toBeNull();
  });

  it('a link from Today opens the item once, past old filters', async () => {
    const { page, itemsClient } = await mount([shopItem({ id: 'x' })]);
    const router = TestBed.inject(Router);
    const nav = jest.spyOn(router, 'navigate').mockResolvedValue(true);
    jest.spyOn(router, 'url', 'get').mockReturnValue('/shop?item=f');
    page.slot.set('FRAME');
    // The filtered load has no Forest; the one without filters does.
    itemsClient.shop.mockImplementation(async (q: { slot?: string }) =>
      q.slot ? [] : [forest],
    );
    page.ionViewWillEnter();
    await flush();
    expect(page.slot()).toBeNull();
    expect(page.selected()?.id).toBe('f');
    expect(page.sheetOpen()).toBe(true);
    expect(nav).toHaveBeenCalledWith(['/shop'], { replaceUrl: true });
  });

  it('the link asks for fresh coins, and the open sheet follows them', async () => {
    const { page, fixture, itemsClient } = await mount([forest], 'bare', {
      goal: 'f',
      coins: 75,
    });
    jest.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    jest
      .spyOn(TestBed.inject(Router), 'url', 'get')
      .mockReturnValue('/shop?item=f');
    page.show(forest); // open on what was loaded before
    itemsClient.shop.mockResolvedValue([
      { ...forest, canBuy: true, reason: 'ok' },
    ]);
    page.ionViewWillEnter();
    await flush();
    fixture.detectChanges();
    expect(page.selected().canBuy).toBe(true);
    expect(document.querySelector('[data-testid=buy-equip-btn]')).toBeTruthy();
  });

  it('does not use up the link while the shop is out of reach', async () => {
    const { page } = await mount([forest]);
    const nav = jest
      .spyOn(TestBed.inject(Router), 'navigate')
      .mockResolvedValue(true);
    jest
      .spyOn(TestBed.inject(Router), 'url', 'get')
      .mockReturnValue('/shop?item=f');
    page.caps.available = () => () => false;
    page.ionViewWillEnter();
    await flush();
    expect(page.sheetOpen()).toBe(false);
    expect(nav).not.toHaveBeenCalled();
  });

  it('a refresh that started before a pin does not undo it', async () => {
    const { page } = await mount([forest], 'bare', { coins: 75 });
    const loading = page.load();
    await page.toggleGoal(forest);
    TestBed.inject(MutationTracker).bump(); // the interceptor's part
    await loading;
    expect(page.goalId()).toBe('f');
  });
});
