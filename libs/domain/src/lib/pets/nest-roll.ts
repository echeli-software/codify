// Nest roll (spec §7.3): picks up to `count` candidate pets for a nest.
// Pure and deterministic — the PRNG is mulberry32 seeded by an FNV-1a hash
// of `seed`, so the same input always yields the same nest.

import type { PetRarity } from './pet-catalog.js';
import { rngFromString, type Rng } from './rng.js';

export interface PetOdds {
  COMMON: number;
  UNCOMMON: number;
  RARE: number;
  LEGENDARY: number;
}

export interface NestRollInput {
  seed: string;
  pool: readonly { key: string; rarity: PetRarity }[];
  owned: ReadonlySet<string>;
  odds: PetOdds;
  /** Number of candidates; 3 for a nest. */
  count: number;
  /** Pity: guarantee at least one RARE or LEGENDARY when any is available. */
  forceRarePlus: boolean;
}

const TIERS: readonly PetRarity[] = ['COMMON', 'UNCOMMON', 'RARE', 'LEGENDARY'];
const RARE_PLUS: readonly PetRarity[] = ['RARE', 'LEGENDARY'];

/** Draws a tier from `tiers` weighted by `odds` (falls back to the first tier when all weights are 0). */
function drawTier(
  r: Rng,
  tiers: readonly PetRarity[],
  odds: PetOdds,
): PetRarity {
  const total = tiers.reduce((s, t) => s + Math.max(0, odds[t]), 0);
  const u = r() * total;
  let acc = 0;
  for (const t of tiers) {
    acc += Math.max(0, odds[t]);
    if (u < acc) return t;
  }
  // Only reached when total is 0, or with float slack: take the last weighted tier.
  return [...tiers].reverse().find((t) => odds[t] > 0) ?? tiers[0];
}

/** The rolled tier if it has candidates, else the nearest lower one, else the nearest higher one. */
function availableTier(
  wanted: PetRarity,
  tiers: readonly PetRarity[],
  byTier: Map<PetRarity, string[]>,
): PetRarity | undefined {
  const i = tiers.indexOf(wanted);
  const has = (t: PetRarity) => (byTier.get(t)?.length ?? 0) > 0;
  for (let j = i; j >= 0; j--) if (has(tiers[j])) return tiers[j];
  for (let j = i + 1; j < tiers.length; j++) if (has(tiers[j])) return tiers[j];
  return undefined;
}

function take(
  r: Rng,
  tier: PetRarity,
  byTier: Map<PetRarity, string[]>,
): string {
  const keys = byTier.get(tier) as string[];
  return keys.splice(Math.floor(r() * keys.length), 1)[0];
}

/**
 * Returns 0..count unique keys, none of them owned. Each slot rolls a tier
 * from `odds`; an empty tier falls to the nearest lower tier, then higher.
 * With `forceRarePlus`, if no slot came up RARE+ and a RARE+ pet is still
 * available, one slot is replaced by a RARE+ roll.
 */
export function rollNest(input: NestRollInput): string[] {
  const r = rngFromString(input.seed);
  const byTier = new Map<PetRarity, string[]>(TIERS.map((t) => [t, []]));
  const seen = new Set<string>();
  for (const { key, rarity } of input.pool) {
    if (input.owned.has(key) || seen.has(key)) continue;
    seen.add(key);
    byTier.get(rarity)?.push(key);
  }

  const picked: { key: string; tier: PetRarity }[] = [];
  for (let i = 0; i < input.count; i++) {
    const tier = availableTier(drawTier(r, TIERS, input.odds), TIERS, byTier);
    if (!tier) break;
    picked.push({ key: take(r, tier, byTier), tier });
  }

  if (
    input.forceRarePlus &&
    picked.length > 0 &&
    !picked.some((p) => RARE_PLUS.includes(p.tier))
  ) {
    const tier = availableTier(
      drawTier(r, RARE_PLUS, input.odds),
      RARE_PLUS,
      byTier,
    );
    if (tier)
      picked[Math.floor(r() * picked.length)] = {
        key: take(r, tier, byTier),
        tier,
      };
  }
  return picked.map((p) => p.key);
}
