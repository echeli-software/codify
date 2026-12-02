import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideI18n } from '@codify/i18n';
import { AuthService } from '@codify/auth';
import { PET_SHOP_ACCESSORY_KEYS } from '@codify/domain';
import { ConfirmDialogService, ToastService } from '@codify/ui-bootstrap';
import { AdminCatalogClient, ItemsClient } from '@codify/api-client';
import {
  ItemsPage,
  parseSpriteRef,
  partGroupsForSlot,
  reconcileSpriteForSlot,
  spriteModesForSlot,
  spriteErrorKey,
  spriteRefOf,
} from './items.page';

describe('items page part sprites', () => {
  it('part mode lists only keys for the selected slot', () => {
    const groups = partGroupsForSlot('HAT');
    const keys = groups.flatMap((g) => g.keys);
    expect(keys).toContain('hat.wizard');
    expect(keys.every((k) => k.startsWith('hat.'))).toBe(true);
    expect(groups.map((g) => g.collection)).toContain('medieval');
    expect(partGroupsForSlot('PET_ACCESSORY')).toEqual([]);
  });

  it('switching slot clears an incompatible part key', () => {
    const f = {
      slot: 'TOP' as const,
      spriteMode: 'part' as const,
      part: 'hat.wizard',
    };
    reconcileSpriteForSlot(f);
    expect(f.part).toBe('');
    const ok = {
      slot: 'HAT' as const,
      spriteMode: 'part' as const,
      part: 'hat.wizard',
    };
    reconcileSpriteForSlot(ok);
    expect(ok.part).toBe('hat.wizard');
    const e = { slot: 'HAT' as const, spriteMode: 'emoji' as const, part: '' };
    reconcileSpriteForSlot(e);
    expect(e.spriteMode).toBe('asset');
  });

  it('save blocked with spriteSlot error for color: on HAT', () => {
    expect(spriteErrorKey('color:#fff', 'HAT')).toBe(
      'admin.items.errors.spriteSlot',
    );
    expect(spriteErrorKey('part:hat.wizard', 'TOP')).toBe(
      'admin.items.errors.spriteSlot',
    );
    expect(spriteErrorKey('part:hat.wizard', 'HAT')).toBeNull();
    expect(spriteErrorKey('', 'HAT')).toBe('admin.items.spriteRequired');
  });

  it('offers emoji/color only where valid and round-trips part refs', () => {
    expect(spriteModesForSlot('HAT')).toEqual(['asset', 'part']);
    expect(spriteModesForSlot('PET_ACCESSORY')).toEqual(['petacc']);
    expect(spriteModesForSlot('FRAME')).toEqual(['asset', 'color']);
    const p = parseSpriteRef('part:hat.wizard');
    expect(p).toMatchObject({ mode: 'part', part: 'hat.wizard' });
    expect(
      spriteRefOf({
        spriteMode: 'part',
        part: 'hat.wizard',
        petacc: '',
        sprite: null,
        emoji: '',
        color: '',
      }),
    ).toBe('part:hat.wizard');
  });
});

describe('items page pet accessory sprites', () => {
  it('PET_ACCESSORY uses the petacc mode and round-trips petacc refs', () => {
    expect(parseSpriteRef('petacc:laco')).toMatchObject({
      mode: 'petacc',
      petacc: 'laco',
    });
    const f = {
      spriteMode: 'petacc' as const,
      petacc: 'coroa',
      part: '',
      sprite: null,
      emoji: '',
      color: '',
    };
    expect(spriteRefOf(f)).toBe('petacc:coroa');
    expect(spriteRefOf({ ...f, petacc: '' })).toBe('');
    expect(spriteErrorKey('petacc:coroa', 'PET_ACCESSORY')).toBeNull();
    expect(spriteErrorKey('petacc:coroa', 'HAT')).toBe(
      'admin.items.errors.spriteSlot',
    );
    expect(spriteErrorKey('', 'PET_ACCESSORY')).toBe(
      'admin.items.spriteRequired',
    );
  });

  it('switching to PET_ACCESSORY moves to petacc mode, and back off it', () => {
    const f = {
      slot: 'PET_ACCESSORY' as const,
      spriteMode: 'part' as 'part' | 'petacc' | 'asset',
      part: 'hat.wizard',
    };
    reconcileSpriteForSlot(f);
    expect(f).toMatchObject({ spriteMode: 'petacc', part: '' });
    const back = { ...f, slot: 'HAT' as const };
    reconcileSpriteForSlot(back);
    expect(back.spriteMode).toBe('asset');
  });
});

describe('ItemsPage wiring', () => {
  async function setup(rows: unknown[] = []) {
    const createItem = jest.fn();
    await TestBed.configureTestingModule({
      imports: [ItemsPage],
      providers: [
        provideRouter([]),
        provideI18n(),
        {
          provide: AdminCatalogClient,
          useValue: {
            listShopItems: jest.fn(async () => rows),
            listShopCategories: jest.fn(async () => [
              { slug: 'hats', name: 'Hats' },
            ]),
          },
        },
        {
          provide: ItemsClient,
          useValue: { createItem, updateItem: jest.fn() },
        },
        { provide: AuthService, useValue: { hasAnyRole: () => true } },
        { provide: ConfirmDialogService, useValue: { open: jest.fn() } },
        {
          provide: ToastService,
          useValue: { success: jest.fn(), error: jest.fn() },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(ItemsPage);
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r, 0));
    fixture.detectChanges();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const page = fixture.componentInstance as any;
    return { fixture, page, createItem };
  }

  const partKeys = (el: HTMLElement) =>
    Array.from(el.querySelectorAll('#item-part option'))
      .map((o) => (o as HTMLOptionElement).value)
      .filter(Boolean);

  it('list rows show part: art as a cdf-item-sprite thumbnail with the key caption', async () => {
    const { fixture } = await setup([
      {
        id: 'w1',
        slug: 'wizard-hat',
        name: 'Wizard hat',
        slot: 'HAT',
        rarity: 'EPIC',
        categorySlug: 'hats',
        spriteAssetId: 'part:hat.wizard',
        costCoins: 450,
        requiredLevel: 8,
        isPremiumOnly: false,
        isActive: true,
        isLimitedDrop: false,
        dropStartsAt: null,
        dropEndsAt: null,
      },
    ]);
    const cell = (fixture.nativeElement as HTMLElement).querySelector(
      'tr[data-item-id="w1"] .sprite-cell',
    ) as HTMLElement;
    const sprite = cell.querySelector('cdf-item-sprite');
    expect(sprite).not.toBeNull();
    expect(sprite?.querySelector('svg')).not.toBeNull();
    expect(cell.querySelector('code')?.textContent?.trim()).toBe('hat.wizard');
  });

  it('PET_ACCESSORY offers the petacc select; list rows draw petacc art', async () => {
    const { fixture, page } = await setup([
      {
        id: 'b1',
        slug: 'pet-acc-laco',
        name: 'Bow',
        slot: 'PET_ACCESSORY',
        rarity: 'UNCOMMON',
        categorySlug: 'hats',
        spriteAssetId: 'petacc:laco',
        costCoins: 150,
        requiredLevel: 1,
        isPremiumOnly: false,
        isActive: true,
        isLimitedDrop: false,
        dropStartsAt: null,
        dropEndsAt: null,
      },
    ]);
    const el: HTMLElement = fixture.nativeElement;
    const cell = el.querySelector(
      'tr[data-item-id="b1"] .sprite-cell',
    ) as HTMLElement;
    expect(cell.querySelector('cdf-item-sprite svg')).not.toBeNull();
    expect(cell.querySelector('code')?.textContent?.trim()).toBe('laco');

    page.startCreate();
    fixture.detectChanges();
    const slot = el.querySelector('#item-slot') as HTMLSelectElement;
    slot.value = 'PET_ACCESSORY';
    slot.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const opts = Array.from(el.querySelectorAll('#item-petacc option'))
      .map((o) => (o as HTMLOptionElement).value)
      .filter(Boolean);
    expect(opts).toEqual([...PET_SHOP_ACCESSORY_KEYS]);
    expect(el.querySelector('#item-part')).toBeNull();
  });

  it('slot change re-lists part keys; incompatible sprite blocks save', async () => {
    const { fixture, page, createItem } = await setup();
    const el: HTMLElement = fixture.nativeElement;
    page.startCreate();
    fixture.detectChanges();
    expect(partKeys(el)).toContain('hat.wizard');

    const slot = el.querySelector('#item-slot') as HTMLSelectElement;
    slot.value = 'TOP';
    slot.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    const keys = partKeys(el);
    expect(keys.length).toBeGreaterThan(0);
    expect(keys.every((k) => k.startsWith('top.'))).toBe(true);

    // color: on a HAT is not valid: save is blocked with the slot error.
    page.form.slot = 'HAT';
    page.form.spriteMode = 'color';
    page.form.color = '#ff0000';
    page.form.name = 'Red hat';
    page.form.slug = 'red-hat';
    page.form.categorySlug = 'hats';
    await page.save();
    fixture.detectChanges();
    expect(createItem).not.toHaveBeenCalled();
    expect(page.errors()['sprite']).toBe(
      "This art doesn't fit the selected slot",
    );
  });
});
