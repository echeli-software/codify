/**
 * Shop/picker thumbnails for every cosmetic token: habitat, frame, trick and
 * pet accessory. Null for anything else (`part:`, `emoji:`, `color:`,
 * uploads and unknown keys).
 */
import { parseCosmeticToken } from '@codify/domain';
import { renderFrameSvg } from './frames/frames.js';
import { renderHabitatSvg } from './habitats/index.js';
import { renderPetAccessoryThumbnailSvg } from './pet-accessory-thumbnail.js';
import { DEFAULT_SCENE_PET, renderPetSvg } from './render-pet.js';
import type { TrickKey } from '@codify/domain';

const open = (inner: string, label: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" class="cdf-cosmetic-art cdf-cosmetic-art--${label}" aria-hidden="true" focusable="false">${inner}</svg>`;

/** A static motion glyph per trick, drawn around the pet (no animation). */
const GLYPH_STROKE =
  'fill="none" stroke="#2a2238" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
const TRICK_GLYPH: Record<TrickKey, string> = {
  spin: `<path d="M20 36A44 44 0 0 1 98 28M98 28l-10 -2M98 28l-3 10" ${GLYPH_STROKE}/>`,
  wiggle: `<path d="M12 60q5 -8 10 0t10 0M88 60q5 -8 10 0t10 0" ${GLYPH_STROKE}/>`,
  'double-hop': `<path d="M18 36q6 -14 12 0M18 54q6 -14 12 0M90 28l0 -8M86 24l4 -4 4 4" ${GLYPH_STROKE}/>`,
  flip: `<path d="M100 40A40 40 0 1 0 100 80M100 80l-9 -3M100 80l-1 -10" ${GLYPH_STROKE}/>`,
  dance: `<path d="M16 30v-14l12 -3v14M16 30a4 4 0 1 1 -1 -1M28 27a4 4 0 1 1 -1 -1" ${GLYPH_STROKE}/><path d="M96 24l3 6 6 1 -5 4 2 6 -6 -3 -6 3 2 -6 -5 -4 6 -1Z" fill="#ffd23f" stroke="#2a2238" stroke-width="1.6" stroke-linejoin="round"/>`,
  sparkle: `<path d="M22 28l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3ZM98 52l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2Z" fill="#ffd23f" stroke="#2a2238" stroke-width="1.6" stroke-linejoin="round"/>`,
};

let counter = 0;

export function renderCosmeticThumbnailSvg(token: string): string | null {
  const t = parseCosmeticToken(token);
  if (!t) return null;
  const id = `cth${++counter}`;
  switch (t.kind) {
    case 'habitat':
      return open(renderHabitatSvg(t.key, { idPrefix: id }), 'habitat');
    case 'frame':
      return open(
        `<rect width="120" height="120" rx="8" fill="#f3efe6"/>` +
          renderFrameSvg(t.key, { idPrefix: id }),
        'frame',
      );
    case 'trick': {
      const pet = renderPetSvg(DEFAULT_SCENE_PET, {
        viewBox: '0 0 120 120',
        idPrefix: id,
      }).replace(/^<svg [^>]*>/, '<g>').replace(/<\/svg>$/, '</g>');
      return open(
        `<rect width="120" height="120" fill="#e9e4f5"/>${pet}${TRICK_GLYPH[t.key]}`,
        'trick',
      );
    }
    case 'petacc':
      return renderPetAccessoryThumbnailSvg(token);
    default:
      return null;
  }
}
