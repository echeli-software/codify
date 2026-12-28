// Public surface of @codify/avatar-art. See docs/03-shared-libraries.md.

export * from './lib/pet-art.types.js';
export {
  renderPetSvg,
  DEFAULT_SCENE_PET,
  DEFAULT_OUTLINE_WIDTH,
} from './lib/render-pet.js';
export { PetComponent, PET_HOP_MS } from './lib/pet.component.js';
export { CHEER_MS } from './lib/pet-cheers.js';
export { TRICK_MS } from './lib/pet-tricks.js';
export { headCropViewBox } from './lib/head-crop.js';

export {
  safeImageUrl,
  type SafeImageUrlOptions,
} from './lib/safe-image-url.js';
export { renderHabitatSvg } from './lib/habitats/index.js';
export { renderFrameSvg } from './lib/frames/frames.js';
export { renderCosmeticThumbnailSvg } from './lib/cosmetic-thumbnail.js';
