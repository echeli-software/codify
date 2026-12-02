/** Place habitats drawn natively on 120×120: jungle, reef, library, dev desk, mountain lake, rooftop, space. */
import { OL, olw, type DrawOpts } from './kit.js';

const hill = (d: string, fill: string): string =>
  `<path d="${d}" fill="${fill}" ${OL}/>`;

export function jungle(): string {
  const leaf = (x: number, y: number, r: number, c: string) =>
    `<path d="M${x} ${y}q${r * 0.6} -${r} ${r * 1.4} -${r * 0.4}q-${r * 0.2} ${r} -${r * 1.4} ${r * 0.4}Z" fill="${c}" ${olw(1)} transform="rotate(${r * 6} ${x} ${y})"/>`;
  return (
    `<rect width="120" height="120" fill="#bfe8a8"/>` +
    `<path d="M0 0H120V40Q60 26 0 44Z" fill="#d9f2c0"/>` +
    `<circle cx="96" cy="20" r="8" fill="#fff0a8" ${OL}/>` +
    `<path d="M14 0V70M104 0V60" fill="none" ${olw(5)}/><path d="M14 0V70M104 0V60" fill="none" stroke="#6b4a2b" stroke-width="3.4"/>` +
    leaf(14, 24, 9, '#2f8f46') +
    leaf(14, 44, 8, '#3f9e4d') +
    leaf(104, 20, 9, '#3f9e4d') +
    leaf(104, 40, 8, '#2f8f46') +
    hill('M-4 124V92Q20 78 44 90T90 88T124 84V124Z', '#4fae55') +
    hill('M-4 124V104Q30 96 60 104T124 100V124Z', '#2f8f46') +
    `<circle cx="26" cy="96" r="3" fill="#e5484d" ${olw(0.8)}/><circle cx="96" cy="94" r="3" fill="#ffb224" ${olw(0.8)}/>`
  );
}

export function reef(o: DrawOpts): string {
  const g = `${o.idPrefix}-water`;
  const coral = (x: number, c: string, h: number) =>
    `<path d="M${x} 124V${124 - h}M${x} ${124 - h * 0.6}l-7 -7M${x} ${124 - h * 0.8}l7 -8" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`;
  const fish = (x: number, y: number, c: string) =>
    `<path d="M${x} ${y}q6 -6 12 0q-6 6 -12 0zM${x + 12} ${y}l5 -4v8z" fill="${c}" ${olw(1)}/>`;
  return (
    `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fe3ee"/><stop offset="1" stop-color="#1c8fb0"/></linearGradient></defs>` +
    `<rect width="120" height="120" fill="url(#${g})"/>` +
    `<path d="M10 0L30 120M60 0L48 120M100 0L80 120" stroke="#ffffff" stroke-opacity=".18" stroke-width="6"/>` +
    fish(18, 30, '#ffb224') +
    fish(84, 46, '#e93d82') +
    `<circle cx="36" cy="54" r="2.4" fill="#fff" fill-opacity=".7"/><circle cx="92" cy="22" r="3" fill="#fff" fill-opacity=".7"/>` +
    hill('M-4 124V104Q30 94 60 104T124 100V124Z', '#e8c98f') +
    coral(14, '#ff6b81', 28) +
    coral(104, '#ffb224', 24) +
    coral(30, '#e93d82', 16)
  );
}

export function library(): string {
  const books = (x: number, y: number, n: number) =>
    Array.from({ length: n }, (_, i) => {
      const c = ['#c0262d', '#2f6fb0', '#e0a030', '#3f9e4d', '#7a3fd1'][(i + x) % 5];
      const h = 14 + ((i * 5 + x) % 5);
      return `<rect x="${x + i * 6}" y="${y + 20 - h}" width="5.4" height="${h}" fill="${c}" ${olw(0.9)}/>`;
    }).join('');
  return (
    `<rect width="120" height="120" fill="#e8c9a0"/>` +
    `<rect x="4" y="6" width="112" height="3" fill="#8a5a2b" ${OL}/>` +
    `<rect x="4" y="32" width="112" height="3" fill="#8a5a2b" ${OL}/>` +
    `<rect x="4" y="58" width="112" height="3" fill="#8a5a2b" ${OL}/>` +
    books(8, 12, 7) +
    books(70, 12, 7) +
    books(8, 38, 5) +
    books(78, 38, 6) +
    `<circle cx="60" cy="22" r="9" fill="#fff3b0" ${OL}/><path d="M60 14v8l5 3" fill="none" ${olw(1)}/>` +
    `<path d="M0 120V96H120V120Z" fill="#a9743f" ${OL}/>` +
    `<path d="M0 108H120" stroke="#8a5a2b" stroke-width="1"/>`
  );
}

export function devDesk(): string {
  return (
    `<rect width="120" height="120" fill="#2f3a5c"/>` +
    `<path d="M0 0H120V30H0Z" fill="#38456b"/>` +
    `<rect x="12" y="18" width="40" height="30" rx="3" fill="#0f172a" ${OL}/>` +
    `<path d="M18 26h14M22 32h22M18 38h16" stroke="#22d3ee" stroke-width="2" stroke-linecap="round"/>` +
    `<rect x="62" y="12" width="46" height="36" rx="3" fill="#0f172a" ${OL}/>` +
    `<path d="M68 21h18M72 28h26M68 35h12M84 35h14" stroke="#a3e635" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="M30 48v8M85 48v8" stroke="#2a2238" stroke-width="2.4"/>` +
    `<rect x="0" y="92" width="120" height="28" fill="#8a5a2b" ${OL}/>` +
    `<rect x="96" y="80" width="14" height="12" rx="2" fill="#fff" ${olw(1)}/><path d="M110 83q5 3 0 7" fill="none" ${olw(1)}/>` +
    `<circle cx="10" cy="86" r="3" fill="#ff4fa3" ${OL}/>`
  );
}

export function mountainLake(): string {
  return (
    `<rect width="120" height="120" fill="#bfe3f3"/>` +
    `<circle cx="92" cy="22" r="9" fill="#ffe27a" ${OL}/>` +
    hill('M-4 76L26 28L48 56L70 20L124 76Z', '#7f93b8') +
    `<path d="M26 28L19 40L26 37L32 41ZM70 20L62 34L70 31L77 35Z" fill="#fff" ${olw(0.8)}/>` +
    hill('M-4 124V76Q60 66 124 76V124Z', '#4aa3c2') +
    `<path d="M20 90H50M64 98H100M30 106H70" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/>` +
    hill('M-4 124V108Q30 98 56 110V124Z', '#3f9e4d') +
    hill('M70 124V112Q100 100 124 108V124Z', '#2f8f46')
  );
}

export function rooftop(): string {
  const chimney = (x: number, h: number) =>
    `<rect x="${x}" y="${96 - h}" width="10" height="${h}" fill="#c4543a" ${OL}/>`;
  return (
    `<rect width="120" height="120" fill="#ffb27a"/>` +
    `<path d="M0 0H120V52Q60 36 0 54Z" fill="#ff8a65"/>` +
    `<circle cx="88" cy="46" r="15" fill="#ffe08a" ${OL}/>` +
    chimney(8, 22) +
    chimney(96, 30) +
    `<path d="M0 96L20 78H100L120 96V120H0Z" fill="#a8452f" ${OL}/>` +
    `<path d="M0 104H120M0 112H120" stroke="#8a3524" stroke-width="1"/>` +
    `<path d="M26 22q4 -4 8 0M44 12q4 -4 8 0" fill="none" ${olw(1)}/>`
  );
}

export function space(o: DrawOpts): string {
  const g = `${o.idPrefix}-nebula`;
  const stars = [
    [12, 14],
    [30, 40],
    [52, 10],
    [78, 30],
    [100, 12],
    [108, 48],
    [20, 70],
    [92, 78],
    [44, 56],
  ]
    .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 0.9 : 1.5}" fill="#fff6c8"/>`)
    .join('');
  return (
    `<defs><radialGradient id="${g}" cx=".3" cy=".25" r=".9"><stop offset="0" stop-color="#4b2f8f"/><stop offset="1" stop-color="#14122e"/></radialGradient></defs>` +
    `<rect width="120" height="120" fill="url(#${g})"/>` +
    stars +
    `<circle cx="92" cy="28" r="13" fill="#e0875a" ${OL}/><path d="M80 24q12 6 24 -2M82 34q10 4 20 0" fill="none" stroke="#a8573a" stroke-width="1.6"/>` +
    `<ellipse cx="92" cy="28" rx="21" ry="4.5" fill="none" stroke="#ffd9a0" stroke-width="1.8" transform="rotate(-18 92 28)"/>` +
    `<circle cx="22" cy="40" r="5" fill="#8fd0ff" ${OL}/>` +
    hill('M-4 124V104Q30 92 60 104T124 100V124Z', '#6b6f8f') +
    `<circle cx="30" cy="110" r="3" fill="#575b78"/><circle cx="84" cy="108" r="2.4" fill="#575b78"/>`
  );
}
