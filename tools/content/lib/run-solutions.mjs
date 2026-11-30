/**
 * Runs every code exercise locally (Node for JavaScript/TypeScript, python3
 * for Python) so content mistakes show up before the seed reaches the API:
 *
 *   - the reference solution passes every visible and hidden test;
 *   - the starter code does NOT pass (the tests really check something);
 *   - an optional `wrongCode` (a typical mistake) fails a hidden test.
 *
 * The API's own verification on the code runner (`POST /exercises/:id/verify`)
 * still runs when the course is seeded; this is the fast, offline version.
 */

import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';

const MARK = '__codify_result__';

const JS_HARNESS = (entry) => `
;(() => {
  const tests = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
  const out = tests.map((args) => {
    try { return { value: ${entry}(...args) }; }
    catch (e) { return { error: String(e && e.message || e) }; }
  });
  process.stdout.write('\\n${MARK}' + JSON.stringify(out));
})();
`;

const PY_HARNESS = (entry) => `
import json as __json, sys as __sys
__out = []
for __args in __json.load(__sys.stdin):
    try:
        __out.append({"value": ${entry}(*__args)})
    except Exception as __e:
        __out.append({"error": str(__e) or type(__e).__name__})
__sys.stdout.write("\\n${MARK}" + __json.dumps(__out))
`;

const RUNNERS = {
  javascript: { file: 'main.cjs', cmd: 'node', harness: JS_HARNESS },
  typescript: { file: 'main.cts', cmd: 'node', harness: JS_HARNESS },
  python: { file: 'main.py', cmd: 'python3', harness: PY_HARNESS },
};

/** Is the interpreter for a language installed here? */
export function canRun(language) {
  const runner = RUNNERS[language];
  if (!runner) return false;
  return spawnSync(runner.cmd, ['--version']).status === 0;
}

/**
 * Run `code` against tests. Returns one `{ name, passed, actual?, error? }`
 * per test, or throws when the program itself does not run.
 */
export function runTests(language, entryFunction, code, tests) {
  const runner = RUNNERS[language];
  const dir = mkdtempSync(join(tmpdir(), 'codify-exercise-'));
  try {
    writeFileSync(join(dir, runner.file), code + runner.harness(entryFunction));
    const run = spawnSync(runner.cmd, [runner.file], {
      cwd: dir,
      input: JSON.stringify(tests.map((t) => t.args)),
      encoding: 'utf8',
      timeout: 10_000,
    });
    const at = run.stdout?.lastIndexOf(MARK) ?? -1;
    if (run.status !== 0 || at < 0) {
      const reason = run.error?.message ?? run.stderr?.trim() ?? 'no output';
      return tests.map((t) => ({ name: t.name, passed: false, error: reason }));
    }
    const results = JSON.parse(run.stdout.slice(at + MARK.length));
    return tests.map((t, i) => {
      const r = results[i] ?? { error: 'no result' };
      // Compare as JSON, like the code runner does (tuples become lists, …).
      const expected = JSON.parse(JSON.stringify(t.expected));
      return {
        name: t.name,
        passed: !('error' in r) && isDeepStrictEqual(r.value, expected),
        actual: r.value,
        error: r.error,
      };
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Check one exercise. Returns a list of problems (empty = ok), or `null`
 * when the language cannot run on this machine.
 */
export function checkExercise(exercise) {
  const { language, entryFunction } = exercise;
  if (!canRun(language)) return null;
  const problems = [];
  const all = [...exercise.visibleTests, ...exercise.hiddenTests];

  for (const r of runTests(language, entryFunction, exercise.solutionCode, all))
    if (!r.passed)
      problems.push(
        `solution fails "${r.name}": ${r.error ?? `got ${JSON.stringify(r.actual)}`}`,
      );

  const starter = runTests(language, entryFunction, exercise.starterCode, all);
  if (starter.every((r) => r.passed))
    problems.push('the starter code already passes every test');

  if (exercise.wrongCode) {
    const wrong = runTests(
      language,
      entryFunction,
      exercise.wrongCode,
      exercise.hiddenTests,
    );
    if (wrong.every((r) => r.passed))
      problems.push('wrongCode passes every hidden test (tests are too weak)');
  }
  return problems;
}
