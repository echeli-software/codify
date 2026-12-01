import { webcrypto } from 'node:crypto';
import {
  extractQuizzes,
  hashQuizAnswer,
  kitchenSinkLessonDoc,
  matchToken,
  orderAnswerTokens,
  quizKeyTokens,
} from '@codify/lesson-schema';
import {
  QuizCheckStore,
  checkQuiz,
  comboCount,
  type QuizChecks,
} from './quiz-checks';

const SALT = 'salt-x';

async function buildHashes() {
  const quizzes = extractQuizzes(kitchenSinkLessonDoc());
  const hashes: Record<string, string> = {};
  for (const q of quizzes) {
    hashes[q.id] = await hashQuizAnswer(SALT, q.id, quizKeyTokens(q));
  }
  return { quizzes, bundle: { salt: SALT, hashes } };
}

describe('checkQuiz', () => {
  beforeAll(() => {
    // jsdom has no SubtleCrypto.
    Object.defineProperty(globalThis, 'crypto', {
      value: webcrypto,
      configurable: true,
    });
  });

  it('single/multiple: correct when tokens match the key regardless of order', async () => {
    const { quizzes, bundle } = await buildHashes();
    const single = quizzes.find((q) => q.kind === 'single')!;
    const multiple = quizzes.find((q) => q.kind === 'multiple')!;
    expect(
      await checkQuiz(bundle, single.id, [...single.correctOptionIds!]),
    ).toBe(true);
    expect(
      await checkQuiz(
        bundle,
        multiple.id,
        [...multiple.correctOptionIds!].reverse(),
      ),
    ).toBe(true);
  });

  it('match: uses matchToken(option,target) tokens', async () => {
    const { quizzes, bundle } = await buildHashes();
    const match = quizzes.find((q) => q.kind === 'match')!;
    const tokens = quizKeyTokens(match);
    expect(tokens.length).toBeGreaterThan(0);
    expect(await checkQuiz(bundle, match.id, tokens)).toBe(true);
    const [o, t] = tokens[0].split(':');
    expect(tokens[0]).toBe(matchToken(o, t));
  });

  it('order: uses orderAnswerTokens(sequence)', async () => {
    const { quizzes, bundle } = await buildHashes();
    const order = quizzes.find((q) => q.kind === 'order')!;
    const seq = order.correctOptionIds!;
    expect(await checkQuiz(bundle, order.id, orderAnswerTokens(seq))).toBe(
      true,
    );
    expect(
      await checkQuiz(bundle, order.id, orderAnswerTokens([...seq].reverse())),
    ).toBe(false);
  });

  it('wrong answer → false', async () => {
    const { quizzes, bundle } = await buildHashes();
    const single = quizzes.find((q) => q.kind === 'single')!;
    const wrong = single.options.find(
      (o) => !single.correctOptionIds!.includes(o.id),
    )!;
    expect(await checkQuiz(bundle, single.id, [wrong.id])).toBe(false);
    expect(await checkQuiz(bundle, single.id, [])).toBe(false);
    expect(await checkQuiz(bundle, 'unknown-quiz', ['a'])).toBe(false);
  });
});

describe('QuizCheckStore', () => {
  beforeEach(() => localStorage.clear());

  it('store round-trips, survives reload (new instance), clear empties it, bad JSON → {}', () => {
    const checks: QuizChecks = {
      q1: { answer: ['a'], correct: true },
      q2: { answer: ['b', 'c'], correct: false },
    };
    new QuizCheckStore().save('u1', 'L1', checks);
    const reloaded = new QuizCheckStore();
    expect(reloaded.load('u1', 'L1')).toEqual(checks);
    expect(reloaded.load('u1', 'L2')).toEqual({});
    expect(localStorage.getItem('codify.quizChecks.u1.L1')).not.toBeNull();
    reloaded.clear('u1', 'L1');
    expect(reloaded.load('u1', 'L1')).toEqual({});

    localStorage.setItem('codify.quizChecks.u1.L1', '{not json');
    expect(reloaded.load('u1', 'L1')).toEqual({});
    localStorage.setItem('codify.quizChecks.u1.L1', '[1]');
    expect(reloaded.load('u1', 'L1')).toEqual({});
  });

  it('checks are scoped per user — another account never restores them', () => {
    const store = new QuizCheckStore();
    store.save('userA', 'L1', { q1: { answer: ['a'], correct: true } });
    expect(store.load('userB', 'L1')).toEqual({});
    store.clear('userB', 'L1');
    expect(store.load('userA', 'L1')).toEqual({
      q1: { answer: ['a'], correct: true },
    });
    // Legacy unscoped key is ignored.
    localStorage.setItem(
      'codify.quizChecks.L2',
      JSON.stringify({ q1: { answer: ['a'], correct: true } }),
    );
    expect(store.load('userB', 'L2')).toEqual({});
  });

  it('signed out: nothing is saved or restored', () => {
    const store = new QuizCheckStore();
    store.save(null, 'L1', { q1: { answer: ['a'], correct: true } });
    store.save(undefined, 'L1', { q1: { answer: ['a'], correct: true } });
    expect(localStorage.length).toBe(0);
    expect(store.load(null, 'L1')).toEqual({});
  });

  it('swallows storage errors', () => {
    const spy = jest
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('quota');
      });
    expect(() => new QuizCheckStore().save('u1', 'L1', {})).not.toThrow();
    spy.mockRestore();
  });
});

describe('comboCount', () => {
  it('comboCount counts trailing correct checks: [c,c,w,c,c,c] → 3', () => {
    const order = ['a', 'b', 'c', 'd', 'e', 'f'];
    const ok = (correct: boolean) => ({ answer: [], correct });
    const checks: QuizChecks = {
      a: ok(true),
      b: ok(true),
      c: ok(false),
      d: ok(true),
      e: ok(true),
      f: ok(true),
    };
    expect(comboCount(order, checks)).toBe(3);
    expect(comboCount([], {})).toBe(0);
    expect(comboCount(['a', 'c'], checks)).toBe(0);
  });
});
