import { HABITAT_KEYS, type HabitatKey } from '@codify/domain';
import { PORTED_HABITATS } from './ported.js';
import {
  devDesk,
  jungle,
  library,
  mountainLake,
  reef,
  rooftop,
  space,
} from './places.js';
import {
  carnival,
  codeFest,
  fireworks,
  pumpkinPatch,
  snowyVillage,
  springMeadow,
} from './seasonal.js';
import type { DrawOpts } from './kit.js';

const DRAW: Record<HabitatKey, (o: DrawOpts) => string> = {
  ...PORTED_HABITATS,
  jungle,
  reef,
  library,
  'dev-desk': devDesk,
  'mountain-lake': mountainLake,
  rooftop,
  space,
  'pumpkin-patch': pumpkinPatch,
  'snowy-village': snowyVillage,
  fireworks,
  carnival,
  'code-fest': codeFest,
  'spring-meadow': springMeadow,
};

let counter = 0;

/** A full-bleed scene on a 120×120 viewBox, behind the pet; no outline on the sky layer. Inner markup, no <svg>. */
export function renderHabitatSvg(
  key: HabitatKey,
  opts: { idPrefix?: string } = {},
): string {
  const draw = Object.hasOwn(DRAW, key) ? DRAW[key] : undefined;
  if (!draw) throw new Error(`renderHabitatSvg: unknown habitat "${key}"`);
  return draw({ idPrefix: opts.idPrefix ?? `hab${++counter}` });
}

export { HABITAT_KEYS };
