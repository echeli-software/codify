/** Shared drawing bits for habitats and frames (120×120 space, pet outline style). */

export const OUTLINE = '#2a2238';

/** Pet outline: `class="ol"` picks up the pet stylesheet; the attributes keep it legible without it. */
export const OL = `class="ol" stroke="${OUTLINE}" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round"`;
export const olw = (w: number): string =>
  `class="ol" stroke="${OUTLINE}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

export interface DrawOpts {
  /** Prefix for every id the art defines (gradients, clip paths). */
  idPrefix: string;
}

/** Linear mix of two #rrggbb colours (p=0 → a, 1 → b). */
export function mixHex(a: string, b: string, p: number): string {
  const n = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const c = (i: number) =>
    Math.round(n(a, i) + (n(b, i) - n(a, i)) * p)
      .toString(16)
      .padStart(2, '0');
  return `#${c(0)}${c(1)}${c(2)}`;
}

/** The one shade tone of the avatar part kit: mix(hex, #1b1030, .25). */
export const shadeOf = (hex: string): string => mixHex(hex, '#1b1030', 0.25);

/**
 * Pixel art from a bitmap (copied from the avatar part helpers, which Task 23
 * deletes): each character is one `s`-unit cell coloured by `palette`.
 */
export function pixelArt(
  rows: readonly string[],
  palette: Record<string, string>,
  x0: number,
  y0: number,
  s: number,
  outline: string,
  olWidth: number,
  olAttrs = `stroke="${outline}" stroke-width="${olWidth}" stroke-linejoin="round" stroke-linecap="round"`,
): string {
  const cells = rows;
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
  return fills + `<path d="${edges}" fill="none" ${olAttrs}/>`;
}
