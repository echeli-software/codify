import { AVATAR_PARTS } from '@codify/domain';
import { DEFAULT_AVATAR_CONFIG } from '@codify/ui-core';
import {
  AVATAR_PART_ART,
  registerAvatarParts,
} from './avatar-parts.registry.js';
import { renderAvatarSvg, type AvatarEquippedArt } from './render-avatar.js';

// Two throwaway parts; markers make each layer findable in the output.
registerAvatarParts({
  'test.hat': {
    layer: 'head-front',
    hidesHair: true,
    svg: (k) =>
      `<path data-t="hat" d="M90 40h76v20H90z" fill="#6a2bff" stroke="${k.outline}"/>`,
  },
  'test.layer': {
    layer: 'body',
    svg: (k) =>
      `<rect data-t="top" x="70" y="200" width="116" height="56" fill="${k.shade(k.shirt)}"/>`,
  },
});

const cfg = { ...DEFAULT_AVATAR_CONFIG };
const opts = { idPrefix: 't' };
/** The DiceBear head: the nested svg with Adventurer's 762 viewBox. */
const HEAD = 'viewBox="0 0 762 762"';
const ids = (svg: string) =>
  [...svg.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
const count = (s: string, sub: string) => s.split(sub).length - 1;
/** Just the nested head markup. */
const head = (s: string) =>
  s.slice(s.indexOf(HEAD), s.indexOf('</svg>', s.indexOf(HEAD)));

describe('renderAvatarSvg', () => {
  it('renders a 256 viewBox svg with a nested DiceBear head for DEFAULT_AVATAR_CONFIG', () => {
    const svg = renderAvatarSvg(cfg, {}, opts);
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toMatch(
      /^<svg[^>]*viewBox="0 0 256 256"[^>]*class="cdf-avatar-art"/,
    );
    expect(count(svg, HEAD)).toBe(1);
    expect(svg).toContain('Lisa Wischofsky'); // CC BY attribution kept
    expect(svg.trim().endsWith('</svg>')).toBe(true);
  });

  it('passes allow-listed options to DiceBear (output differs when mouth changes)', () => {
    const a = renderAvatarSvg(cfg, {}, opts);
    const b = renderAvatarSvg({ ...cfg, mouth: 'variant20' }, {}, opts);
    expect(a).not.toBe(b);
    // Not allow-listed → normalised away, so same as an unset mouth.
    const c = renderAvatarSvg({ ...cfg, mouth: 'variant02' }, {}, opts);
    const d = renderAvatarSvg({ ...cfg, mouth: undefined }, {}, opts);
    expect(c).toBe(d);
  });

  it('garbage config renders without throwing', () => {
    for (const g of [null, undefined, 42, 'x', [], { v: 1, hair: 9 }]) {
      const svg = renderAvatarSvg(g, {}, opts);
      expect(count(svg, HEAD)).toBe(1);
    }
  });

  it('unknown part key is skipped, other layers kept', () => {
    const svg = renderAvatarSvg(
      cfg,
      {
        HAT: { spriteAssetId: 'part:nope.missing' },
        TOP: { spriteAssetId: 'part:test.layer' },
        BACKGROUND: { spriteAssetId: 'color:#88ccff' },
      },
      opts,
    );
    expect(svg).not.toContain('nope.missing');
    expect(svg).toContain('data-t="top"');
    expect(svg).toContain('fill="#88ccff"');
    expect(count(svg, HEAD)).toBe(1);
  });

  it('HAIR item → DiceBear hairProbability 0 and the part drawn once', () => {
    registerAvatarParts({
      'test.hair': {
        layer: 'head-front',
        svg: () => `<path data-t="hair" d="M80 50h96v10H80z"/>`,
      },
    });
    const base = renderAvatarSvg(cfg, {}, opts);
    const svg = renderAvatarSvg(
      cfg,
      { HAIR: { spriteAssetId: 'part:test.hair' } },
      opts,
    );
    expect(count(svg, 'data-t="hair"')).toBe(1);
    // Base hair gone: the head differs from the default one, and matches
    // the head drawn under a hidesHair hat.
    expect(head(svg)).not.toBe(head(base));
    const hatted = renderAvatarSvg(
      cfg,
      { HAT: { spriteAssetId: 'part:test.hat' } },
      opts,
    );
    expect(head(svg)).toBe(head(hatted));
  });

  it('HAT with hidesHair → no base hair', () => {
    const base = renderAvatarSvg(cfg, {}, opts);
    const hatted = renderAvatarSvg(
      cfg,
      { HAT: { spriteAssetId: 'part:test.hat' } },
      opts,
    );
    expect(hatted).toContain('data-t="hat"');
    expect(head(hatted).length).toBeLessThan(head(base).length);
  });

  it('GLASSES item replaces base glasses', () => {
    registerAvatarParts({
      'test.glasses': {
        layer: 'head-front',
        svg: () => `<path data-t="glasses" d="M90 110h76v8H90z"/>`,
      },
    });
    const withBase = { ...cfg, glasses: 'variant01' };
    const plain = renderAvatarSvg({ ...cfg, glasses: 'none' }, {}, opts);
    const based = renderAvatarSvg(withBase, {}, opts);
    expect(head(based)).not.toBe(head(plain));
    const item = renderAvatarSvg(
      withBase,
      { GLASSES: { spriteAssetId: 'part:test.glasses' } },
      opts,
    );
    expect(item).toContain('data-t="glasses"');
    expect(head(item)).toBe(head(plain));
  });

  it('layer order: background < back < bust < TOP < head < HAT < HELD < FRAME', () => {
    const equipped: AvatarEquippedArt = {
      BACKGROUND: { spriteAssetId: 'color:#88ccff' },
      BACK: { spriteAssetId: 'back-asset', imageUrl: 'https://x/back.png' },
      TOP: { spriteAssetId: 'part:test.layer' },
      HAT: { spriteAssetId: 'part:test.hat' },
      HELD: { spriteAssetId: 'held-asset', imageUrl: 'https://x/held.png' },
      FRAME: { spriteAssetId: 'color:#ffcc00' },
    };
    const svg = renderAvatarSvg(cfg, equipped, opts);
    const at = [
      'fill="#88ccff"',
      'https://x/back.png',
      'data-layer="bust"',
      'data-t="top"',
      HEAD,
      'data-t="hat"',
      'https://x/held.png',
      'stroke="#ffcc00"',
    ].map((m) => svg.indexOf(m));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((x, y) => x - y)).toEqual(at);
  });

  it('ids are unique per call; idPrefix makes output deterministic', () => {
    const equipped: AvatarEquippedArt = {
      HAT: { spriteAssetId: 'part:test.hat', rarity: 'EPIC' },
    };
    const a = renderAvatarSvg(cfg, equipped);
    const b = renderAvatarSvg(cfg, equipped);
    const ia = ids(a);
    const ib = ids(b);
    expect(ia.length).toBeGreaterThan(0);
    expect(new Set(ia).size).toBe(ia.length);
    expect(ia.filter((x) => ib.includes(x))).toEqual([]);
    // Every reference points at an id of the same call.
    for (const [, ref] of a.matchAll(/url\(#([^)]+)\)/g))
      expect(ia).toContain(ref);
    expect(renderAvatarSvg(cfg, equipped, { idPrefix: 'p' })).toBe(
      renderAvatarSvg(cfg, equipped, { idPrefix: 'p' }),
    );
  });

  it('head may overflow its box downward (long hair falls over the shoulders)', () => {
    const svg = renderAvatarSvg({ ...cfg, hair: 'long06' }, {}, opts);
    const tag = svg.slice(
      svg.lastIndexOf('<svg ', svg.indexOf(HEAD)),
      svg.indexOf(HEAD),
    );
    expect(tag).toContain('overflow="visible"');
    // DiceBear's own viewBox mask would clip it square again.
    expect(head(svg)).not.toMatch(/mask="url\(#[^)]*viewboxMask\)"/);
  });

  it("svgFront draws a part's front markup after the bust and TOP, before HELD", () => {
    registerAvatarParts({
      'test.pack': {
        layer: 'back',
        svg: () =>
          `<rect data-t="pack" x="60" y="120" width="136" height="100"/>`,
        svgFront: () => `<path data-t="strap" d="M80 190v60"/>`,
      },
    });
    const svg = renderAvatarSvg(
      cfg,
      {
        BACK: { spriteAssetId: 'part:test.pack' },
        TOP: { spriteAssetId: 'part:test.layer' },
        HELD: { spriteAssetId: 'held-asset', imageUrl: 'https://x/held.png' },
      },
      opts,
    );
    const at = [
      'data-t="pack"',
      'data-layer="bust"',
      'data-t="top"',
      'data-t="strap"',
      'https://x/held.png',
      'data-layer="hand"',
    ].map((m) => svg.indexOf(m));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((x, y) => x - y)).toEqual(at);
    expect(count(svg, 'data-t="strap"')).toBe(1);
  });

  it('every medieval + futuristic key has art and renders', () => {
    const keys = Object.entries(AVATAR_PARTS)
      .filter(
        ([, p]) => p.collection === 'medieval' || p.collection === 'futuristic',
      )
      .map(([key]) => key);
    expect(keys).toHaveLength(16);
    const bare = renderAvatarSvg(cfg, {}, opts);
    for (const key of keys) {
      expect(Object.hasOwn(AVATAR_PART_ART, key)).toBe(true);
      const slot = AVATAR_PARTS[key].slot;
      const svg = renderAvatarSvg(
        cfg,
        { [slot]: { spriteAssetId: `part:${key}` } },
        opts,
      );
      // Art drawn outside the head (a HAIR part shrinks the head itself).
      expect(svg.length - head(svg).length).toBeGreaterThan(
        bare.length - head(bare).length,
      );
      expect(svg).not.toMatch(/<text\b/); // art rule: no text
      expect(count(svg, HEAD)).toBe(1);
    }
    expect(AVATAR_PART_ART['glasses.visor'].hidesGlasses).toBe(true);
    // hair.neon replaces the DiceBear hair (it is a HAIR item).
    const neon = renderAvatarSvg(
      cfg,
      { HAIR: { spriteAssetId: 'part:hair.neon' } },
      opts,
    );
    expect(head(neon)).not.toBe(head(bare));
  });

  it('every gamer + music + world key has art and renders', () => {
    const keys = Object.entries(AVATAR_PARTS)
      .filter(([, p]) => ['gamer', 'music', 'world'].includes(p.collection))
      .map(([key]) => key);
    expect(keys).toHaveLength(24);
    const bare = renderAvatarSvg(cfg, {}, opts);
    for (const key of keys) {
      expect(Object.hasOwn(AVATAR_PART_ART, key)).toBe(true);
      const slot = AVATAR_PARTS[key].slot;
      const svg = renderAvatarSvg(
        cfg,
        { [slot]: { spriteAssetId: `part:${key}` } },
        opts,
      );
      // Art drawn outside the head (a HAIR part shrinks the head itself).
      expect(svg.length - head(svg).length).toBeGreaterThan(
        bare.length - head(bare).length,
      );
      expect(svg).not.toMatch(/<text\b/); // art rule: no text
      expect(count(svg, HEAD)).toBe(1);
    }
    expect(AVATAR_PART_ART['glasses.pixel-shades'].hidesGlasses).toBe(true);
    expect(AVATAR_PART_ART['glasses.star-shades'].hidesGlasses).toBe(true);
    // The guitar case's strap crosses the chest in front of the TOP.
    expect(AVATAR_PART_ART['back.guitar-case'].svgFront).toBeDefined();
    // hair.dyed-mint replaces the DiceBear hair (it is a HAIR item).
    const mint = renderAvatarSvg(
      cfg,
      { HAIR: { spriteAssetId: 'part:hair.dyed-mint' } },
      opts,
    );
    expect(head(mint)).not.toBe(head(bare));
  });

  it('AVATAR_PART_ART keys === AVATAR_PARTS keys', () => {
    // Spec-only parts registered by this file are prefixed `test.`.
    const art = Object.keys(AVATAR_PART_ART)
      .filter((k) => !k.startsWith('test.'))
      .sort();
    expect(art).toEqual(Object.keys(AVATAR_PARTS).sort());
    expect(art).toHaveLength(49);
  });

  it('every basics + rewards key in AVATAR_PARTS has art and renders', () => {
    const keys = Object.entries(AVATAR_PARTS)
      .filter(
        ([, p]) => p.collection === 'basics' || p.collection === 'rewards',
      )
      .map(([key]) => key);
    expect(keys).toContain('hat.blaze');
    for (const key of keys) {
      expect(Object.hasOwn(AVATAR_PART_ART, key)).toBe(true);
      const slot = AVATAR_PARTS[key].slot;
      const svg = renderAvatarSvg(
        cfg,
        { [slot]: { spriteAssetId: `part:${key}` } },
        opts,
      );
      const bare = renderAvatarSvg(cfg, {}, opts);
      expect(svg.length).toBeGreaterThan(bare.length);
      expect(svg).not.toMatch(/<text\b/); // art rule: no text
      expect(count(svg, HEAD)).toBe(1);
    }
  });
});
