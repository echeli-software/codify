import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideI18n } from '@codify/i18n';
import { AuthService } from '@codify/auth';
import { PET_SHOP_ACCESSORY_KEYS } from '@codify/domain';
import { ConfirmDialogService, ToastService } from '@codify/ui-bootstrap';
import { AdminCatalogClient, ItemsClient } from '@codify/api-client';
import {
  ItemsPage,
  SLOTS,
  parseSpriteRef,
  reconcileSpriteForSlot,
  spriteModesForSlot,
  spriteErrorKey,
  spriteRefOf,
} from './items.page';

describe('items page slots and sprite modes', () => {
  it('offers only the 4 pet-identity slots', () => {
    expect([...SLOTS]).toEqual([
      'PET_ACCESSORY',
      'BACKGROUND',
      'FRAME',
      'EMOTE',
    ]);
  });

  it('offers no part or emoji mode in any slot', () => {
    expect(spriteModesForSlot('PET_ACCESSORY')).toEqual(['petacc']);
    expect(spriteModesForSlot('BACKGROUND')).toEqual([
      'asset',
      'habitat',
      'color',
    ]);
    expect(spriteModesForSlot('FRAME')).toEqual(['asset', 'frame', 'color']);
    expect(spriteModesForSlot('EMOTE')).toEqual(['trick']);
  });

  it('a legacy part:/emoji: ref opens as an upload and cannot be saved', () => {
    expect(parseSpriteRef('part:hat.wizard').mode).toBe('asset');
    expect(parseSpriteRef('emoji:🎉').mode).toBe('asset');
    expect(spriteErrorKey('part:background.sky', 'BACKGROUND')).toBe(
      'admin.items.errors.spriteSlot',
    );
    expect(spriteErrorKey('emoji:🎉', 'EMOTE')).toBe(
      'admin.items.errors.spriteSlot',
    );
  });

  it('switching slot moves off a sprite mode the new slot cannot use', () => {
    const f = { slot: 'EMOTE' as const, spriteMode: 'color' as const };
    reconcileSpriteForSlot(f);
    expect(f.spriteMode).toBe('trick');
    const ok = { slot: 'FRAME' as const, spriteMode: 'color' as const };
    reconcileSpriteForSlot(ok);
    expect(ok.spriteMode).toBe('color');
  });

  it('save blocked with spriteSlot error for color: on EMOTE', () => {
    expect(spriteErrorKey('color:#fff', 'EMOTE')).toBe(
      'admin.items.errors.spriteSlot',
    );
    expect(spriteErrorKey('', 'FRAME')).toBe('admin.items.spriteRequired');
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
      sprite: null,
      color: '',
    };
    expect(spriteRefOf(f)).toBe('petacc:coroa');
    expect(spriteRefOf({ ...f, petacc: '' })).toBe('');
    expect(spriteErrorKey('petacc:coroa', 'PET_ACCESSORY')).toBeNull();
    expect(spriteErrorKey('petacc:coroa', 'FRAME')).toBe(
      'admin.items.errors.spriteSlot',
    );
    expect(spriteErrorKey('', 'PET_ACCESSORY')).toBe(
      'admin.items.spriteRequired',
    );
  });

  it('switching to PET_ACCESSORY moves to petacc mode, and back off it', () => {
    const f = {
      slot: 'PET_ACCESSORY' as const,
      spriteMode: 'frame' as 'frame' | 'petacc' | 'asset',
    };
    reconcileSpriteForSlot(f);
    expect(f).toMatchObject({ spriteMode: 'petacc' });
    const back = { ...f, slot: 'FRAME' as const };
    reconcileSpriteForSlot(back);
    expect(back.spriteMode).toBe('asset');
  });
});

describe('items page habitat/frame/trick sprites', () => {
  const blank = {
    sprite: null,
    color: '',
    petacc: '',
    habitat: '',
    frame: '',
    trick: '',
  };

  it('habitat/frame/trick modes build the right token', () => {
    expect(
      spriteRefOf({ ...blank, spriteMode: 'habitat', habitat: 'castle' }),
    ).toBe('habitat:castle');
    expect(
      spriteRefOf({ ...blank, spriteMode: 'frame', frame: 'laurel' }),
    ).toBe('frame:laurel');
    expect(
      spriteRefOf({ ...blank, spriteMode: 'trick', trick: 'double-hop' }),
    ).toBe('trick:double-hop');
    expect(spriteRefOf({ ...blank, spriteMode: 'habitat' })).toBe('');
    expect(parseSpriteRef('habitat:sky')).toMatchObject({
      mode: 'habitat',
      habitat: 'sky',
    });
    expect(parseSpriteRef('frame:leaves')).toMatchObject({ mode: 'frame' });
    expect(parseSpriteRef('trick:spin')).toMatchObject({ mode: 'trick' });
    expect(spriteErrorKey('habitat:castle', 'BACKGROUND')).toBeNull();
    expect(spriteErrorKey('frame:laurel', 'FRAME')).toBeNull();
    expect(spriteErrorKey('trick:spin', 'EMOTE')).toBeNull();
    expect(spriteErrorKey('habitat:castle', 'FRAME')).toBe(
      'admin.items.errors.spriteSlot',
    );
    expect(spriteErrorKey('habitat:', 'BACKGROUND')).toBe(
      'admin.items.spriteRequired',
    );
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

  it('list rows show habitat art as a cdf-item-sprite thumbnail with the key caption', async () => {
    const { fixture } = await setup([
      {
        id: 'w1',
        slug: 'castle',
        name: 'Castle',
        slot: 'BACKGROUND',
        rarity: 'EPIC',
        categorySlug: 'habitats',
        spriteAssetId: 'habitat:castle',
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
    expect(cell.querySelector('code')?.textContent?.trim()).toBe('castle');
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
  });

  it('the slot select lists the 4 slots; an incompatible sprite blocks save', async () => {
    const { fixture, page, createItem } = await setup();
    const el: HTMLElement = fixture.nativeElement;
    page.startCreate();
    fixture.detectChanges();
    const slots = Array.from(el.querySelectorAll('#item-slot option'))
      .map((o) => (o as HTMLOptionElement).value)
      .filter(Boolean);
    expect(slots).toEqual(['PET_ACCESSORY', 'BACKGROUND', 'FRAME', 'EMOTE']);
    expect(el.querySelector('#item-part')).toBeNull();
    expect(el.querySelector('#item-emoji')).toBeNull();

    // color: on an EMOTE is not valid: save is blocked with the slot error.
    page.form.slot = 'EMOTE';
    page.form.spriteMode = 'color';
    page.form.color = '#ff0000';
    page.form.name = 'Red trick';
    page.form.slug = 'red-trick';
    page.form.categorySlug = 'hats';
    await page.save();
    fixture.detectChanges();
    expect(createItem).not.toHaveBeenCalled();
    expect(page.errors()['sprite']).toBe(
      "This art doesn't fit the selected slot",
    );
  });

  it('offers a season event only for limited BACKGROUND items and sends it without dates', async () => {
    const { fixture, page, createItem } = await setup();
    page.startCreate();
    Object.assign(page.form, {
      slug: 'pumpkins',
      name: 'Pumpkins',
      slot: 'BACKGROUND',
      categorySlug: 'hats',
      spriteMode: 'habitat',
      habitat: 'pumpkin-patch',
      isLimitedDrop: true,
      seasonEventKey: 'bruxa',
    });
    createItem.mockResolvedValue({ id: 'n', slot: 'BACKGROUND' });
    page.bump();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(
      el.querySelector('[data-testid="item-season-event"]'),
    ).not.toBeNull();
    await page.save();
    expect(createItem).toHaveBeenCalledWith(
      expect.objectContaining({
        spriteAssetId: 'habitat:pumpkin-patch',
        seasonEventKey: 'bruxa',
        dropStartsAt: null,
        dropEndsAt: null,
      }),
    );
  });
});
