/**
 * Drawing helpers shared by the part files: outlined thick strokes and
 * outlined pixel-art sprites, both to the part art rules.
 */
import type { PartKit } from '../avatar-parts.registry.js';
import { ol } from './basics.js';

/** An outlined thick line: an outline stroke, then the colour inside it. */
export const tube = (d: string, k: PartKit, color: string, w: number): string =>
  `<path d="${d}" fill="none" stroke="${k.outline}" stroke-width="${w + 4.8}" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

/**
 * Pixel art from a bitmap: each character of `rows` is one `s`-unit cell,
 * coloured by `palette` (`.` is empty). Runs of one colour are merged into
 * single rects, and the outline traces only the cells' outer edges, so the
 * shape reads as one sprite. `mirror` flips it horizontally.
 */
export function pixelArt(
  k: PartKit,
  rows: readonly string[],
  palette: Record<string, string>,
  x0: number,
  y0: number,
  s: number,
  mirror = false,
): string {
  const cells = mirror ? rows.map((r) => [...r].reverse().join('')) : rows;
  const on = (r: number, c: number) =>
    r >= 0 && r < cells.length && c >= 0 && (cells[r][c] ?? '.') !== '.';
  let fills = '';
  let edges = '';
  cells.forEach((row, r) => {
    const y = y0 + r * s;
    for (let c = 0; c < row.length; ) {
      const ch = row[c];
      let e = c;
      while (e < row.length && row[e] === ch) e++;
      if (ch !== '.')
        fills += `<rect x="${x0 + c * s}" y="${y}" width="${(e - c) * s}" height="${s}" fill="${palette[ch]}"/>`;
      c = e;
    }
    for (let c = 0; c < row.length; c++) {
      if (!on(r, c)) continue;
      const x = x0 + c * s;
      if (!on(r - 1, c)) edges += `M${x} ${y}h${s}`;
      if (!on(r + 1, c)) edges += `M${x} ${y + s}h${s}`;
      if (!on(r, c - 1)) edges += `M${x} ${y}v${s}`;
      if (!on(r, c + 1)) edges += `M${x + s} ${y}v${s}`;
    }
  });
  return fills + `<path d="${edges}" fill="none" ${ol(k)}/>`;
}
