// Entry point: renders a PetArt as an outlined SVG string. Species rendering
// is ported from the pet prototype's speciesSVG() (core.js); monstrinhos
// live in monstro.ts. Output must stay visually identical to codex-200.html.

import { renderAccessory } from './accessories.js';
import { mix, rng, scaleAroundFeet, SHADE_TO } from './color.js';
import { auraGradient, crystalGradient, materialPaint, sparkles } from './materials.js';
import { renderMonstroBody } from './monstro.js';
import { PET_STAGE_SCALE, type PetArt, type RenderPetOptions, type SpeciesArt } from './pet-art.types.js';
import { SPECIES } from './species/index.js';
import type { SpeciesKit } from './species/species-kit.js';

export const DEFAULT_OUTLINE_WIDTH = 1.6;

export const DEFAULT_SCENE_PET: SpeciesArt = {
  kind: 'species',
  species: 'capivara',
  c1: '#b5835a',
  c2: '#7a5233',
  material: 'none',
  rarePart: 'none',
  accessory: 'none',
};

let idCounter = 0;
const VIEWBOX = /^-?\d+(\.\d+)?( -?\d+(\.\d+)?){3}$/;
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

export function renderPetSvg(art: PetArt, opts: RenderPetOptions = {}): string {
  // Colours are the only free-form strings interpolated into the markup, and
  // <cdf-pet> trusts the result as HTML — so they must be plain #rrggbb.
  for (const key of ['c1', 'c2'] as const)
    if (!HEX_COLOR.test(art[key])) throw new Error(`renderPetSvg: ${key} must be #rrggbb`);
  if (opts.viewBox !== undefined && !VIEWBOX.test(opts.viewBox))
    throw new Error('renderPetSvg: viewBox must be four numbers');
  const olw = opts.outlineWidth ?? DEFAULT_OUTLINE_WIDTH;
  const id = opts.idPrefix ?? `pet${++idCounter}`;
  const r = rng(opts.seed ?? 0);
  const sleepy = opts.mood === 'sleepy' || art.eyes === 'sleepy';
  const stage = PET_STAGE_SCALE[opts.stage ?? 'adult'];
  const [viewBox, inner] =
    art.kind === 'monstro'
      ? ['-4 -8 128 128', renderMonstroBody(art, { id, olw, r, sleepy, eyeScale: stage.eyes, bodyScale: stage.body })]
      : ['-8 -12 136 136', renderSpeciesBody(art, id, olw, r, sleepy, stage.eyes, stage.body)];
  // Decorative: hosts (e.g. <cdf-pet>) carry any accessible label.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${opts.viewBox ?? viewBox}" class="cdf-pet-art outline" style="--olw:${olw}" aria-hidden="true" focusable="false">${inner}</svg>`;
}

function renderSpeciesBody(
  g: SpeciesArt,
  id: string,
  olw: number,
  r: () => number,
  sleepy: boolean,
  eyeScale: number,
  bodyScale: number,
): string {
  const S = SPECIES[g.species];
  const paint = materialPaint(g.material, id, g.c1);
  const { fill, shadeFill, cls } = paint;
  let defs = `<clipPath id="${id}c"><path d="${S.d}"/></clipPath>` + paint.defs;
  const lw = (1.3 + olw * 0.55).toFixed(2);
  const k: SpeciesKit = {
    ol: 'class="ol"',
    olw,
    sleepy,
    fill,
    shadeFill,
    sec: g.c2,
    top: S.top,
    light: g.material === 'none' ? mix(g.c1, '#ffffff', 0.5) : 'rgba(255,255,255,.35)',
    mixed: (p) => (p > 0 ? mix(g.c1, '#ffffff', p) : mix(g.c1, SHADE_TO, -p)),
    eye: (x, y, r0) => {
      const rr = r0 * eyeScale;
      return sleepy
        ? `<path d="M${x - rr} ${y}Q${x} ${y + rr * 0.7} ${x + rr} ${y}" fill="none" stroke="#2a2238" stroke-width="${lw}" stroke-linecap="round"/>`
        : `<g class="blink"><circle class="ol" cx="${x}" cy="${y}" r="${rr}" fill="#fff"/><circle cx="${x + rr * 0.15}" cy="${y + rr * 0.12}" r="${rr * 0.58}" fill="#2a2238"/><circle cx="${x + rr * 0.35}" cy="${y - rr * 0.22}" r="${Math.max(1.2, rr * 0.22)}" fill="#fff"/></g>`;
    },
  };
  let back = '',
    front = '';
  if (g.aura) {
    defs += auraGradient(id, g.material);
    back += `<circle class="aura" cx="60" cy="70" r="56" fill="url(#${id}a)"/>`;
  }
  if (g.rarePart === 'wings' && g.species !== 'morcego')
    back += `<g class="wingL"><path class="ol" d="M30 66C10 50 2 62 6 74C2 82 10 90 20 86C14 96 26 100 34 90Z" fill="#fff"/></g><g class="wingR"><path class="ol" d="M90 66C110 50 118 62 114 74C118 82 110 90 100 86C106 96 94 100 86 90Z" fill="#fff"/></g>`;
  back += S.back(k);
  if (!S.noFeet)
    back += `<ellipse class="ol" cx="42" cy="110" rx="11" ry="6.5" fill="${shadeFill}"/><ellipse class="ol" cx="78" cy="110" rx="11" ry="6.5" fill="${shadeFill}"/>`;
  let body = `<path d="${S.d}" fill="${shadeFill}"/><g clip-path="url(#${id}c)"><path d="${S.d}" fill="${fill}" transform="translate(-6 -6)"/>${S.inner(k)}`;
  if (g.material === 'galaxy')
    for (let i = 0; i < 16; i++)
      body += `<circle cx="${14 + r() * 92}" cy="${S.top + 4 + r() * 70}" r="${0.8 + r() * 1.6}" fill="#fff" opacity="${0.5 + r() * 0.5}"/>`;
  body += `<ellipse cx="${S.hl[0]}" cy="${S.hl[1]}" rx="11" ry="6" fill="#fff" opacity=".45" transform="rotate(-25 ${S.hl[0]} ${S.hl[1]})"/></g><path class="ol" d="${S.d}" fill="none"/>`;
  const face = S.face(k);
  front += renderAccessory(g.accessory, { ol: k.ol, top: k.top, eyes: S.eyes });
  if (g.rarePart === 'halo')
    front += `<g class="halo"><ellipse cx="60" cy="${S.top - 16}" rx="20" ry="6" fill="none" stroke="#ffd23f" stroke-width="5"/></g>`;
  if (g.rarePart === 'crystal') {
    defs += crystalGradient(id);
    front += `<path class="ol" d="M44 ${S.top + 8}L40 ${S.top - 18}L54 ${S.top + 4}Z" fill="url(#${id}x)"/><path class="ol" d="M76 ${S.top + 8}L80 ${S.top - 18}L66 ${S.top + 4}Z" fill="url(#${id}x)"/>`;
  }
  if (g.aura || g.material !== 'none') front += sparkles(r);
  const pet = `${back}<g class="pet-body ${cls}">${body}${face}</g>${front}`;
  return `<defs>${defs}</defs><ellipse cx="60" cy="116" rx="38" ry="5" fill="#000" opacity=".1"/>${scaleAroundFeet(pet, bodyScale)}`;
}
