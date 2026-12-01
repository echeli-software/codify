// Pet accessories, ported verbatim from the pet prototype (core.js ACC +
// catalog.js). Each draws in front of the pet; `top` is the head line of the
// body it sits on. Pets never grip props (spec §7.4): items rest on the
// head, neck or beside the feet.

import type { PetAccessory } from './pet-art.types.js';

export interface AccessoryKit {
  /** Outline attribute (`class="ol"`). */
  ol: string;
  /** Y of the top of the head. */
  top: number;
}

type AccessoryFn = (k: AccessoryKit) => string;

export const ACCESSORIES: Record<Exclude<PetAccessory, 'none'>, AccessoryFn> = {
  bandana: (k) =>
    `<path ${k.ol} d="M22 100Q60 114 98 100L98 108Q60 122 22 108Z" fill="#16a34a"/><path d="M28 104L34 110L40 104L46 110L52 104L58 110L64 104L70 110L76 104L82 110L88 104L94 110" fill="none" stroke="#facc15" stroke-width="2.5"/>`,
  laranja: (k) =>
    `<circle ${k.ol} cx="60" cy="${k.top - 8}" r="11" fill="#ff9a1f"/><path d="M60 ${k.top - 19}Q66 ${k.top - 28} 72 ${k.top - 22}Q66 ${k.top - 18} 60 ${k.top - 19}Z" fill="#22c55e" ${k.ol}/>`,
  bruxa: (k) =>
    `<ellipse ${k.ol} cx="60" cy="${k.top + 4}" rx="34" ry="7" fill="#2a2238"/><path ${k.ol} d="M42 ${k.top + 2}Q50 ${k.top - 20} 62 ${k.top - 34}Q64 ${k.top - 14} 78 ${k.top + 2}Z" fill="#3b2a5a"/><rect x="46" y="${k.top - 4}" width="30" height="5" fill="#ffb347"/>`,
  gorro: (k) =>
    `<path ${k.ol} d="M30 ${k.top + 14}Q32 ${k.top - 14} 60 ${k.top - 16}Q88 ${k.top - 14} 90 ${k.top + 14}Z" fill="#ef4444"/><rect ${k.ol} x="28" y="${k.top + 8}" width="64" height="10" rx="5" fill="#fff"/><circle ${k.ol} cx="60" cy="${k.top - 18}" r="7" fill="#fff"/>`,
  fone: (k) =>
    `<path d="M22 ${k.top + 30}Q22 ${k.top - 14} 60 ${k.top - 14}Q98 ${k.top - 14} 98 ${k.top + 30}" fill="none" stroke="#2a2238" stroke-width="6"/><rect ${k.ol} x="12" y="${k.top + 22}" width="14" height="22" rx="6" fill="#22c55e"/><rect ${k.ol} x="94" y="${k.top + 22}" width="14" height="22" rx="6" fill="#22c55e"/>`,
  coroa: (k) =>
    `<path ${k.ol} d="M42 ${k.top + 2}L44 ${k.top - 14}L52 ${k.top - 4}L60 ${k.top - 18}L68 ${k.top - 4}L76 ${k.top - 14}L78 ${k.top + 2}Z" fill="#ffd23f"/><circle cx="60" cy="${k.top - 8}" r="2.5" fill="#ff6f6f"/>`,
  laco: (k) =>
    `<path ${k.ol} d="M76 ${k.top + 6}L64 ${k.top - 4}L64 ${k.top + 16}Z" fill="#ff5fa2"/><path ${k.ol} d="M76 ${k.top + 6}L88 ${k.top - 4}L88 ${k.top + 16}Z" fill="#ff5fa2"/><circle ${k.ol} cx="76" cy="${k.top + 6}" r="4" fill="#ff8fcf"/>`,
  flor: (k) => {
    let o = '';
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      o += `<circle ${k.ol} cx="${(42 + Math.cos(a) * 6).toFixed(1)}" cy="${(k.top + 6 + Math.sin(a) * 6).toFixed(1)}" r="4.5" fill="#fff"/>`;
    }
    return o + `<circle cx="42" cy="${k.top + 6}" r="3.5" fill="#ffc83d"/>`;
  },
  estrela: (k) =>
    `<path ${k.ol} d="M78 ${k.top - 6}L81 ${k.top + 1}L88 ${k.top + 1}L82.5 ${k.top + 5.5}L84.5 ${k.top + 12.5}L78 ${k.top + 8.5}L71.5 ${k.top + 12.5}L73.5 ${k.top + 5.5}L68 ${k.top + 1}L75 ${k.top + 1}Z" fill="#ffd23f"/>`,
  cartola: (k) =>
    `<rect ${k.ol} x="44" y="${k.top - 24}" width="32" height="24" rx="3" fill="#2a2238"/><rect x="45" y="${k.top - 8}" width="30" height="5" fill="#ffd23f"/><ellipse ${k.ol} cx="60" cy="${k.top + 1}" rx="26" ry="5" fill="#2a2238"/>`,
  carnaval: (k) =>
    `<path ${k.ol} d="M60 ${k.top + 2}Q48 ${k.top - 20} 44 ${k.top - 26}Q58 ${k.top - 18} 60 ${k.top + 2}Z" fill="#22c55e"/><path ${k.ol} d="M60 ${k.top + 2}Q58 ${k.top - 26} 60 ${k.top - 32}Q66 ${k.top - 20} 60 ${k.top + 2}Z" fill="#facc15"/><path ${k.ol} d="M60 ${k.top + 2}Q72 ${k.top - 20} 76 ${k.top - 26}Q62 ${k.top - 18} 60 ${k.top + 2}Z" fill="#3b82f6"/><rect ${k.ol} x="40" y="${k.top - 1}" width="40" height="6" rx="3" fill="#ff5fa2"/>`,
  folhas: (k) =>
    `<path ${k.ol} d="M34 ${k.top + 8}Q38 ${k.top - 6} 50 ${k.top - 2}Q44 ${k.top + 8} 34 ${k.top + 8}Z" fill="#4ade80"/><path ${k.ol} d="M86 ${k.top + 8}Q82 ${k.top - 6} 70 ${k.top - 2}Q76 ${k.top + 8} 86 ${k.top + 8}Z" fill="#4ade80"/><path ${k.ol} d="M52 ${k.top}Q60 ${k.top - 16} 68 ${k.top}Q60 ${k.top + 4} 52 ${k.top}Z" fill="#22c55e"/>`,
  // Brazil: football at its feet
  c_br: (k) =>
    `<g class="ball"><circle ${k.ol} cx="102" cy="104" r="11" fill="#fff"/><path d="M102 98L107 101.5L105 107H99L97 101.5Z" fill="#2a2238"/><path d="M102 93V98M107 101.5L112 99M105 107L108 112M99 107L96 112M97 101.5L92 99" stroke="#2a2238" stroke-width="1.4"/></g>`,
  // Mexico: cempasúchil (marigold) flower crown
  c_mx: (k) => {
    let o = '';
    (
      [
        [36, 10],
        [46, 3],
        [60, 0],
        [74, 3],
        [84, 10],
      ] as const
    ).forEach(([x, dy]) => {
      const y = k.top + 6 - dy;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        o += `<circle cx="${(x + Math.cos(a) * 4).toFixed(1)}" cy="${(y + Math.sin(a) * 4).toFixed(1)}" r="3.6" fill="#ff9a1f" ${k.ol}/>`;
      }
      o += `<circle cx="${x}" cy="${y}" r="3" fill="#e8590c"/>`;
    });
    return o;
  },
  // Japan: maneki-neko red collar with a golden bell
  c_jp: (k) =>
    `<path ${k.ol} d="M32 90Q60 102 88 90L88 97Q60 109 32 97Z" fill="#dc2626"/><circle ${k.ol} cx="60" cy="104" r="6" fill="#ffd23f"/><path d="M57 105H63M60 105V109" stroke="#2a2238" stroke-width="1.3"/>`,
  // Greece: olive wreath
  c_gr: (k) => {
    let o = `<path d="M34 ${k.top + 12}Q40 ${k.top - 6} 60 ${k.top - 6}Q80 ${k.top - 6} 86 ${k.top + 12}" fill="none" stroke="#6b7f2a" stroke-width="2"/>`;
    for (let i = 0; i < 6; i++) {
      const t = i / 5,
        xl = 34 + t * 24,
        yl = k.top + 12 - Math.sin((t * Math.PI) / 2) * 16;
      o += `<ellipse ${k.ol} cx="${xl.toFixed(1)}" cy="${yl.toFixed(1)}" rx="5" ry="2.6" fill="#84a33a" transform="rotate(${(-60 + t * 55).toFixed(0)} ${xl.toFixed(1)} ${yl.toFixed(1)})"/><ellipse ${k.ol} cx="${(120 - xl).toFixed(1)}" cy="${yl.toFixed(1)}" rx="5" ry="2.6" fill="#84a33a" transform="rotate(${(60 - t * 55).toFixed(0)} ${(120 - xl).toFixed(1)} ${yl.toFixed(1)})"/>`;
    }
    return o + `<circle cx="60" cy="${k.top - 6}" r="3" fill="#4b5320"/>`;
  },
  // China: red paper lantern
  c_cn: (k) =>
    `<g class="lantern"><path d="M104 64V76" stroke="#2a2238" stroke-width="1.6"/><rect ${k.ol} x="98" y="74" width="12" height="4" rx="1.5" fill="#ffd23f"/><ellipse ${k.ol} cx="104" cy="88" rx="11" ry="12" fill="#e11d48"/><path d="M98 80Q96 88 98 96M110 80Q112 88 110 96M104 76V100" fill="none" stroke="#9f1239" stroke-width="1.3"/><rect ${k.ol} x="98" y="98" width="12" height="4" rx="1.5" fill="#ffd23f"/><path d="M104 102V110" stroke="#ffd23f" stroke-width="2.5" stroke-linecap="round"/></g>`,
  // Costa Rica: a cup of Costa Rican coffee
  c_cr: (k) =>
    `<path d="M14 84Q11 80 14 76M20 84Q17 80 20 76" fill="none" stroke="#c9c2d8" stroke-width="2" stroke-linecap="round"/><path ${k.ol} d="M8 88H26L24 104Q17 108 10 104Z" fill="#fff"/><path ${k.ol} d="M26 92Q32 92 31 97Q30 101 25 100" fill="none"/><ellipse cx="17" cy="89" rx="8" ry="1.8" fill="#6f3b1f"/><path d="M11 96H23" stroke="#e11d48" stroke-width="2.5"/>`,
};

export function renderAccessory(accessory: PetAccessory, k: AccessoryKit): string {
  return accessory === 'none' ? '' : ACCESSORIES[accessory](k);
}
