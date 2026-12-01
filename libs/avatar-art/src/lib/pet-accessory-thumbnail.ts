/**
 * Pet-shop thumbnails for `petacc:<key>` items: the accessory alone, zoomed
 * to fill the square so it stays legible at picker size (~28px). Null for
 * anything that is not a shop accessory token.
 */
import { ACCESSORIES } from './accessories.js';
import { PET_SHOP_ACCESSORIES } from './pet-art.types.js';

type PetShopAccessory = (typeof PET_SHOP_ACCESSORIES)[number];

const PREFIX = 'petacc:';
/** Any head line works: the frame below is relative to it. */
const TOP = 40;
/**
 * Inline outline (the `.ol` stroke of the pet stylesheet), so the thumbnail
 * reads the same where <cdf-pet> never loaded its styles.
 */
const OUTLINE =
  'stroke="#2a2238" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"';

/** Square frame around each accessory as drawn at `TOP`: [centre x, centre y, side]. */
const FRAMES: Record<PetShopAccessory, [number, number, number]> = {
  laco: [76, TOP + 6, 30],
  flor: [42, TOP + 6, 28],
  estrela: [78, TOP + 3.25, 26],
  coroa: [60, TOP - 8, 42],
};

export function renderPetAccessoryThumbnailSvg(token: string): string | null {
  if (!token.startsWith(PREFIX)) return null;
  const key = token.slice(PREFIX.length);
  const accessory = PET_SHOP_ACCESSORIES.find((a) => a === key);
  if (!accessory) return null;
  const [cx, cy, side] = FRAMES[accessory];
  const viewBox = `${cx - side / 2} ${cy - side / 2} ${side} ${side}`;
  const art = ACCESSORIES[accessory]({ ol: OUTLINE, top: TOP });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" class="cdf-pet-accessory-art" aria-hidden="true" focusable="false">${art}</svg>`;
}
