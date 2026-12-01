/**
 * Pet-shop thumbnails for `petacc:<key>` items: the default scene pet wearing
 * the accessory. Null for anything that is not a shop accessory token.
 */
import { PET_SHOP_ACCESSORIES } from './pet-art.types.js';
import { DEFAULT_SCENE_PET, renderPetSvg } from './render-pet.js';

const PREFIX = 'petacc:';

export function renderPetAccessoryThumbnailSvg(token: string): string | null {
  if (!token.startsWith(PREFIX)) return null;
  const key = token.slice(PREFIX.length);
  const accessory = PET_SHOP_ACCESSORIES.find((a) => a === key);
  if (!accessory) return null;
  return renderPetSvg({ ...DEFAULT_SCENE_PET, accessory }, { idPrefix: `pa-${accessory}` });
}
