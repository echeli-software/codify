import { checkQuizAnswer } from '../../offline/quiz-hash';

export interface QuizCheck {
  answer: string[];
  correct: boolean;
}

export type QuizChecks = Record<string, QuizCheck>;

/**
 * Instant per-question check against the lesson's salted answer hashes.
 * `answerTokens` is the renderer's `QuizAnswers[quizId]` value (already in
 * token form for match / order). A quiz without a hash is never "correct".
 */
export async function checkQuiz(
  hashes: { salt: string; hashes: Record<string, string> },
  quizId: string,
  answerTokens: readonly string[],
): Promise<boolean> {
  const expected = Object.prototype.hasOwnProperty.call(hashes.hashes, quizId)
    ? hashes.hashes[quizId]
    : undefined;
  if (!expected) return false;
  return checkQuizAnswer(expected, hashes.salt, quizId, answerTokens);
}

/**
 * Consecutive correct checks ending at the most recently checked question,
 * in check order (`order` lists quiz ids in the order they were checked).
 */
export function comboCount(
  order: readonly string[],
  checks: QuizChecks,
): number {
  let n = 0;
  for (let i = order.length - 1; i >= 0; i--) {
    if (!checks[order[i]]?.correct) break;
    n++;
  }
  return n;
}

/**
 * Per-user, per-lesson persistence of quiz checks in localStorage. Keys are
 * scoped by user id (same as offline/response-cache) so another account
 * signing in on the device never restores — or submits — someone else's
 * graded answers. Signed out (no user id): nothing is saved or restored.
 */
export class QuizCheckStore {
  private key(userId: string, lessonId: string): string {
    return `codify.quizChecks.${userId}.${lessonId}`;
  }

  load(userId: string | null | undefined, lessonId: string): QuizChecks {
    if (!userId) return {};
    try {
      const raw = localStorage.getItem(this.key(userId, lessonId));
      if (!raw) return {};
      const parsed: unknown = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as QuizChecks)
        : {};
    } catch {
      return {};
    }
  }

  save(
    userId: string | null | undefined,
    lessonId: string,
    checks: QuizChecks,
  ): void {
    if (!userId) return;
    try {
      localStorage.setItem(this.key(userId, lessonId), JSON.stringify(checks));
    } catch {
      /* storage unavailable or full — checks are best-effort */
    }
  }

  clear(userId: string | null | undefined, lessonId: string): void {
    if (!userId) return;
    try {
      localStorage.removeItem(this.key(userId, lessonId));
    } catch {
      /* ignore */
    }
  }
}
