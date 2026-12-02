import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { IDENTITY_COLORS } from '@codify/domain';
import { contrastRatio } from '@codify/ui-core';

/** Resolve `--cdf-color-surface` for a theme from libs/ui-tokens' _color.scss. */
function surface(theme: 'light' | 'dark'): string {
  const scss = readFileSync(
    join(__dirname, '../../../ui-tokens/src/scss/_color.scss'),
    'utf8',
  );
  const ref = new RegExp(`\\$color-surface-${theme}:\\s*(\\$[\\w-]+|#[0-9a-fA-F]{6})`).exec(scss)?.[1];
  if (!ref) throw new Error(`no surface-${theme} token`);
  if (ref.startsWith('#')) return ref;
  const hex = new RegExp(`\\${ref}:\\s*(#[0-9a-fA-F]{6})`).exec(scss)?.[1];
  if (!hex) throw new Error(`cannot resolve ${ref}`);
  return hex;
}

const rgb = (h: string): number[] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const entries = Object.entries(IDENTITY_COLORS);

describe('identity palette contrast', () => {
  it('every colour is at least 3:1 against the #2a2238 outline', () => {
    for (const [k, hex] of entries)
      expect({ k, r: contrastRatio(hex, '#2a2238') >= 3 }).toEqual({ k, r: true });
  });

  it('every colour is at least 1.25:1 against the light and the dark surface', () => {
    for (const theme of ['light', 'dark'] as const) {
      const bg = surface(theme);
      for (const [k, hex] of entries)
        expect({ theme, k, r: contrastRatio(hex, bg) >= 1.25 }).toEqual({ theme, k, r: true });
    }
  });

  it('every pair differs by at least 40 in RGB Euclidean distance', () => {
    for (let i = 0; i < entries.length; i++)
      for (let j = i + 1; j < entries.length; j++) {
        const a = rgb(entries[i][1]);
        const b = rgb(entries[j][1]);
        const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
        expect({ pair: [entries[i][0], entries[j][0]], ok: d >= 40 }).toEqual({
          pair: [entries[i][0], entries[j][0]],
          ok: true,
        });
      }
  });
});
