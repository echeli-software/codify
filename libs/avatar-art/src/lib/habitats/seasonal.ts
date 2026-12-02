/** Seasonal habitats drawn natively on 120×120. */
import { OL, olw, type DrawOpts } from './kit.js';

const ground = (d: string, fill: string): string =>
  `<path d="${d}" fill="${fill}" ${OL}/>`;

export function pumpkinPatch(): string {
  const pumpkin = (x: number, y: number, r: number) =>
    `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.8}" fill="#f07a1a" ${OL}/>` +
    `<path d="M${x} ${y - r * 0.8}v${-r * 0.35}" stroke="#3f7d2c" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="M${x - r * 0.3} ${y - r * 0.7}Q${x - r * 0.35} ${y + r * 0.7} ${x - r * 0.1} ${y + r * 0.78}M${x + r * 0.3} ${y - r * 0.7}Q${x + r * 0.35} ${y + r * 0.7} ${x + r * 0.1} ${y + r * 0.78}" fill="none" stroke="#c4560a" stroke-width="1"/>`;
  return (
    `<rect width="120" height="120" fill="#f6b072"/>` +
    `<path d="M0 0H120V44Q60 30 0 46Z" fill="#c76a8b"/>` +
    `<circle cx="22" cy="24" r="10" fill="#fff0b8" ${OL}/>` +
    `<path d="M80 18q5 -6 10 0q-5 -2 -10 0M96 30q4 -5 8 0q-4 -2 -8 0" fill="#2a2238"/>` +
    ground('M-4 124V84Q30 72 60 82T124 78V124Z', '#7a8f3a') +
    pumpkin(22, 100, 12) +
    pumpkin(96, 98, 10) +
    pumpkin(100, 112, 7) +
    pumpkin(12, 114, 6)
  );
}

export function snowyVillage(): string {
  const house = (x: number, y: number, w: number, c: string) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${w * 0.7}" fill="${c}" ${OL}/>` +
    `<path d="M${x - 3} ${y}L${x + w / 2} ${y - w * 0.5}L${x + w + 3} ${y}Z" fill="#fff" ${OL}/>` +
    `<rect x="${x + w * 0.38}" y="${y + w * 0.3}" width="${w * 0.24}" height="${w * 0.4}" fill="#ffd23f" ${olw(0.8)}/>`;
  const flakes = [
    [14, 12],
    [40, 24],
    [70, 8],
    [98, 20],
    [112, 40],
    [26, 44],
    [84, 52],
  ]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4" fill="#fff"/>`)
    .join('');
  return (
    `<rect width="120" height="120" fill="#9db9d8"/>` +
    flakes +
    house(8, 70, 28, '#b5533c') +
    house(78, 66, 32, '#4f77b0') +
    ground('M-4 124V94Q30 84 60 92T124 88V124Z', '#f4f8fc') +
    `<path d="M56 100L62 80L68 100Z" fill="#2f8f46" ${OL}/><path d="M58 90L62 74L66 90Z" fill="#3f9e4d" ${olw(0.8)}/>`
  );
}

export function fireworks(): string {
  const burst = (x: number, y: number, r: number, c: string) => {
    const rays = Array.from({ length: 8 }, (_, i) => {
      const a = (Math.PI / 4) * i;
      return `M${(x + Math.cos(a) * r * 0.35).toFixed(1)} ${(y + Math.sin(a) * r * 0.35).toFixed(1)}L${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`;
    }).join('');
    return `<path d="${rays}" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="2.4" fill="${c}"/>`;
  };
  return (
    `<rect width="120" height="120" fill="#251645"/>` +
    burst(34, 34, 18, '#ffd23f') +
    burst(86, 26, 14, '#ff4fa3') +
    burst(70, 62, 10, '#22d3ee') +
    `<path d="M0 104H10V92H22V100H34V88H48V104H64V94H80V102H96V90H108V104H120V120H0Z" fill="#150c2c" ${OL}/>`
  );
}

export function carnival(): string {
  const bunting = Array.from({ length: 6 }, (_, i) => {
    const x = 4 + i * 20;
    return `<path d="M${x} 10L${x + 10} 24L${x + 20} 10Z" fill="${['#ffd23f', '#22d3ee', '#fff', '#a3e635', '#ff4fa3', '#ffd23f'][i]}" ${olw(1)}/>`;
  }).join('');
  const ball = (x: number, y: number, c: string) =>
    `<circle cx="${x}" cy="${y}" r="5" fill="${c}" ${olw(1)}/><path d="M${x} ${y - 5}v-9" stroke="#2a2238" stroke-width="0.9"/>`;
  return (
    `<rect width="120" height="120" fill="#ff7fb5"/>` +
    `<path d="M0 0H120V10H0Z" fill="#c2245f"/>` +
    `<path d="M0 10Q60 18 120 10" fill="none" ${olw(1)}/>` +
    bunting +
    ball(30, 52, '#ffd23f') +
    ball(92, 46, '#22d3ee') +
    ball(60, 38, '#a3e635') +
    `<path d="M0 120V96H120V120Z" fill="#ffd23f" ${OL}/>` +
    `<path d="M12 96V120M36 96V120M60 96V120M84 96V120M108 96V120" stroke="#e8761c" stroke-width="5"/>`
  );
}

export function codeFest(): string {
  const tile = (x: number, y: number, c: string, glyph: string) =>
    `<rect x="${x}" y="${y}" width="26" height="22" rx="3" fill="#0f172a" ${OL}/>` +
    `<path d="${glyph}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
  return (
    `<rect width="120" height="120" fill="#1f8f78"/>` +
    `<path d="M0 0H120V40Q60 28 0 42Z" fill="#2fbf9b"/>` +
    tile(10, 14, '#22d3ee', `M${10 + 9} 20l-5 5 5 5M${10 + 17} 20l5 5-5 5`) +
    tile(48, 8, '#a3e635', `M${48 + 6} 26h6v-8h6v8h6`) +
    tile(84, 18, '#ffd23f', `M${84 + 7} 24h12M${84 + 7} 30h8`) +
    `<path d="M20 70l4 -6 4 6M58 66l4 -6 4 6M96 72l4 -6 4 6" fill="none" stroke="#fff3b0" stroke-width="1.6" stroke-linecap="round"/>` +
    `<path d="M0 120V96H120V120Z" fill="#14604f" ${OL}/>` +
    `<circle cx="16" cy="104" r="3" fill="#ff4fa3" ${olw(0.8)}/><circle cx="104" cy="108" r="3" fill="#ffd23f" ${olw(0.8)}/>`
  );
}

export function springMeadow(o: DrawOpts): string {
  const g = `${o.idPrefix}-sky`;
  const flower = (x: number, y: number, c: string) =>
    `<path d="M${x} ${y}V${y + 10}" stroke="#3f8f3a" stroke-width="1.6"/>` +
    [0, 72, 144, 216, 288]
      .map(
        (a) =>
          `<circle cx="${(x + Math.cos((a * Math.PI) / 180) * 3.2).toFixed(1)}" cy="${(y + Math.sin((a * Math.PI) / 180) * 3.2).toFixed(1)}" r="2.4" fill="${c}" ${olw(0.7)}/>`,
      )
      .join('') +
    `<circle cx="${x}" cy="${y}" r="1.8" fill="#ffd23f"/>`;
  return (
    `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a6dcf5"/><stop offset="1" stop-color="#e6f6d8"/></linearGradient></defs>` +
    `<rect width="120" height="120" fill="url(#${g})"/>` +
    `<path d="M16 30h22a6 6 0 0 0-3-10a8 8 0 0 0-14-2a6 6 0 0 0-5 12Z" fill="#fff" ${olw(1)}/>` +
    ground('M-4 124V76Q30 62 60 74T124 68V124Z', '#9bd96a') +
    ground('M-4 124V98Q40 88 70 98T124 94V124Z', '#6cc04a') +
    flower(20, 86, '#ff6b81') +
    flower(52, 80, '#ffffff') +
    flower(96, 84, '#e93d82') +
    flower(30, 108, '#ffd23f') +
    flower(80, 106, '#ffffff')
  );
}
