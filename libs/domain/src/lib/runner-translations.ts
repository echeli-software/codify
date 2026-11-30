/**
 * Structure locks for translated interactive-lesson payloads (docs/11 §3):
 * a translated rubric / scenario graph / test-name map may change the text a
 * learner reads (and the terms an answer is matched against) but never what
 * is graded, how much it weighs or where a choice leads. The API runs these
 * when a translation is saved and again before serving one, so a
 * translation that no longer matches its source is rejected / not served.
 *
 * Every function returns human-readable problems naming what differs
 * (empty = ok).
 */

import { validateRubric, type RubricCriterion } from './ai-grading.js';
import {
  validateScenario,
  type ScenarioChoice,
  type ScenarioGraph,
  type ScenarioNode,
} from './scenarios.js';

/** Longest translated test name. */
export const MAX_TEST_NAME_LENGTH = 200;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);

const quoted = (ids: Iterable<string>) =>
  [...ids].map((id) => `"${id}"`).join(', ');

/**
 * A translated rubric: valid on its own (`validateRubric`) and the same
 * criteria as the source — matched by id, with the same `kind` and
 * `weight`. `label` and `config` are free to differ.
 */
export function rubricTranslationIssues(
  source: unknown,
  translated: unknown,
  passThreshold: number,
): string[] {
  if (!Array.isArray(translated))
    return ['rubric must be an array of criteria'];
  const issues = validateRubric(translated, passThreshold);
  const sourceById = new Map<string, Partial<RubricCriterion>>();
  for (const c of Array.isArray(source) ? source : []) {
    const id = (c as Partial<RubricCriterion> | null)?.id;
    if (typeof id === 'string') sourceById.set(id, c);
  }
  const seen = new Set<string>();
  for (const raw of translated) {
    const c = (raw ?? {}) as Partial<RubricCriterion>;
    if (typeof c.id !== 'string' || !c.id) continue; // validateRubric said so
    seen.add(c.id);
    const src = sourceById.get(c.id);
    if (!src) {
      issues.push(`criterion "${c.id}" does not exist in the source rubric`);
      continue;
    }
    if (c.kind !== src.kind)
      issues.push(
        `criterion "${c.id}": kind must stay "${String(src.kind)}" (got "${String(c.kind)}")`,
      );
    if (c.weight !== src.weight)
      issues.push(
        `criterion "${c.id}": weight must stay ${String(src.weight)} (got ${String(c.weight)})`,
      );
    if (typeof c.label !== 'string' || !c.label.trim())
      issues.push(`criterion "${c.id}": label is required`);
  }
  const missing = [...sourceById.keys()].filter((id) => !seen.has(id));
  if (missing.length)
    issues.push(`missing criteria from the source rubric: ${quoted(missing)}`);
  return issues;
}

const choiceList = (node: ScenarioNode | undefined): ScenarioChoice[] =>
  Array.isArray(node?.choices) ? node.choices : [];

/**
 * A translated scenario graph: valid on its own (`validateScenario`), same
 * `startId`, same node ids and, per node, the same choices by id with
 * identical `to` and `ending`. `speaker`, `text`, `label` and `outcome` are
 * free to differ.
 */
export function scenarioTranslationIssues(
  source: unknown,
  translated: unknown,
): string[] {
  if (!isRecord(translated) || !isRecord(translated['nodes']))
    return ['graph must be an object with startId and nodes'];
  const t = translated as unknown as ScenarioGraph;
  const s = (
    isRecord(source) && isRecord(source['nodes'])
      ? source
      : { startId: '', nodes: {} }
  ) as unknown as ScenarioGraph;
  const issues = validateScenario(t);
  if (t.startId !== s.startId)
    issues.push(
      `startId must stay "${String(s.startId)}" (got "${String(t.startId)}")`,
    );
  const sourceIds = Object.keys(s.nodes);
  const extra = Object.keys(t.nodes).filter((id) => !Object.hasOwn(s.nodes, id));
  const missing = sourceIds.filter((id) => !Object.hasOwn(t.nodes, id));
  if (extra.length)
    issues.push(`nodes not in the source graph: ${quoted(extra)}`);
  if (missing.length)
    issues.push(`missing nodes from the source graph: ${quoted(missing)}`);
  for (const id of sourceIds) {
    if (!Object.hasOwn(t.nodes, id)) continue;
    const sourceChoices = choiceList(s.nodes[id]);
    const choices = choiceList(t.nodes[id]);
    const byId = new Map(choices.map((c) => [c?.id, c]));
    const sourceChoiceIds = new Set(sourceChoices.map((c) => c.id));
    const extraChoices = choices
      .map((c) => c?.id)
      .filter((cid) => typeof cid === 'string' && !sourceChoiceIds.has(cid));
    if (extraChoices.length)
      issues.push(
        `node "${id}": choices not in the source: ${quoted(extraChoices)}`,
      );
    for (const sc of sourceChoices) {
      const c = byId.get(sc.id);
      if (!c) {
        issues.push(`node "${id}": missing choice "${sc.id}"`);
        continue;
      }
      if ((c.to ?? null) !== (sc.to ?? null))
        issues.push(
          `node "${id}" choice "${sc.id}": "to" must stay ${JSON.stringify(sc.to ?? null)}`,
        );
      if (!!c.ending !== !!sc.ending)
        issues.push(
          `node "${id}" choice "${sc.id}": "ending" must stay ${String(!!sc.ending)}`,
        );
    }
  }
  return issues;
}

/**
 * Translated test names: a JSON object `{ [testId]: name }` naming every
 * test of the exercise (visible and hidden) and nothing else.
 */
export function testNamesTranslationIssues(
  testIds: readonly string[],
  translated: unknown,
): string[] {
  if (!isRecord(translated))
    return ['testNames must be an object mapping test id to translated name'];
  const issues: string[] = [];
  const known = new Set(testIds);
  for (const [id, name] of Object.entries(translated)) {
    if (!known.has(id))
      issues.push(`test "${id}" does not exist in the exercise`);
    else if (typeof name !== 'string' || !name.trim())
      issues.push(`test "${id}": name must be a non-empty string`);
    else if (name.length > MAX_TEST_NAME_LENGTH)
      issues.push(
        `test "${id}": name is longer than ${MAX_TEST_NAME_LENGTH} characters`,
      );
  }
  const missing = testIds.filter((id) => !Object.hasOwn(translated, id));
  if (missing.length) issues.push(`missing test names: ${quoted(missing)}`);
  return issues;
}
