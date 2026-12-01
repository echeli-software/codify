// Material fills (gold / galaxy / holo), aura gradient and sparkles shared by
// the monstro and species renderers. Ported from the pet prototype.

import { mix, SHADE_TO } from './color.js';
import type { PetMaterial } from './pet-art.types.js';

export interface MaterialPaint {
  /** Gradient definitions to append to `<defs>`. */
  defs: string;
  /** Body fill: the base colour or `url(#<id>m)`. */
  fill: string;
  /** Darker fill for the body's shading layer, feet and limbs. */
  shadeFill: string;
  /** Extra class on the `.pet-body` group (`holo` animates hue). */
  cls: string;
}

export function materialPaint(material: PetMaterial, id: string, c1: string): MaterialPaint {
  if (material === 'gold')
    return {
      defs: `<linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#ffd23f"/><stop offset="1" stop-color="#d98b00"/></linearGradient>`,
      fill: `url(#${id}m)`,
      shadeFill: '#b86e00',
      cls: '',
    };
  if (material === 'galaxy')
    return {
      defs: `<radialGradient id="${id}m" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#7c5cff"/><stop offset=".6" stop-color="#3b1d8f"/><stop offset="1" stop-color="#160b3d"/></radialGradient>`,
      fill: `url(#${id}m)`,
      shadeFill: '#120833',
      cls: '',
    };
  if (material === 'holo')
    return {
      defs: `<linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9ad5"/><stop offset=".35" stop-color="#9ad7ff"/><stop offset=".7" stop-color="#b6ffb0"/><stop offset="1" stop-color="#ffe39a"/></linearGradient>`,
      fill: `url(#${id}m)`,
      shadeFill: '#9b8cff',
      cls: 'holo',
    };
  return { defs: '', fill: c1, shadeFill: mix(c1, SHADE_TO, 0.28), cls: '' };
}

export const auraGradient = (id: string, material: PetMaterial) =>
  `<radialGradient id="${id}a"><stop offset=".55" stop-color="${material === 'gold' ? '#ffd23f' : '#b59bff'}" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`;

export const crystalGradient = (id: string) =>
  `<linearGradient id="${id}x" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0fbff"/><stop offset="1" stop-color="#38bdf8"/></linearGradient>`;

/** Four twinkling sparkles, positioned by `r` (seeded). */
export function sparkles(r: () => number): string {
  let out = '';
  for (let i = 0; i < 4; i++) {
    const x = 10 + r() * 100,
      y = 10 + r() * 80,
      s = 3 + r() * 3;
    out += `<path class="spark" style="animation-delay:${(r() * 1.8).toFixed(2)}s" d="M${x} ${y - s * 2}L${x + s * 0.5} ${y - s * 0.5}L${x + s * 2} ${y}L${x + s * 0.5} ${y + s * 0.5}L${x} ${y + s * 2}L${x - s * 0.5} ${y + s * 0.5}L${x - s * 2} ${y}L${x - s * 0.5} ${y - s * 0.5}Z" fill="#fff6c2"/>`;
  }
  return out;
}
