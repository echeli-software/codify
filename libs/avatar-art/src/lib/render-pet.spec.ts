import {
  PET_ACCESSORIES,
  PET_MATERIALS,
  PET_RARE_PARTS,
  SPECIES_KEYS,
  type MonstroArt,
  type SpeciesArt,
} from './pet-art.types.js';
import { DEFAULT_SCENE_PET, renderPetSvg } from './render-pet.js';

const monstro: MonstroArt = {
  kind: 'monstro',
  body: 'round',
  eyes: 'two',
  mouth: 'smile',
  top: 'cat',
  pattern: 'spots',
  c1: '#8bd448',
  c2: '#3ddbb0',
  material: 'galaxy',
  rarePart: 'none',
  accessory: 'none',
  aura: true,
};

const ids = (svg: string) => [...svg.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);

describe('renderPetSvg', () => {
  it('species uses viewBox -8 -12 136 136; monstro uses -4 -8 128 128', () => {
    expect(renderPetSvg(DEFAULT_SCENE_PET)).toContain('viewBox="-8 -12 136 136"');
    expect(renderPetSvg(monstro)).toContain('viewBox="-4 -8 128 128"');
  });

  it('same art + same idPrefix/seed → identical string', () => {
    const opts = { idPrefix: 'x', seed: 42 };
    expect(renderPetSvg(monstro, opts)).toBe(renderPetSvg(monstro, opts));
    const gold: SpeciesArt = { ...DEFAULT_SCENE_PET, material: 'gold', aura: true };
    expect(renderPetSvg(gold, opts)).toBe(renderPetSvg(gold, opts));
    // A different seed moves the sparkles.
    expect(renderPetSvg(gold, { idPrefix: 'x', seed: 7 })).not.toBe(renderPetSvg(gold, opts));
  });

  it('two renders without idPrefix never share ids', () => {
    for (const art of [monstro, { ...DEFAULT_SCENE_PET, material: 'holo' } as SpeciesArt]) {
      const a = ids(renderPetSvg(art));
      const b = ids(renderPetSvg(art));
      expect(a.length).toBeGreaterThan(0);
      expect(a.filter((id) => b.includes(id))).toEqual([]);
    }
  });

  it('every internal url() reference points at an id defined in the same svg', () => {
    const svg = renderPetSvg({ ...monstro, rarePart: 'crystal' }, { idPrefix: 'q' });
    const defined = new Set(ids(svg));
    const refs = [...svg.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]);
    expect(refs.length).toBeGreaterThan(0);
    for (const ref of refs) expect(defined).toContain(ref);
  });

  it('outline class carries stroke width from outlineWidth', () => {
    expect(renderPetSvg(DEFAULT_SCENE_PET)).toMatch(/class="cdf-pet-art outline" style="--olw:1\.6"/);
    expect(renderPetSvg(monstro, { outlineWidth: 2.4 })).toMatch(
      /class="cdf-pet-art outline" style="--olw:2\.4"/,
    );
    // Outline-dependent stroke widths computed in JS follow it too
    // (gato tail outline = 7 + 2 × outlineWidth).
    const gato: SpeciesArt = { ...DEFAULT_SCENE_PET, species: 'gato' };
    expect(renderPetSvg(gato, { outlineWidth: 2 })).toContain('stroke-width="11"');
  });

  it('every SpeciesKey and PetAccessory renders without throwing', () => {
    for (const species of SPECIES_KEYS) {
      for (const accessory of PET_ACCESSORIES) {
        const svg = renderPetSvg({ ...DEFAULT_SCENE_PET, species, accessory });
        expect(svg.startsWith('<svg')).toBe(true);
        expect(svg).not.toContain('undefined');
        expect(svg).not.toContain('NaN');
      }
      for (const material of PET_MATERIALS) {
        for (const rarePart of PET_RARE_PARTS) {
          const svg = renderPetSvg({ ...DEFAULT_SCENE_PET, species, material, rarePart, aura: true });
          expect(svg).not.toContain('undefined');
          expect(svg).not.toContain('NaN');
        }
      }
    }
    for (const accessory of PET_ACCESSORIES) {
      const svg = renderPetSvg({ ...monstro, accessory });
      expect(svg).not.toContain('undefined');
    }
  });

  it('every monstro part combination renders without throwing', () => {
    const bodies: MonstroArt['body'][] = ['round', 'egg', 'blob', 'pear'];
    const eyes: MonstroArt['eyes'][] = ['two', 'one', 'three', 'sleepy'];
    const mouths: MonstroArt['mouth'][] = ['smile', 'open', 'fang', 'tongue'];
    const tops: MonstroArt['top'][] = ['none', 'cat', 'round', 'antenna', 'horns'];
    const patterns: MonstroArt['pattern'][] = ['none', 'belly', 'spots', 'stripes', 'patch'];
    for (const body of bodies)
      for (const e of eyes)
        for (const mouth of mouths)
          for (const top of tops)
            for (const pattern of patterns)
              for (const rarePart of PET_RARE_PARTS) {
                const svg = renderPetSvg({ ...monstro, body, eyes: e, mouth, top, pattern, rarePart });
                expect(svg).not.toContain('undefined');
                expect(svg).not.toContain('NaN');
              }
  });

  it('sleepy mood renders closed-eye paths', () => {
    // Open eyes are <g class="blink"> groups; closed eyes are curved strokes.
    const awake = renderPetSvg(DEFAULT_SCENE_PET);
    expect(awake).toContain('class="blink"');
    const asleep = renderPetSvg(DEFAULT_SCENE_PET, { mood: 'sleepy' });
    expect(asleep).not.toContain('class="blink"');
    // capivara eyes at (40,60) and (80,60), r 5.5 → closed arcs.
    expect(asleep).toContain('<path d="M34.5 60Q40 63.85 45.5 60"');

    const sleepySpecies = renderPetSvg({ ...DEFAULT_SCENE_PET, eyes: 'sleepy' });
    expect(sleepySpecies).not.toContain('class="blink"');

    const robo = renderPetSvg({ ...DEFAULT_SCENE_PET, species: 'robo' }, { mood: 'sleepy' });
    expect(robo).toContain('d="M38 62H50M70 62H82"');

    const m = renderPetSvg({ ...monstro, eyes: 'three' }, { mood: 'sleepy' });
    expect(m).not.toContain('class="blink"');
    expect(m).toContain('<path d="M38 64Q46 70 54 64"');
  });

  it('rejects colours that are not #rrggbb (output is trusted as HTML)', () => {
    expect(() => renderPetSvg({ ...DEFAULT_SCENE_PET, c1: '"><script>' })).toThrow(/c1/);
    expect(() => renderPetSvg({ ...monstro, c2: 'red' })).toThrow(/c2/);
  });

  it('is decorative SVG (hidden from assistive tech; the host labels it)', () => {
    expect(renderPetSvg(DEFAULT_SCENE_PET)).toContain('aria-hidden="true"');
  });

  describe('stage', () => {
    const eyeR = (svg: string) => Number(/<circle class="ol" cx="[\d.]+" cy="[\d.]+" r="([\d.]+)" fill="#fff"/.exec(svg)?.[1]);
    const opts = { idPrefix: 's', seed: 1 };

    it('adult (explicit or default) is identical and has no stage wrapper', () => {
      const def = renderPetSvg(DEFAULT_SCENE_PET, opts);
      expect(renderPetSvg(DEFAULT_SCENE_PET, { ...opts, stage: 'adult' })).toBe(def);
      expect(def).not.toContain('pet-stage');
    });

    it('baby is smaller and has larger eyes than adult', () => {
      const adult = renderPetSvg(DEFAULT_SCENE_PET, opts);
      const baby = renderPetSvg(DEFAULT_SCENE_PET, { ...opts, stage: 'baby' });
      const teen = renderPetSvg(DEFAULT_SCENE_PET, { ...opts, stage: 'teen' });
      expect(baby).toContain('transform="translate(10.8 20.16) scale(0.82)"');
      expect(teen).toContain('scale(0.91)');
      expect(eyeR(baby)).toBeCloseTo(eyeR(adult) * 1.25, 5);
      expect(eyeR(teen)).toBeCloseTo(eyeR(adult) * 1.1, 5);
    });

    it('applies to monstrinhos too', () => {
      const baby = renderPetSvg(monstro, { ...opts, stage: 'baby' });
      expect(baby).toContain('scale(0.82)');
      expect(eyeR(baby)).toBeCloseTo(eyeR(renderPetSvg(monstro, opts)) * 1.25, 5);
    });
  });
});
