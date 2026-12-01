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

describe('renderPetAccessoryThumbnailSvg legibility', () => {
  it('draws the accessory alone, zoomed to fill a small square', () => {
    for (const key of PET_SHOP_ACCESSORIES) {
      const svg = renderPetAccessoryThumbnailSvg(`petacc:${key}`) as string;
      // no pet body: just the accessory
      expect(svg).not.toContain('pet-body');
      expect(svg).not.toContain('clipPath');
      const [, , w, h] = (/viewBox="([^"]+)"/.exec(svg)?.[1] ?? '')
        .split(' ')
        .map(Number);
      expect(w).toBe(h);
      expect(w).toBeLessThanOrEqual(48);
      // outline inlined: legible without the <cdf-pet> stylesheet
      expect(svg).not.toContain('class="ol"');
      expect(svg).toContain('stroke="#2a2238"');
    }
  });
});
