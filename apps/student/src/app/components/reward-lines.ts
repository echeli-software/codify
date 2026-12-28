import type {
  RewardBonusLine,
  RewardMultiplierPart,
  RewardToastEvent,
} from '@codify/gamification-engine';

type Translate = (key: string, params?: Record<string, unknown>) => string;

/** What a reward line is about; also its test id (`reward-<kind>`). */
export type RewardLineKind =
  | 'multipliers'
  | 'coin-multipliers'
  | 'bonus'
  | 'pooled'
  | 'pet-invite'
  | 'pet-treat'
  | 'quest'
  | 'micro'
  | 'boost'
  | 'level-up'
  | 'milestone'
  | 'badge';

export interface RewardLine {
  kind: RewardLineKind;
  text: string;
  /** Muted lines explain an amount; the others are something earned. */
  muted: boolean;
}

/** Localized "×2 Premium boost" fragments for a toast's multiplier parts. */
export function multiplierLabels(
  parts: readonly RewardMultiplierPart[],
  t: Translate,
): string[] {
  return parts.map((p) => {
    const value = Math.round(p.value * 100) / 100;
    if (p.labelKey === 'gamification.multiplier.label') {
      return t(p.labelKey, { value });
    }
    return `×${value} ${t(p.labelKey)}`;
  });
}

/** "Perfect quiz: +10 XP · +5 coins" lines for the toast. */
export function bonusLabels(
  lines: readonly RewardBonusLine[],
  t: Translate,
): string[] {
  return lines.map((b) => {
    const amounts: string[] = [];
    if (b.xp > 0) amounts.push(t('gamification.xp.earned', { value: b.xp }));
    if (b.coins > 0)
      amounts.push(
        b.coins === 1
          ? t('gamification.coin.earnedOne')
          : t('gamification.coin.earned', { value: b.coins }),
      );
    return t('gamification.reward.bonusLine', {
      label: t(b.labelKey),
      amounts: amounts.join(' · '),
    });
  });
}

/**
 * Everything a reward earned besides its XP and coins, one line each, in
 * the toast's order. Shared by the reward toast and the lesson completion
 * card, so the two can never say different things.
 */
export function rewardLines(t: RewardToastEvent, tr: Translate): RewardLine[] {
  const out: RewardLine[] = [];
  const add = (kind: RewardLineKind, text: string, muted = false) =>
    out.push({ kind, text, muted });

  const xp = t.xpParts ?? t.parts;
  if (xp.length > 0)
    add(
      'multipliers',
      tr('gamification.reward.xpBoosted', {
        parts: multiplierLabels(xp, tr).join(' · '),
      }),
      true,
    );
  // Factors shared with XP are already listed on the XP line.
  const shared = new Set(xp.map((p) => p.source));
  const coinOnly = (t.coinParts ?? []).filter((p) => !shared.has(p.source));
  if (coinOnly.length > 0)
    add(
      'coin-multipliers',
      tr('gamification.reward.coinsBoosted', {
        parts: multiplierLabels(coinOnly, tr).join(' · '),
      }),
      true,
    );
  for (const line of bonusLabels(t.bonuses ?? [], tr)) add('bonus', line, true);
  if (t.coinsPooled > 0)
    add(
      'pooled',
      tr('gamification.reward.pooled', { count: t.coinsPooled }),
      true,
    );
  if (t.petGrants && t.petGrants.invites > 0)
    add(
      'pet-invite',
      tr('gamification.reward.petInvite', { count: t.petGrants.invites }),
    );
  if (t.petGrants && t.petGrants.treats > 0)
    add(
      'pet-treat',
      tr('gamification.reward.petTreat', { count: t.petGrants.treats }),
    );
  for (const q of t.quests ?? [])
    add('quest', tr('gamification.reward.quest', { title: q.title }));
  if (t.microCelebration)
    add(
      'micro',
      tr('gamification.reward.micro', { count: t.microCelebration }),
    );
  if (t.surpriseBoost)
    add(
      'boost',
      tr('gamification.reward.boostStarted', { value: t.surpriseBoost.value }),
    );
  // Reduced motion: these lines stand in for the overlays.
  if (t.replacesOverlays) {
    if (t.levelUp)
      add(
        'level-up',
        tr('student.reward.levelUp', { level: t.levelUp.newLevel }),
      );
    if (t.streakMilestone)
      add(
        'milestone',
        tr('gamification.reward.streakMilestone', {
          days: t.streakMilestone.days,
        }),
      );
    for (const b of t.badges)
      add('badge', tr('student.reward.badge', { name: b.name }));
  }
  return out;
}

/** Most worth seeing first: only two lines fit on a phone. */
const CARD_ORDER: readonly RewardLineKind[] = [
  'level-up',
  'milestone',
  'badge',
  'quest',
  'pet-invite',
  'pet-treat',
  'boost',
  'bonus',
  'pooled',
  'micro',
  'multipliers',
  'coin-multipliers',
];

/** `rewardLines`, ordered for the lesson completion card. */
export function rewardCardLines(
  t: RewardToastEvent,
  tr: Translate,
): RewardLine[] {
  return rewardLines(t, tr).sort(
    (a, b) => CARD_ORDER.indexOf(a.kind) - CARD_ORDER.indexOf(b.kind),
  );
}
