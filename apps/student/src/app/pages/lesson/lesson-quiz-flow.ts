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

/** The checks answered right: what "Try again" and a later visit keep. */
export function rightChecks(checks: QuizChecks): QuizChecks {
  return Object.fromEntries(
    Object.entries(checks).filter(([, c]) => c.correct),
  );
}

/** How many ways the buddy has to say "right" / "wrong" (i18n lists). */
export const BUDDY_RIGHT_LINES = 3;
export const BUDDY_WRONG_LINES = 2;

/**
 * The study buddy's line for where the quiz stands. `last` is the most
 * recent check; `failed` the graded attempt that did not pass; `retrying`
 * until the first new check after "Try again".
 */
export function buddyLine(s: {
  total: number;
  checks: QuizChecks;
  last: string | null;
  failed: { right: number } | null;
  retrying: boolean;
}): { key: string; params?: Record<string, unknown> } {
  const all = Object.values(s.checks);
  const right = all.filter((c) => c.correct).length;
  const base = 'student.lesson.buddy.';
  if (s.failed)
    return {
      key: `${base}failed`,
      params: {
        right: s.failed.right,
        total: s.total,
        left: s.total - s.failed.right,
      },
    };
  if (s.retrying)
    return { key: `${base}retry`, params: { left: s.total - right } };
  const last = s.last ? s.checks[s.last] : undefined;
  if (all.length === 0)
    return { key: `${base}start`, params: { total: s.total } };
  if (all.length >= s.total)
    return right === s.total
      ? { key: `${base}allRight` }
      : { key: `${base}allChecked`, params: { right, total: s.total } };
  // Back on a quiz started earlier: nothing checked in this visit yet.
  if (!last)
    return { key: `${base}resume`, params: { left: s.total - all.length } };
  return last.correct
    ? { key: `${base}right${(right - 1) % BUDDY_RIGHT_LINES}` }
    : {
        key: `${base}wrong${(all.length - right - 1) % BUDDY_WRONG_LINES}`,
      };
}
