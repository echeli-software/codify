import { FRAME_KEYS, HABITAT_KEYS } from '@codify/domain';
import { renderCosmeticThumbnailSvg } from '../cosmetic-thumbnail.js';
import { renderFrameSvg } from '../frames/frames.js';
import { renderHabitatSvg } from './index.js';

const wrap = (inner: string): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">${inner}</svg>`;

function assertWellFormed(inner: string, what: string): void {
  const svg = inner.startsWith('<svg') ? inner : wrap(inner);
  expect({ what, bad: /<script|<foreignObject|\son[a-z]+\s*=|href\s*=\s*"(?!#)/i.test(svg) }).toEqual({ what, bad: false });
  // balanced, parseable XML
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
  expect({ what, err: doc.getElementsByTagName('parsererror').length }).toEqual({ what, err: 0 });
  expect({ what, text: /<text/i.test(svg) }).toEqual({ what, text: false });
}

describe('habitats and frames', () => {
  it('renders every HABITAT_KEYS and FRAME_KEYS entry as well-formed SVG with no <script>, <foreignObject>, on* attributes or external href', () => {
    for (const k of HABITAT_KEYS) assertWellFormed(renderHabitatSvg(k), k);
    for (const k of FRAME_KEYS) assertWellFormed(renderFrameSvg(k), k);
  });

  it('ids are prefixed (two habitats on one page do not collide)', () => {
    for (const k of HABITAT_KEYS) {
      const a = renderHabitatSvg(k, { idPrefix: 'a' });
      const b = renderHabitatSvg(k, { idPrefix: 'b' });
      const ids = [...a.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
      for (const id of ids) expect(id.startsWith('a')).toBe(true);
      for (const id of [...b.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])) expect(ids).not.toContain(id);
      // every url(#…) points at a defined id
      for (const m of a.matchAll(/url\(#([^)]+)\)/g)) expect(ids).toContain(m[1]);
    }
    // the habitats that define gradients really do
    expect(renderHabitatSvg('space', { idPrefix: 'x' })).toContain('id="x-');
    // default prefixes differ between calls
    expect(renderHabitatSvg('reef')).not.toBe(renderHabitatSvg('reef'));
    for (const k of FRAME_KEYS) {
      const ids = [...renderFrameSvg(k, { idPrefix: 'f' }).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
      for (const id of ids) expect(id.startsWith('f')).toBe(true);
    }
  });

  it('frames are rings: transparent centre, ink only within 8 units of the edge', () => {
    for (const k of FRAME_KEYS) {
      const svg = renderFrameSvg(k);
      // no full-bleed fills
      expect(svg).not.toMatch(/<rect width="120" height="120"/);
      for (const m of svg.matchAll(/<(?:rect|circle|ellipse)\b[^>]*>/g)) {
        const n = (a: string) => Number(new RegExp(`\\s${a}="(-?[\\d.]+)"`).exec(m[0])?.[1]);
        const cx = n('x') + (n('width') || 0) / 2 || n('cx');
        const cy = n('y') + (n('height') || 0) / 2 || n('cy');
        const edge = Math.min(cx, cy, 120 - cx, 120 - cy);
        expect({ k, tag: m[0], edge: edge <= 8 }).toEqual({ k, tag: m[0], edge: true });
      }
    }
  });
});

describe('ported backgrounds keep their shapes', () => {
  // The equality-with-original-part check ran while avatar/** existed (F30);
  // the snapshot now pins the ported art.
  it('snapshot of the 5 ported habitats and ember valley', () => {
    for (const k of ['sky', 'castle', 'night-city', 'arcade', 'stage', 'ember-valley'] as const)
      expect(renderHabitatSvg(k, { idPrefix: 'snap' })).toMatchSnapshot(k);
  });

  it('ember valley carries the hat.blaze flame colours', () => {
    const svg = renderHabitatSvg('ember-valley');
    expect(svg).toContain('#ff7a1a');
    expect(svg).toContain('#ffd23f');
  });
});

describe('renderCosmeticThumbnailSvg', () => {
  it('draws habitat, frame, trick and petacc tokens as full <svg>', () => {
    for (const t of ['habitat:sky', 'habitat:ember-valley', 'frame:laurel', 'trick:spin', 'trick:sparkle', 'petacc:laco']) {
      const svg = renderCosmeticThumbnailSvg(t) as string;
      expect(svg).toMatch(/^<svg /);
      assertWellFormed(svg, t);
    }
    expect(renderCosmeticThumbnailSvg('trick:spin')).not.toBe(renderCosmeticThumbnailSvg('trick:flip'));
  });

  it('thumbnail returns null for part:, emoji:, color:, uploads', () => {
    for (const t of ['part:hat.cap', 'emoji:🎉', 'color:#ff0000', 'https://x.test/a.png', 'asset-123', 'habitat:nope', 'frame:', '', 'petacc:bruxa'])
      expect(renderCosmeticThumbnailSvg(t)).toBeNull();
  });
});
