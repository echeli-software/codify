import { DEFAULT_AVATAR_CONFIG } from '@codify/ui-core';
import { registerAvatarParts } from './avatar-parts.registry.js';
import { renderAvatarSvg } from './render-avatar.js';

// Record the options handed to DiceBear, while still rendering for real.
const createAvatarCalls: Array<Record<string, unknown>> = [];
jest.mock('@dicebear/core', () => {
  const actual = jest.requireActual('@dicebear/core');
  return {
    ...actual,
    createAvatar: (style: unknown, options: Record<string, unknown>) => {
      createAvatarCalls.push(options);
      return actual.createAvatar(style, options);
    },
  };
});

registerAvatarParts({
  'safety.hair': {
    layer: 'head-front',
    svg: () => `<path data-t="hair-item" d="M80 50h96v10H80z"/>`,
  },
  'safety.hat': {
    layer: 'head-front',
    hidesHair: true,
    svg: () => `<path data-t="hat-item" d="M90 40h76v20H90z"/>`,
  },
});

const cfg = { ...DEFAULT_AVATAR_CONFIG };
const opts = { idPrefix: 's' };
const count = (s: string, sub: string) => s.split(sub).length - 1;

describe('renderAvatarSvg safety', () => {
  beforeEach(() => (createAvatarCalls.length = 0));

  it('HAIR item + hidesHair HAT → exactly one hair (the HAIR part), DiceBear hairProbability 0', () => {
    const svg = renderAvatarSvg(
      cfg,
      {
        HAIR: { spriteAssetId: 'part:safety.hair' },
        HAT: { spriteAssetId: 'part:safety.hat' },
      },
      opts,
    );
    expect(count(svg, 'data-t="hair-item"')).toBe(1);
    expect(count(svg, 'data-t="hat-item"')).toBe(1);
    expect(createAvatarCalls).toHaveLength(1);
    expect(createAvatarCalls[0]['hairProbability']).toBe(0);
    // Without items, DiceBear draws the base hair.
    renderAvatarSvg(cfg, {}, opts);
    expect(createAvatarCalls[1]['hairProbability']).toBe(100);
  });

  it.each(['constructor', 'toString', '__proto__', 'hasOwnProperty'])(
    'rarity %p (inherited key) adds no glow markup',
    (rarity) => {
      const svg = renderAvatarSvg(
        cfg,
        { HAT: { spriteAssetId: 'part:safety.hat', rarity } },
        opts,
      );
      expect(svg).toContain('data-t="hat-item"');
      expect(svg).not.toContain('filter');
      expect(svg).not.toContain('<defs>');
      expect(svg).not.toContain('function');
    },
  );

  it('a real rarity still glows', () => {
    const svg = renderAvatarSvg(
      cfg,
      { HAT: { spriteAssetId: 'part:safety.hat', rarity: 'EPIC' } },
      opts,
    );
    expect(svg).toContain('<filter id="s-glow-EPIC"');
    expect(svg).toContain('filter="url(#s-glow-EPIC)"');
  });

  it.each([
    'javascript:alert(1)',
    '//evil.example/x.png',
    'data:text/html;base64,PHNjcmlwdD4=',
  ])('unsafe imageUrl %p is treated as no image', (imageUrl) => {
    const asset = '01960000-0000-7000-8000-000000000001';
    const svg = renderAvatarSvg(
      cfg,
      {
        HAT: { spriteAssetId: asset, imageUrl },
        BACKGROUND: { spriteAssetId: asset, imageUrl },
        FRAME: { spriteAssetId: asset, imageUrl },
        EMOTE: { spriteAssetId: asset, imageUrl },
      },
      opts,
    );
    expect(svg).not.toContain('<image');
    expect(svg).not.toContain('evil');
    expect(svg).not.toContain('javascript');
    expect(svg).not.toContain('text/html');
  });

  it('safe image URLs render; dev localhost only with allowLocalHttp', () => {
    const asset = '01960000-0000-7000-8000-000000000001';
    const https = renderAvatarSvg(
      cfg,
      { HAT: { spriteAssetId: asset, imageUrl: 'https://cdn.test/hat.png' } },
      opts,
    );
    expect(https).toContain('<image href="https://cdn.test/hat.png"');
    const local = {
      HAT: {
        spriteAssetId: asset,
        imageUrl: 'http://localhost:3000/api/assets/dev/1',
      },
    };
    expect(renderAvatarSvg(cfg, local, opts)).not.toContain('<image');
    expect(
      renderAvatarSvg(cfg, local, { ...opts, allowLocalHttp: true }),
    ).toContain('<image href="http://localhost:3000/api/assets/dev/1"');
  });
});
