// Modular "monstrinho" renderer, ported from the pet prototype's petSVG()
// (docs/superpowers/specs/assets/pet-prototype/core.js). Renames: ears → top,
// rare → rarePart, acc → accessory, olw → outlineWidth.

import { renderAccessory } from './accessories.js';
import { mix, pick, scaleAroundFeet } from './color.js';
import { auraGradient, crystalGradient, materialPaint, sparkles } from './materials.js';
import type { MonstroArt } from './pet-art.types.js';

export const MONSTRO_BODIES: Record<MonstroArt['body'], { d: string; top: number; eye: number }> = {
  round: { d: 'M22 70a38 38 0 1 0 76 0a38 38 0 1 0 -76 0Z', top: 32, eye: 64 },
  egg: { d: 'M28 66a32 42 0 1 0 64 0a32 42 0 1 0 -64 0Z', top: 24, eye: 58 },
  blob: {
    d: 'M48 34H72A26 26 0 0 1 98 60V80A26 26 0 0 1 72 106H48A26 26 0 0 1 22 80V60A26 26 0 0 1 48 34Z',
    top: 34,
    eye: 62,
  },
  pear: {
    d: 'M60 26C84 26 94 52 96 76C98 98 82 108 60 108C38 108 22 98 24 76C26 52 36 26 60 26Z',
    top: 26,
    eye: 60,
  },
};

/** Centres of the drawn eyes for a body + eye style (asserted against the render in the spec). */
export function monstroEyePoints(
  body: MonstroArt['body'],
  eyes: MonstroArt['eyes'],
): readonly (readonly [number, number])[] {
  const E = MONSTRO_BODIES[body].eye;
  if (eyes === 'one') return [[60, E]];
  if (eyes === 'three')
    return [
      [44, E + 2],
      [76, E + 2],
      [60, E - 12],
    ];
  return [
    [46, E],
    [74, E],
  ];
}

export interface MonstroRenderContext {
  id: string;
  olw: number;
  r: () => number;
  sleepy: boolean;
  /** Eye-radius multiplier (growth stage). */
  eyeScale?: number;
  /** Body scale around the feet (growth stage). */
  bodyScale?: number;
}

/** Returns the monstro's inner markup (everything inside `<svg>`). */
export function renderMonstroBody(g: MonstroArt, { id, olw, r, sleepy, eyeScale = 1, bodyScale = 1 }: MonstroRenderContext): string {
  const B = MONSTRO_BODIES[g.body];
  const light = mix(g.c1, '#ffffff', 0.5),
    sec = g.c2;
  const paint = materialPaint(g.material, id, g.c1);
  const { fill, shadeFill, cls } = paint;
  let defs = `<clipPath id="${id}c"><path d="${B.d}"/></clipPath>` + paint.defs;
  const ol = 'class="ol"';
  const lw = (1.4 + olw * 0.55).toFixed(2);
  const eyes = sleepy ? 'sleepy' : g.eyes;
  let back = '',
    front = '',
    bodyIn = '';

  if (g.aura) {
    back += `<circle class="aura" cx="60" cy="70" r="54" fill="url(#${id}a)"/>`;
    defs += auraGradient(id, g.material);
  }
  if (g.rarePart === 'wings')
    back += `<g class="wingL"><path ${ol} d="M30 66C10 50 2 62 6 74C2 82 10 90 20 86C14 96 26 100 34 90Z" fill="#fff"/><path d="M24 70C16 66 12 72 14 76" fill="none" stroke="#dfe7ff" stroke-width="3"/></g><g class="wingR"><path ${ol} d="M90 66C110 50 118 62 114 74C118 82 110 90 100 86C106 96 94 100 86 90Z" fill="#fff"/><path d="M96 70C104 66 108 72 106 76" fill="none" stroke="#dfe7ff" stroke-width="3"/></g>`;
  // ears / horns behind body
  const T = B.top;
  if (g.top === 'cat')
    back += `<path ${ol} d="M36 ${T + 16}L30 ${T - 12}L54 ${T + 4}Z" fill="${fill}"/><path d="M37 ${T + 8}L34 ${T - 4}L46 ${T + 4}Z" fill="${light}"/><path ${ol} d="M84 ${T + 16}L90 ${T - 12}L66 ${T + 4}Z" fill="${fill}"/><path d="M83 ${T + 8}L86 ${T - 4}L74 ${T + 4}Z" fill="${light}"/>`;
  if (g.top === 'round')
    back += `<circle ${ol} cx="34" cy="${T + 10}" r="13" fill="${fill}"/><circle cx="34" cy="${T + 10}" r="6" fill="${light}"/><circle ${ol} cx="86" cy="${T + 10}" r="13" fill="${fill}"/><circle cx="86" cy="${T + 10}" r="6" fill="${light}"/>`;
  if (g.top === 'horns')
    back += `<path ${ol} d="M42 ${T + 8}Q34 ${T - 10} 44 ${T - 18}Q44 ${T - 4} 52 ${T + 4}Z" fill="#fff1d6"/><path ${ol} d="M78 ${T + 8}Q86 ${T - 10} 76 ${T - 18}Q76 ${T - 4} 68 ${T + 4}Z" fill="#fff1d6"/>`;
  // feet + arms
  back += `<ellipse ${ol} cx="44" cy="108" rx="11" ry="7" fill="${shadeFill}"/><ellipse ${ol} cx="76" cy="108" rx="11" ry="7" fill="${shadeFill}"/>`;
  back += `<ellipse ${ol} cx="22" cy="84" rx="7" ry="11" transform="rotate(25 22 84)" fill="${fill}"/><ellipse ${ol} cx="98" cy="84" rx="7" ry="11" transform="rotate(-25 98 84)" fill="${fill}"/>`;

  // body with Kenney-like shading: shade fill, base offset copy, highlight
  bodyIn += `<path d="${B.d}" fill="${shadeFill}"/><g clip-path="url(#${id}c)"><path d="${B.d}" fill="${fill}" transform="translate(-6 -6)"/>`;
  if (g.pattern === 'belly')
    bodyIn += `<ellipse cx="57" cy="94" rx="24" ry="18" fill="${g.material === 'none' ? light : '#ffffff'}" opacity="${g.material === 'none' ? 1 : 0.35}"/>`;
  if (g.pattern === 'spots')
    for (let i = 0; i < 6; i++)
      bodyIn += `<circle cx="${30 + r() * 60}" cy="${T + 14 + r() * 60}" r="${4 + r() * 6}" fill="${sec}"/>`;
  if (g.pattern === 'stripes')
    for (let i = 0; i < 4; i++)
      bodyIn += `<rect x="${18 + i * 24}" y="${T - 10}" width="9" height="40" rx="4" fill="${sec}" transform="rotate(${12} 60 ${T})"/>`;
  if (g.pattern === 'patch')
    bodyIn += `<ellipse cx="${pick(r, [42, 78])}" cy="${B.eye}" rx="18" ry="15" fill="${sec}"/>`;
  if (g.material === 'galaxy')
    for (let i = 0; i < 14; i++)
      bodyIn += `<circle cx="${24 + r() * 72}" cy="${T + 6 + r() * 76}" r="${0.8 + r() * 1.6}" fill="#fff" opacity="${0.5 + r() * 0.5}"/>`;
  bodyIn += `<ellipse cx="44" cy="${T + 16}" rx="12" ry="7" fill="#fff" opacity=".45" transform="rotate(-25 44 ${T + 16})"/><circle cx="34" cy="${T + 28}" r="3" fill="#fff" opacity=".45"/></g>`;
  bodyIn += `<path ${ol} d="${B.d}" fill="none"/>`;

  // face
  const E = B.eye,
    eye = (x: number, y: number, r0: number) => {
      const rr = r0 * eyeScale;
      return `<g class="blink"><circle ${ol} cx="${x}" cy="${y}" r="${rr}" fill="#fff"/><circle cx="${x + rr * 0.15}" cy="${y + rr * 0.12}" r="${rr * 0.55}" fill="#2a2238"/><circle cx="${x + rr * 0.35}" cy="${y - rr * 0.2}" r="${rr * 0.2}" fill="#fff"/></g>`;
    };
  let face = '';
  if (eyes === 'two') face += eye(46, E, 9) + eye(74, E, 9);
  if (eyes === 'one') face += eye(60, E, 14);
  if (eyes === 'three') face += eye(44, E + 2, 8) + eye(76, E + 2, 8) + eye(60, E - 12, 7);
  if (eyes === 'sleepy')
    face += `<path d="M38 ${E}Q46 ${E + 6} 54 ${E}" fill="none" stroke="#2a2238" stroke-width="${lw}" stroke-linecap="round"/><path d="M66 ${E}Q74 ${E + 6} 82 ${E}" fill="none" stroke="#2a2238" stroke-width="${lw}" stroke-linecap="round"/>`;
  const M = E + 19;
  if (g.mouth === 'smile')
    face += `<path d="M50 ${M}Q60 ${M + 9} 70 ${M}" fill="none" stroke="#2a2238" stroke-width="${lw}" stroke-linecap="round"/>`;
  if (g.mouth === 'open')
    face += `<path d="M48 ${M - 2}Q60 ${M - 2} 72 ${M - 2}Q70 ${M + 14} 60 ${M + 14}Q50 ${M + 14} 48 ${M - 2}Z" fill="#2a2238"/><ellipse cx="60" cy="${M + 10}" rx="6" ry="3.5" fill="#ff7a9a"/>`;
  if (g.mouth === 'fang')
    face += `<path d="M48 ${M}Q60 ${M + 8} 72 ${M}" fill="none" stroke="#2a2238" stroke-width="${lw}" stroke-linecap="round"/><path d="M53 ${M + 3}L56 ${M + 10}L59 ${M + 4.5}Z" fill="#fff" stroke="#2a2238" stroke-width="1.5"/>`;
  if (g.mouth === 'tongue')
    face += `<path d="M50 ${M}Q60 ${M + 8} 70 ${M}" fill="none" stroke="#2a2238" stroke-width="${lw}" stroke-linecap="round"/><path d="M58 ${M + 4}Q58 ${M + 13} 64 ${M + 12}Q68 ${M + 10} 66 ${M + 3}Z" fill="#ff7a9a"/>`;
  face += `<ellipse cx="${eyes === 'one' ? 40 : 34}" cy="${E + 10}" rx="6" ry="3.5" fill="#ff7a9a" opacity=".5"/><ellipse cx="${eyes === 'one' ? 80 : 86}" cy="${E + 10}" rx="6" ry="3.5" fill="#ff7a9a" opacity=".5"/>`;

  // front parts
  if (g.top === 'antenna')
    front += `<g class="antball"><path d="M60 ${T + 2}Q58 ${T - 10} 62 ${T - 18}" fill="none" stroke="${shadeFill}" stroke-width="4" stroke-linecap="round"/><circle ${ol} cx="62" cy="${T - 20}" r="6" fill="${sec}"/></g>`;
  if (g.rarePart === 'crystal') {
    defs += crystalGradient(id);
    front += `<path ${ol} d="M40 ${T + 10}L34 ${T - 20}L50 ${T + 4}Z" fill="url(#${id}x)"/><path d="M38 ${T + 4}L35 ${T - 12}L42 ${T + 2}Z" fill="#fff" opacity=".7"/><path ${ol} d="M80 ${T + 10}L86 ${T - 20}L70 ${T + 4}Z" fill="url(#${id}x)"/><path ${ol} d="M56 ${T + 2}L60 ${T - 14}L64 ${T + 2}Z" fill="url(#${id}x)"/>`;
  }
  if (g.rarePart === 'halo')
    front += `<g class="halo"><ellipse cx="60" cy="${T - 14}" rx="20" ry="6" fill="none" stroke="#ffd23f" stroke-width="5"/><ellipse cx="60" cy="${T - 14}" rx="20" ry="6" fill="none" stroke="#fff6c2" stroke-width="1.5"/></g>`;
  if (g.aura || g.material !== 'none') front += sparkles(r);

  front += renderAccessory(g.accessory, { ol, top: T, eyes: monstroEyePoints(g.body, eyes === 'sleepy' ? 'two' : g.eyes).slice(0, 2) });
  return `<defs>${defs}</defs><ellipse cx="60" cy="114" rx="34" ry="5" fill="#000" opacity=".1"/>${scaleAroundFeet(`${back}<g class="pet-body ${cls}">${bodyIn}${face}</g>${front}`, bodyScale)}`;
}
