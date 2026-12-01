/**
 * The Avatar 2.0 composite (spec §5.1–5.2) as one 256×256 SVG string:
 * a DiceBear Adventurer head on the drawn bust, with item part layers.
 * Pure (no Angular, no DOM), so it runs in tests and could run on a server.
 *
 * Order: BACKGROUND · `back` · bust · `body` (TOP) · parts' `svgFront` ·
 * `head-back` · head ·
 * `head-front` (HAIR, GLASSES, HAT) · `front` (ACCESSORY, HELD + hand) ·
 * FRAME · EMOTE. A part's own `layer` decides where it goes; uploaded
 * images use their slot's default layer.
 */
import { createAvatar } from '@dicebear/core';
import * as adventurer from '@dicebear/adventurer';
import { AVATAR_PARTS, partKeyOf } from '@codify/domain';
import { normalizeAvatarConfig, type AvatarConfig } from '@codify/ui-core';
import { AVATAR_ANCHORS, PART_OUTLINE, RARITY_GLOW } from './avatar-anchors.js';
import {
  AVATAR_PART_ART,
  type AvatarPartDef,
  type AvatarPartLayer,
  type PartKit,
} from './avatar-parts.registry.js';
import { bustSvg, handSvg, shadeOf } from './bust.js';
import { safeImageUrl, type SafeImageUrlOptions } from './safe-image-url.js';

export interface AvatarEquippedArt {
  [slot: string]:
    | { spriteAssetId: string; imageUrl?: string | null; rarity?: string }
    | undefined;
}

export interface RenderAvatarOptions extends SafeImageUrlOptions {
  /** Prefix for every id in the output; defaults to a per-call unique one. */
  idPrefix?: string;
  /** Seed for re-rolling missing or invalid config fields. */
  seedFallback?: string;
}

type Box = { x: number; y: number; w: number; h: number };

const { headBox: HB, eyeLine, chest, hand } = AVATAR_ANCHORS;

/** Slots drawn as layers, in paint order inside each layer. */
const LAYER_SLOTS = [
  'BACKGROUND',
  'BACK',
  'TOP',
  'HAIR',
  'GLASSES',
  'HAT',
  'ACCESSORY',
  'HELD',
] as const;
type LayerSlot = (typeof LAYER_SLOTS)[number];

/** Where an uploaded image for each slot goes. */
const SLOT_IMAGE: Record<LayerSlot, { layer: AvatarPartLayer; box: Box }> = {
  BACKGROUND: { layer: 'background', box: { x: 0, y: 0, w: 256, h: 256 } },
  BACK: { layer: 'back', box: { x: 28, y: 96, w: 200, h: 160 } },
  TOP: { layer: 'body', box: { x: 36, y: 176, w: 184, h: 80 } },
  HAIR: { layer: 'head-front', box: HB },
  GLASSES: {
    layer: 'head-front',
    box: { x: 72, y: eyeLine - 20, w: 112, h: 40 },
  },
  HAT: { layer: 'head-front', box: { x: 64, y: 0, w: 128, h: 80 } },
  ACCESSORY: {
    layer: 'front',
    box: { x: chest[0] - 24, y: chest[1] - 24, w: 48, h: 48 },
  },
  HELD: {
    layer: 'front',
    box: { x: hand[0] - 32, y: hand[1] - 32, w: 64, h: 64 },
  },
};
const FULL: Box = { x: 0, y: 0, w: 256, h: 256 };
const EMOTE_BOX: Box = { x: 188, y: 8, w: 60, h: 60 };

const LAYERS: readonly AvatarPartLayer[] = [
  'background',
  'back',
  'body',
  'head-back',
  'head-front',
  'front',
];

/** Only RARE and up glow on the composite. */
const GLOWING: Record<string, number> = { RARE: 3, EPIC: 4, LEGENDARY: 5 };

const HEX = /^#[0-9a-f]{3,8}$/i;

let seq = 0;

const esc = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const image = (url: string, b: Box): string =>
  `<image href="${esc(url)}" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" preserveAspectRatio="xMidYMid meet"/>`;

/**
 * Prefix every id declared in `svg` (and its `url(#…)` / `href="#…"`
 * references), so several avatars on one page never share ids.
 */
export function prefixIds(svg: string, prefix: string): string {
  const ids = new Set([...svg.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  if (!ids.size) return svg;
  const p = (id: string) => (ids.has(id) ? `${prefix}${id}` : id);
  return svg
    .replace(/\bid="([^"]+)"/g, (_, id: string) => `id="${p(id)}"`)
    .replace(/url\(#([^)]+)\)/g, (_, id: string) => `url(#${p(id)})`)
    .replace(/href="#([^"]+)"/g, (_, id: string) => `href="#${p(id)}"`);
}

/** Registered art for a `part:` ref, unless the catalog puts it in another slot. */
function partDef(spriteAssetId: string, slot: string): AvatarPartDef | null {
  const key = partKeyOf(spriteAssetId);
  if (!key || !Object.hasOwn(AVATAR_PART_ART, key)) return null;
  if (Object.hasOwn(AVATAR_PARTS, key) && AVATAR_PARTS[key].slot !== slot)
    return null;
  return AVATAR_PART_ART[key];
}

interface Resolved {
  slot: LayerSlot;
  layer: AvatarPartLayer;
  markup: string;
  /** The part's `svgFront` markup, drawn after the `body` layer. */
  front?: string;
  def: AvatarPartDef | null;
  rarity?: string;
}

function resolveLayer(
  slot: LayerSlot,
  equipped: AvatarEquippedArt,
  kit: PartKit,
  urlOpts: SafeImageUrlOptions,
): Resolved | null {
  const item = equipped[slot];
  if (!item || typeof item.spriteAssetId !== 'string') return null;
  const id = item.spriteAssetId;
  const base = { slot, rarity: item.rarity };
  if (id.startsWith('part:')) {
    const def = partDef(id, slot);
    return def
      ? {
          ...base,
          layer: def.layer,
          markup: def.svg(kit),
          front: def.svgFront?.(kit),
          def,
        }
      : null;
  }
  if (id.startsWith('color:')) {
    const color = id.slice(6);
    if (slot !== 'BACKGROUND' || !HEX.test(color)) return null;
    return {
      ...base,
      layer: 'background',
      markup: `<rect width="256" height="256" fill="${color}"/>`,
      def: null,
    };
  }
  const url = id.startsWith('emoji:')
    ? null
    : safeImageUrl(item.imageUrl, urlOpts);
  if (!url) return null;
  const { layer, box } = SLOT_IMAGE[slot];
  return { ...base, layer, markup: image(url, box), def: null };
}

/** The item's image URL when it is an image item with a safe URL. */
function imageOf(
  item: NonNullable<AvatarEquippedArt[string]>,
  urlOpts: SafeImageUrlOptions,
): string | null {
  const id = item.spriteAssetId ?? '';
  return /^(emoji|color|part):/.test(id)
    ? null
    : safeImageUrl(item.imageUrl, urlOpts);
}

function frameSvg(
  item: AvatarEquippedArt[string],
  urlOpts: SafeImageUrlOptions,
): string {
  if (!item) return '';
  const id = item.spriteAssetId ?? '';
  if (id.startsWith('color:')) {
    const color = id.slice(6);
    return HEX.test(color)
      ? `<circle cx="128" cy="128" r="124" fill="none" stroke="${color}" stroke-width="8"/>`
      : '';
  }
  const url = imageOf(item, urlOpts);
  return url ? image(url, FULL) : '';
}

function emoteSvg(
  item: AvatarEquippedArt[string],
  urlOpts: SafeImageUrlOptions,
): string {
  if (!item) return '';
  const id = item.spriteAssetId ?? '';
  if (id.startsWith('emoji:')) {
    const glyph = id.slice(6);
    const { x, y, w, h } = EMOTE_BOX;
    return glyph
      ? `<text x="${x + w / 2}" y="${y + h * 0.8}" font-size="${h * 0.75}" text-anchor="middle">${esc(glyph)}</text>`
      : '';
  }
  const url = imageOf(item, urlOpts);
  return url ? image(url, EMOTE_BOX) : '';
}

/**
 * The DiceBear Adventurer head, nested at `headBox`, ids prefixed. It may
 * overflow the box (no viewBox mask, `overflow="visible"`), so long hair
 * falls over the shoulders instead of being cut off square.
 */
function headSvg(
  c: AvatarConfig,
  opts: { noHair: boolean; noGlasses: boolean },
  prefix: string,
): string {
  const bare = (hex: string) => hex.replace(/^#/, '');
  const svg = createAvatar(adventurer, {
    seed: c.seed,
    skinColor: [bare(c.skinColor)],
    hairColor: [bare(c.hairColor)],
    hair: [c.hair as never],
    hairProbability: opts.noHair ? 0 : 100,
    eyes: [c.eyes as never],
    eyebrows: [c.eyebrows as never],
    mouth: [c.mouth as never],
    glasses: c.glasses === 'none' ? [] : [c.glasses as never],
    glassesProbability: c.glasses === 'none' || opts.noGlasses ? 0 : 100,
    earrings: c.earrings === 'none' ? [] : [c.earrings as never],
    earringsProbability: c.earrings === 'none' ? 0 : 100,
    features: c.features as never[],
    featuresProbability: c.features.length ? 100 : 0,
  }).toString();
  return prefixIds(svg, prefix)
    .replace(
      /^<svg /,
      `<svg x="${HB.x}" y="${HB.y}" width="${HB.w}" height="${HB.h}" overflow="visible" `,
    )
    .replace(/ mask="url\(#[^)]*viewboxMask\)"/, '');
}

/**
 * Render the avatar. `config` may be anything stored (it is normalised);
 * `equipped` maps slot → item art. Unknown `part:` keys, tokens in the wrong
 * slot and images without a safe URL (see `safeImageUrl`) are skipped.
 */
export function renderAvatarSvg(
  config: unknown,
  equipped: AvatarEquippedArt,
  opts: RenderAvatarOptions = {},
): string {
  const c = normalizeAvatarConfig(config, opts.seedFallback);
  const p = opts.idPrefix ?? `cdf-av${++seq}`;
  const kit: PartKit = {
    outline: PART_OUTLINE,
    shade: shadeOf,
    anchors: AVATAR_ANCHORS,
    shirt: c.shirtColor,
  };

  const urlOpts: SafeImageUrlOptions = { allowLocalHttp: opts.allowLocalHttp };
  const layers = LAYER_SLOTS.map((s) =>
    resolveLayer(s, equipped, kit, urlOpts),
  ).filter((l): l is Resolved => l !== null);
  const has = (slot: LayerSlot) => layers.some((l) => l.slot === slot);
  const noHair = has('HAIR') || layers.some((l) => l.def?.hidesHair);
  const noGlasses = has('GLASSES') || layers.some((l) => l.def?.hidesGlasses);

  const glows = new Set<string>();
  const draw = (l: Resolved, markup = l.markup, tag = ''): string => {
    const inner = prefixIds(markup, `${p}-${l.slot.toLowerCase()}-${tag}`);
    if (!l.rarity || !Object.hasOwn(GLOWING, l.rarity)) return inner;
    glows.add(l.rarity);
    return `<g filter="url(#${p}-glow-${l.rarity})">${inner}</g>`;
  };
  const inLayer = (layer: AvatarPartLayer) =>
    layers
      .filter((l) => l.layer === layer)
      .map((l) => draw(l))
      .join('');

  const body: string[] = [];
  for (const layer of LAYERS) {
    if (layer === 'body') body.push(bustSvg(c.skinColor, c.shirtColor));
    if (layer === 'head-front')
      body.push(headSvg(c, { noHair, noGlasses }, `${p}-h-`));
    body.push(inLayer(layer));
    if (layer === 'body')
      for (const l of layers) if (l.front) body.push(draw(l, l.front, 'f-'));
  }
  if (has('HELD')) body.push(handSvg(c.skinColor));
  body.push(
    frameSvg(equipped['FRAME'], urlOpts),
    emoteSvg(equipped['EMOTE'], urlOpts),
  );

  const defs = [...glows]
    .map(
      (r) =>
        `<filter id="${p}-glow-${r}" x="-30%" y="-30%" width="160%" height="160%">` +
        `<feDropShadow dx="0" dy="0" stdDeviation="${GLOWING[r]}" flood-color="${RARITY_GLOW[r]}"/></filter>`,
    )
    .join('');

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" class="cdf-avatar-art">` +
    (defs ? `<defs>${defs}</defs>` : '') +
    body.join('') +
    `</svg>`
  );
}
