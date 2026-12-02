export interface GrowthPet {
  id: string;
  xp: number;
  adoptedAt: Date;
}

/**
 * Who receives the pet XP share (spec §7); null = nobody (all adult, or no
 * active pet). Also says whether the stored mentor choice must be cleared.
 *
 * 1. Active below adult → active.
 * 2. Active adult → the mentored pet when owned and below adult; otherwise
 *    the choice is cleared and the non-adult pet with the most XP wins
 *    (ties: earliest `adoptedAt`).
 * 3. All adult → null. 4. No active pet → null.
 */
export function pickGrowthTarget(input: {
  active: GrowthPet | null;
  owned: readonly GrowthPet[];
  mentoredId: string | null;
  adultXp: number;
}): { targetId: string | null; clearMentored: boolean } {
  const { active, owned, mentoredId, adultXp } = input;
  if (!active) return { targetId: null, clearMentored: false };
  if (active.xp < adultXp) return { targetId: active.id, clearMentored: false };

  const mentored = mentoredId
    ? owned.find((p) => p.id === mentoredId && p.xp < adultXp)
    : undefined;
  if (mentored) return { targetId: mentored.id, clearMentored: false };

  const best = owned
    .filter((p) => p.xp < adultXp)
    .sort(
      (a, b) => b.xp - a.xp || a.adoptedAt.getTime() - b.adoptedAt.getTime(),
    )[0];
  return { targetId: best?.id ?? null, clearMentored: mentoredId !== null };
}
