/**
 * The scenario validator (`libs/domain` `validateScenario`, shared with
 * the API) reports problems as English sentences. The editor shows them in
 * the admin's language: each known sentence maps to a key under
 * the scenario `problem` strings. An unknown sentence is shown as it came.
 */
const PATTERNS: readonly [RegExp, string, readonly string[]][] = [
  [/^scenario graph is missing$/, 'graphMissing', []],
  [/^scenario graph has no nodes$/, 'noNodes', []],
  [/^scenario has more than (\d+) nodes$/, 'tooManyNodes', ['max']],
  [/^start node is missing$/, 'startMissing', []],
  [/^start node has no choices$/, 'startNoChoices', []],
  [/^node "(.*)" is not an object$/, 'nodeNotObject', ['node']],
  [/^node "(.*)" has mismatched id "(.*)"$/, 'nodeIdMismatch', ['node', 'id']],
  [/^node "(.*)" has no text$/, 'nodeNoText', ['node']],
  [/^node "(.*)" choices must be a list$/, 'choicesNotList', ['node']],
  [
    /^node "(.*)" has more than (\d+) choices$/,
    'tooManyChoices',
    ['node', 'max'],
  ],
  [/^a choice in "(.*)" has no id$/, 'choiceNoId', ['node']],
  [
    /^node "(.*)" has duplicate choice id "(.*)"$/,
    'duplicateChoice',
    ['node', 'choice'],
  ],
  [
    /^choice "(.*)" in "(.*)" has no label$/,
    'choiceNoLabel',
    ['choice', 'node'],
  ],
  [
    /^choice "(.*)" in "(.*)" points to a missing node$/,
    'choiceMissingNode',
    ['choice', 'node'],
  ],
  [/^scenario has no ending$/, 'noEnding', []],
  [/^no ending is reachable from the start node$/, 'endingUnreachable', []],
];

export type Translate = (
  key: string,
  params?: Record<string, unknown>,
) => string;

/** One validator sentence in the admin's language. */
export function translateScenarioProblem(
  problem: string,
  t: Translate,
): string {
  for (const [pattern, key, names] of PATTERNS) {
    const m = pattern.exec(problem);
    if (!m) continue;
    const params: Record<string, string> = {};
    names.forEach((name, i) => (params[name] = m[i + 1]));
    return t('admin.scenario.problem.' + key, params);
  }
  return problem;
}

/**
 * The API joins several problems with "; ". Split them, drop the ones the
 * editor already lists itself, and translate the rest.
 */
export function serverOnlyProblems(
  fromApi: readonly string[],
  local: readonly string[],
): string[] {
  const known = new Set(local);
  const out: string[] = [];
  for (const p of fromApi.flatMap((e) => e.split('; ')))
    if (p && !known.has(p) && !out.includes(p)) out.push(p);
  return out;
}
