import { PET_SHOP_ACCESSORIES } from './pet-art.types.js';
import { renderPetAccessoryThumbnailSvg } from './pet-accessory-thumbnail.js';

describe('renderPetAccessoryThumbnailSvg', () => {
  it('accessory thumbnail renders only petacc:<shop key>', () => {
    for (const key of PET_SHOP_ACCESSORIES)
      expect(renderPetAccessoryThumbnailSvg(`petacc:${key}`)).toMatch(/^<svg /);
    expect(renderPetAccessoryThumbnailSvg('petacc:bruxa')).toBeNull();
    expect(renderPetAccessoryThumbnailSvg('petacc:none')).toBeNull();
    expect(renderPetAccessoryThumbnailSvg('petacc:')).toBeNull();
    expect(renderPetAccessoryThumbnailSvg('part:laco')).toBeNull();
    expect(renderPetAccessoryThumbnailSvg('laco')).toBeNull();
  });

  it('differs per accessory', () => {
    expect(renderPetAccessoryThumbnailSvg('petacc:laco')).not.toBe(
      renderPetAccessoryThumbnailSvg('petacc:coroa'),
    );
  });
});
