import type { QuizAnswers } from '@codify/lesson-schema';
import type { QuizChecks } from './quiz-checks';

/** How long the "N in a row!" chip stays up. */
export const COMBO_CHIP_MS = 1500;
/** Consecutive correct checks that trigger the combo chip. */
export const COMBO_MIN = 3;
/** Confetti particles for a combo burst. */
export const COMBO_CONFETTI = 12;

/**
 * Stored checks narrowed to the quizzes still in the doc. Check order is
 * the stored object's insertion order (checks are appended as they happen).
 */
export function restoreChecks(
  stored: QuizChecks,
  ids: readonly string[],
): { checks: QuizChecks; order: string[]; answers: QuizAnswers } {
  const known = new Set(ids);
  const checks: QuizChecks = {};
  const answers: QuizAnswers = {};
  const order: string[] = [];
  for (const [id, c] of Object.entries(stored)) {
    if (!known.has(id) || !c || !Array.isArray(c.answer)) continue;
    checks[id] = { answer: [...c.answer], correct: c.correct === true };
    answers[id] = [...c.answer];
    order.push(id);
  }
  return { checks, order, answers };
}

/** The answers locked in by the checks, as sent to the server on Finish. */
export function lockedAnswers(checks: QuizChecks): QuizAnswers {
  const out: QuizAnswers = {};
  for (const [id, c] of Object.entries(checks)) out[id] = [...c.answer];
  return out;
}

/** Scrolled fraction of a scroll container, 0..1 (1 when nothing scrolls). */
export function scrollRatio(el: {
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
}): number {
  const max = el.scrollHeight - el.clientHeight;
  if (max <= 0) return 1;
  return Math.min(1, Math.max(0, el.scrollTop / max));
}
