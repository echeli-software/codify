import { AVATAR_PARTS } from '@codify/domain';
import { AVATAR_PART_ART } from './avatar-parts.registry.js';
import { renderPartThumbnailSvg } from './part-thumbnail.js';

const HEAD = 'viewBox="0 0 762 762"';

describe('renderPartThumbnailSvg', () => {
  it('crops head slots to the head box', () => {
    const svg = renderPartThumbnailSvg('part:hat.wizard');
    expect(svg).toMatch(/^<svg[^>]*viewBox="32 0 192 182"/);
    expect(svg).toContain('class="cdf-avatar-art"');
    expect(svg).toContain(HEAD);
  });

  it('shows a background alone, full canvas, with no head', () => {
    const svg = renderPartThumbnailSvg('part:background.sky');
    expect(svg).toMatch(/^<svg[^>]*viewBox="0 0 256 256"/);
    expect(svg).not.toContain(HEAD);
  });

  it('crops torso, held and back slots differently', () => {
    const vb = (t: string) =>
      /viewBox="([^"]+)"/.exec(renderPartThumbnailSvg(t) ?? '')?.[1];
    const views = new Set(
      ['part:held.mug', 'part:hat.wizard', 'part:background.sky'].map(vb),
    );
    expect(views.size).toBe(3);
  });

  it('is null for non-part tokens and unknown keys', () => {
    expect(renderPartThumbnailSvg('part:nope')).toBeNull();
    expect(renderPartThumbnailSvg('emoji:🐱')).toBeNull();
    expect(renderPartThumbnailSvg('color:#fff')).toBeNull();
  });

  it('memoises by token', () => {
    expect(renderPartThumbnailSvg('part:held.mug')).toBe(
      renderPartThumbnailSvg('part:held.mug'),
    );
  });

  it('renders every registered part', () => {
    for (const key of Object.keys(AVATAR_PART_ART)) {
      if (!Object.hasOwn(AVATAR_PARTS, key)) continue;
      expect(renderPartThumbnailSvg(`part:${key}`)).toContain('<svg');
    }
  });
});
