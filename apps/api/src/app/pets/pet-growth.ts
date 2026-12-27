import type { Prisma } from '@prisma/client';
import {
  PET_INSTANCE_INCLUDE,
  petStage,
  toPetView,
  type PetInstanceRow,
} from './pet-views.js';
import type { PetStage, PetView } from './pets.dto.js';

/** What a reward did for the pet that received its XP share (docs/07 §16). */
export interface PetGrowthView extends Pick<
  PetView,
  'key' | 'nickname' | 'names' | 'art' | 'stage' | 'xp'
> {
  /** XP the pet gained from this reward, every bonus included. */
  gained: number;
  /** Total XP at which the current stage began. */
  stageStartXp: number;
  /** Total XP of the next stage; null for an adult. */
  nextStageXp: number | null;
  /** The stage before this reward, when it grew into a new one. */
  grewFrom: PetStage | null;
}

/** The learner's pets with their XP; take one before and one after granting. */
export function petXpSnapshot(
  tx: Pick<Prisma.TransactionClient, 'petInstance'>,
  userId: string,
): Promise<PetInstanceRow[]> {
  return tx.petInstance.findMany({
    where: { userId },
    include: PET_INSTANCE_INCLUDE,
  });
}

/**
 * The pet that grew between two snapshots, or null when none did. One
 * reward can feed two pets (the first turned adult midway): the one that
 * changed stage wins, then the one that gained most.
 */
export function petGrowth(
  before: readonly Pick<PetInstanceRow, 'id' | 'xp'>[],
  after: readonly PetInstanceRow[],
  stageXp: { teen: number; adult: number },
): PetGrowthView | null {
  const was = new Map(before.map((p) => [p.id, p.xp]));
  const grown = after
    .map((row) => {
      const from = was.get(row.id) ?? row.xp;
      const oldStage = petStage(from, stageXp);
      return {
        row,
        gained: row.xp - from,
        grewFrom: oldStage === petStage(row.xp, stageXp) ? null : oldStage,
      };
    })
    .filter((g) => g.gained > 0)
    .sort(
      (a, b) =>
        Number(b.grewFrom !== null) - Number(a.grewFrom !== null) ||
        b.gained - a.gained,
    )[0];
  const view = grown ? toPetView(grown.row, stageXp) : null;
  if (!grown || !view) return null;
  const { key, nickname, names, art, stage, xp } = view;
  return {
    key,
    nickname,
    names,
    art,
    stage,
    xp,
    gained: grown.gained,
    stageStartXp:
      stage === 'baby' ? 0 : stage === 'teen' ? stageXp.teen : stageXp.adult,
    nextStageXp:
      stage === 'baby' ? stageXp.teen : stage === 'teen' ? stageXp.adult : null,
    grewFrom: grown.grewFrom,
  };
}
