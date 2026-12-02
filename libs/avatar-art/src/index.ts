// Public surface of @codify/avatar-art. See docs/03-shared-libraries.md.

export * from './lib/pet-art.types.js';
export {
  renderPetSvg,
  DEFAULT_SCENE_PET,
  DEFAULT_OUTLINE_WIDTH,
} from './lib/render-pet.js';
export { PetComponent, PET_HOP_MS } from './lib/pet.component.js';
export { TRICK_MS } from './lib/pet-tricks.js';
export { headCropViewBox } from './lib/head-crop.js';

// Avatar 2.0: DiceBear Adventurer head on a drawn bust, with part layers.
export { AVATAR_ANCHORS, RARITY_GLOW } from './lib/avatar/avatar-anchors.js';
export {
  AVATAR_PART_ART,
  registerAvatarParts,
  type AvatarPartDef,
  type AvatarPartLayer,
  type PartKit,
} from './lib/avatar/avatar-parts.registry.js';
export {
  renderAvatarSvg,
  type AvatarEquippedArt,
  type RenderAvatarOptions,
} from './lib/avatar/render-avatar.js';
export {
  safeImageUrl,
  type SafeImageUrlOptions,
} from './lib/avatar/safe-image-url.js';
export { renderPartThumbnailSvg } from './lib/avatar/part-thumbnail.js';
export { renderPetAccessoryThumbnailSvg } from './lib/pet-accessory-thumbnail.js';
export { renderHabitatSvg } from './lib/habitats/index.js';
export { renderFrameSvg } from './lib/frames/frames.js';
export { renderCosmeticThumbnailSvg } from './lib/cosmetic-thumbnail.js';
