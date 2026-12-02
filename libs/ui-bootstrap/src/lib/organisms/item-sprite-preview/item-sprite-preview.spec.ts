import { TestBed } from '@angular/core/testing';
import { provideI18n } from '@codify/i18n';
import {
  ItemSpritePreview,
  PREVIEW_BODIES,
  previewPetArt,
  type PreviewItem,
} from './item-sprite-preview.js';

const BOW: PreviewItem = {
  name: 'Bow',
  slot: 'PET_ACCESSORY',
  rarity: 'UNCOMMON',
  spriteAssetId: 'petacc:laco',
};

function mount(item: PreviewItem) {
  TestBed.configureTestingModule({ providers: [provideI18n()] });
  const fixture = TestBed.createComponent(ItemSpritePreview);
  fixture.componentRef.setInput('item', item);
  fixture.detectChanges();
  return fixture;
}

describe('ItemSpritePreview', () => {
  it('item preview renders the item on a pet and switches species/stage', () => {
    const fixture = mount(BOW);
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('cdf-pet-portrait')).not.toBeNull();
    const svg1 = el.querySelector('cdf-pet-portrait svg')?.outerHTML ?? '';
    expect(svg1).not.toBe('');

    const species = el.querySelector(
      '[data-testid="preview-species"]',
    ) as HTMLSelectElement;
    expect(Array.from(species.options).map((o) => o.value)).toEqual([
      ...PREVIEW_BODIES,
    ]);
    expect(PREVIEW_BODIES).toHaveLength(14);
    species.value = 'monstro:egg';
    species.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    const svg2 = el.querySelector('cdf-pet-portrait svg')?.outerHTML ?? '';
    expect(svg2).not.toBe(svg1);

    const stage = el.querySelector(
      '[data-testid="preview-stage"]',
    ) as HTMLSelectElement;
    stage.value = 'baby';
    stage.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(el.querySelector('cdf-pet-portrait svg')?.outerHTML).not.toBe(svg2);
  });

  it('item only drops the pet and shows the bare sprite', () => {
    const fixture = mount(BOW);
    const el: HTMLElement = fixture.nativeElement;
    const buttons = el.querySelectorAll<HTMLButtonElement>(
      '.cdf-item-preview__toggle button',
    );
    buttons[1].click();
    fixture.detectChanges();
    expect(el.querySelector('cdf-pet-portrait')).toBeNull();
    expect(el.querySelector('cdf-item-sprite')).not.toBeNull();
    expect(el.querySelector('[data-testid="preview-species"]')).toBeNull();
  });

  it('a habitat fills the portrait background; a species body is built per key', () => {
    const fixture = mount({
      name: 'Castle',
      slot: 'BACKGROUND',
      spriteAssetId: 'habitat:castle',
    });
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.cdf-pet-portrait__bg')).not.toBeNull();
    expect(previewPetArt('gato')).toMatchObject({
      kind: 'species',
      species: 'gato',
    });
    expect(previewPetArt('monstro:pear')).toMatchObject({
      kind: 'monstro',
      body: 'pear',
    });
  });
});
