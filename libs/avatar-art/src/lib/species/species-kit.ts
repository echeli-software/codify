// Contract between the species renderer and each hand-drawn species.

export interface SpeciesKit {
  /** Outline attribute (`class="ol"`). */
  ol: string;
  /** Outline width in viewBox units (drives JS-computed stroke widths). */
  olw: number;
  /** Closed eyes (art `eyes: 'sleepy'` or `mood: 'sleepy'`). */
  sleepy: boolean;
  fill: string;
  shadeFill: string;
  /** Secondary colour (`c2`). */
  sec: string;
  /** Pale tint of `c1` for bellies (translucent white on materials). */
  light: string;
  /** Y of the top of the head (accessories anchor here). */
  top: number;
  /** `p > 0` mixes `c1` towards white, `p < 0` towards the shade colour. */
  mixed: (p: number) => string;
  /** One eye (open, or a closed arc when sleepy). */
  eye: (x: number, y: number, r: number) => string;
}

export interface SpeciesDef {
  /** Body outline path. */
  d: string;
  top: number;
  /** Highlight ellipse centre. */
  hl: readonly [number, number];
  /** Centres of the two eyes (asserted against the drawn eyes in the spec). */
  eyes: readonly (readonly [number, number])[];
  /** Octopus: tentacles replace feet. */
  noFeet?: boolean;
  /** Drawn behind the body (ears, wings, tail, limbs). */
  back: (k: SpeciesKit) => string;
  /** Drawn inside the body clip (belly, markings). */
  inner: (k: SpeciesKit) => string;
  face: (k: SpeciesKit) => string;
}

/** Stroke width for mouths: `base + olw × factor`, 2 decimals. */
export const lw = (k: SpeciesKit, base = 1.4, factor = 0.55) => (base + k.olw * factor).toFixed(2);

/** Egg-shaped body shared by morcego, gato, coruja and dragao. */
export const EGG = 'M28 66a32 42 0 1 0 64 0a32 42 0 1 0 -64 0Z';
