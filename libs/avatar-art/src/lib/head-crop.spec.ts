import { headCropViewBox } from './head-crop.js';
import { MONSTRO_BODIES, monstroEyePoints } from './monstro.js';
import {
  PET_STAGE_SCALE,
  SPECIES_KEYS,
  type MonstroArt,
  type PetArt,
  type PetStage,
  type SpeciesKey,
} from './pet-art.types.js';
import { renderPetSvg } from './render-pet.js';
import { SPECIES } from './species/index.js';
import type { SpeciesKit } from './species/species-kit.js';

const STAGES: PetStage[] = ['baby', 'teen', 'adult'];
const BODIES = Object.keys(MONSTRO_BODIES) as MonstroArt['body'][];
const EYE_STYLES: MonstroArt['eyes'][] = ['two', 'one', 'three', 'sleepy'];
const base = { c1: '#b5835a', c2: '#4ade80', material: 'none', rarePart: 'none', accessory: 'none' } as const;

const species = (s: SpeciesKey): PetArt => ({ kind: 'species', species: s, ...base });
const monstro = (body: MonstroArt['body'], eyes: MonstroArt['eyes'] = 'two'): PetArt => ({
  kind: 'monstro',
  body,
  eyes,
  mouth: 'smile',
  top: 'none',
  pattern: 'none',
  ...base,
});

const parse = (vb: string) => vb.split(' ').map(Number) as [number, number, number, number];
const stageXY = (stage: PetStage, [x, y]: readonly [number, number]) => {
  const s = PET_STAGE_SCALE[stage].body;
  return [60 + (x - 60) * s, 112 + (y - 112) * s] as const;
};

describe('species eyes metadata', () => {
  it('matches the eyes the species face draws', () => {
    for (const key of SPECIES_KEYS) {
      if (key === 'robo') continue; // robo draws rect visors, checked below
      const drawn: [number, number][] = [];
      const kit = {
        ol: '', olw: 1.6, sleepy: false, fill: '', shadeFill: '', sec: '', light: '', top: SPECIES[key].top,
        mixed: () => '',
        eye: (x: number, y: number) => {
          drawn.push([x, y]);
          return '';
        },
      } as SpeciesKit;
      SPECIES[key].face(kit);
      expect(drawn).toEqual(SPECIES[key].eyes.map((e) => [...e]));
    }
  });

  it('robo visors are centred on its eyes', () => {
    const kit = { ol: '', olw: 1.6, sleepy: false, fill: '', shadeFill: '', sec: '', light: '', top: 36, mixed: () => '', eye: () => '' } as SpeciesKit;
    const rects = [...SPECIES.robo.face(kit).matchAll(/<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)"/g)];
    const centres = rects.filter((m) => m[3] === '12').map((m) => [+m[1] + +m[3] / 2, +m[2] + +m[4] / 2]);
    expect(centres).toEqual(SPECIES.robo.eyes.map((e) => [...e]));
  });
});

describe('monstro eyes metadata', () => {
  it('matches the eye circles in the rendered SVG', () => {
    for (const body of BODIES)
      for (const eyes of ['two', 'one', 'three'] as const) {
        const svg = renderPetSvg(monstro(body, eyes), { idPrefix: 'x' });
        const drawn = [...svg.matchAll(/<g class="blink"><circle class="ol" cx="([\d.]+)" cy="([\d.]+)"/g)].map((m) => [+m[1], +m[2]]);
        expect(drawn).toEqual(monstroEyePoints(body, eyes).map((e) => [...e]));
      }
  });
});

describe('headCropViewBox', () => {
  it('is inside 0 0 120 120 and contains the eyes for every species/body', () => {
    const cases: [PetArt, readonly (readonly [number, number])[]][] = [
      ...SPECIES_KEYS.map((s) => [species(s), SPECIES[s].eyes] as [PetArt, readonly (readonly [number, number])[]]),
      ...BODIES.flatMap((b) => EYE_STYLES.map((e) => [monstro(b, e), monstroEyePoints(b, e === 'sleepy' ? 'two' : e)] as [PetArt, readonly (readonly [number, number])[]])),
    ];
    expect(cases).toHaveLength(SPECIES_KEYS.length + BODIES.length * EYE_STYLES.length);
    for (const [art, eyes] of cases)
      for (const stage of STAGES) {
        const [x, y, w, h] = parse(headCropViewBox(art, stage));
        expect(x).toBeGreaterThanOrEqual(0);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(x + w).toBeLessThanOrEqual(120);
        expect(y + h).toBeLessThanOrEqual(120);
        for (const e of eyes) {
          const [ex, ey] = stageXY(stage, e);
          // 10 units of margin for the eye radius
          expect(ex - 10).toBeGreaterThanOrEqual(x);
          expect(ex + 10).toBeLessThanOrEqual(x + w);
          expect(ey - 10).toBeGreaterThanOrEqual(y);
          expect(ey + 10).toBeLessThanOrEqual(y + h);
        }
      }
  });

  it('renderPetSvg uses the viewBox opt and rejects malformed values', () => {
    const art = species('gato');
    const vb = headCropViewBox(art, 'adult');
    expect(renderPetSvg(art, { viewBox: vb })).toContain(`viewBox="${vb}"`);
    expect(() => renderPetSvg(art, { viewBox: '0 0 1 "><script>' })).toThrow();
  });
});
