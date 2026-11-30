/**
 * Translations of the interactive lesson payloads (docs/11 §3): exercise
 * starter code + test names, AI-prompt task / context / rubric and scenario
 * graphs. Their source text lives in their own columns, in the source
 * locale of the course their lesson belongs to; translations are
 * `ContentTranslation(EXERCISE | AI_PROMPT | SCENARIO, <own id>, locale,
 * field)` rows. JSON fields are structure-locked to the source
 * (libs/domain runner-translations) when saved and again when served — a
 * translation that no longer fits the source is never served, the source is.
 */

import {
  rubricTranslationIssues,
  scenarioTranslationIssues,
  testNamesTranslationIssues,
  type ScenarioGraph,
} from '@codify/domain';
import { toTests } from '../exercises/exercise-tests.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import type { ContentLocalizer } from './content-localizer.service.js';
import { noteTranslationFallback } from './translation-context.js';
import type { TranslatableEntityType } from './translations.logic.js';

/** `_translation` meta of a localized view (same shape as lesson reads). */
export interface TranslationMeta {
  /** Locale the caller asked for. */
  locale: string;
  /** Locale the content is in: `locale`, or the source on a fallback. */
  source: string;
  /** True when any translatable part was served in the source locale. */
  fallback: boolean;
}

export type RunnerEntityType = Extract<
  TranslatableEntityType,
  'EXERCISE' | 'AI_PROMPT' | 'SCENARIO'
>;

/** `Lesson` column that points at each runner entity. */
export const RUNNER_LESSON_KEY = {
  EXERCISE: 'exerciseId',
  AI_PROMPT: 'aiPromptId',
  SCENARIO: 'scenarioId',
} as const satisfies Record<RunnerEntityType, string>;

/** JSON fields are stored / listed pretty-printed so they can be edited. */
const json = (v: unknown) => JSON.stringify(v, null, 2);

export interface ExerciseSource {
  id: string;
  starterCode: string;
  visibleTestsJson: unknown;
  hiddenTestsJson?: unknown;
}
export interface AiPromptSource {
  id: string;
  promptText: string;
  contextText: string | null;
  graderNotes?: string | null;
  rubricJson: unknown;
  passThreshold: number;
}
export interface ScenarioSource {
  id: string;
  graphJson: unknown;
}

/** Test id → name, visible then hidden (the source of `testNames`). */
export function exerciseTestNames(
  visible: unknown,
  hidden: unknown,
): Record<string, string> {
  const names: Record<string, string> = {};
  for (const t of [...toTests(visible), ...toTests(hidden)])
    names[t.id] = t.name;
  return names;
}

// ─── Source values (translation workspace + fallback detection) ──────────

export function exerciseSourceValues(
  ex: Omit<ExerciseSource, 'id'>,
): Record<string, string | null> {
  const names = exerciseTestNames(ex.visibleTestsJson, ex.hiddenTestsJson);
  return {
    starterCode: ex.starterCode || null,
    testNames: Object.keys(names).length ? json(names) : null,
  };
}

export function aiPromptSourceValues(
  p: Omit<AiPromptSource, 'id' | 'passThreshold'>,
): Record<string, string | null> {
  return {
    promptText: p.promptText || null,
    contextText: p.contextText || null,
    graderNotes: p.graderNotes || null,
    rubric:
      Array.isArray(p.rubricJson) && p.rubricJson.length
        ? json(p.rubricJson)
        : null,
  };
}

export function scenarioSourceValues(
  s: Omit<ScenarioSource, 'id'>,
): Record<string, string | null> {
  return { graph: s.graphJson == null ? null : json(s.graphJson) };
}

// ─── Validation on save ──────────────────────────────────────────────────

export type RunnerTranslationCheck =
  | { ok: true; stored: string }
  | { ok: false; issues: string[] };

function parse(value: string | null | undefined): unknown {
  if (!value) return undefined;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return undefined;
  }
}

/**
 * Check a translated JSON field (`testNames`, `rubric`, `graph`) against
 * its source value: valid JSON with the source's structure. Returns the
 * normalised value to store, the problems, or null for plain-text fields.
 */
export function checkRunnerTranslation(
  entityType: string,
  field: string,
  sourceValue: string | null | undefined,
  value: string,
  passThreshold = 70,
): RunnerTranslationCheck | null {
  const kind = `${entityType}.${field}`;
  if (
    kind !== 'EXERCISE.testNames' &&
    kind !== 'AI_PROMPT.rubric' &&
    kind !== 'SCENARIO.graph'
  )
    return null;
  const translated = parse(value);
  if (translated === undefined)
    return { ok: false, issues: ['Not valid JSON'] };
  const source = parse(sourceValue);
  const issues =
    kind === 'EXERCISE.testNames'
      ? testNamesTranslationIssues(Object.keys(source ?? {}), translated)
      : kind === 'AI_PROMPT.rubric'
        ? rubricTranslationIssues(source ?? [], translated, passThreshold)
        : scenarioTranslationIssues(source, translated);
  return issues.length
    ? { ok: false, issues }
    : { ok: true, stored: json(translated) };
}

// ─── Delivery ────────────────────────────────────────────────────────────

/** Source locale of the course an attached entity's lesson belongs to. */
export async function attachedSourceLocale(
  prisma: Pick<PrismaService, 'lesson'>,
  where:
    | { exerciseId: string }
    | { aiPromptId: string }
    | { scenarioId: string },
): Promise<string | null> {
  const lesson = await prisma.lesson.findFirst({
    where,
    select: {
      module: { select: { course: { select: { sourceLocale: true } } } },
    },
  });
  return lesson?.module?.course?.sourceLocale ?? null;
}

interface Resolved {
  /** The translation of a field, or undefined when there is none. */
  get(field: string): string | undefined;
  /** The field's translation is marked outdated (its source changed). */
  outdated(field: string): boolean;
  /** Locale the caller asked for. */
  locale: string;
  /** Finish: a field's translation turned out unusable → source served. */
  meta(stale: boolean): TranslationMeta;
}

async function resolve(
  localizer: ContentLocalizer | undefined,
  entityType: RunnerEntityType,
  id: string,
  sourceLocale: string | null | undefined,
  values: Record<string, string | null>,
  locale?: string,
  optionalFields?: readonly string[],
): Promise<Resolved | null> {
  if (!localizer || !sourceLocale) return null;
  const localized = await localizer.localize(
    [{ entityType, items: [{ id, sourceLocale, values }], optionalFields }],
    locale,
  );
  return {
    get: (field) => localized.text(entityType, id, field, null) ?? undefined,
    outdated: (field) => localized.isOutdated(entityType, id, field),
    locale: localized.locale,
    meta: (stale) => {
      if (stale) noteTranslationFallback(sourceLocale);
      const fallback = stale || localized.fallbackFrom != null;
      return {
        locale: localized.locale,
        source: fallback ? sourceLocale : localized.locale,
        fallback,
      };
    },
  };
}

const sourceMeta = (sourceLocale?: string | null): TranslationMeta | null =>
  sourceLocale
    ? { locale: sourceLocale, source: sourceLocale, fallback: false }
    : null;

export interface LocalizedExercise {
  starterCode: string;
  /** Display name of a test: its translation, else `sourceName`. */
  testName(id: string, sourceName: string): string;
  /** Null when the exercise has no course to take a source locale from. */
  translation: TranslationMeta | null;
}

/**
 * An exercise's starter code and test names in the caller's content locale
 * (`locale` overrides the request's). Test names are applied per test id,
 * so tests added since the translation keep their source name.
 */
export async function localizeExercise(
  localizer: ContentLocalizer | undefined,
  sourceLocale: string | null | undefined,
  ex: ExerciseSource,
  locale?: string,
): Promise<LocalizedExercise> {
  const values = exerciseSourceValues(ex);
  const r = await resolve(
    localizer,
    'EXERCISE',
    ex.id,
    sourceLocale,
    values,
    locale,
  );
  if (!r)
    return {
      starterCode: ex.starterCode,
      testName: (_id, name) => name,
      translation: sourceMeta(sourceLocale),
    };
  const raw = r.get('testNames');
  const parsed = parse(raw);
  const names =
    parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  const translated = (id: string): string | null => {
    const v = Object.hasOwn(names, id) ? names[id] : null;
    return typeof v === 'string' && v.trim() ? v : null;
  };
  const sourceIds = Object.keys(parse(values['testNames']) ?? {});
  const stale = raw !== undefined && sourceIds.some((id) => !translated(id));
  return {
    starterCode: r.get('starterCode') ?? ex.starterCode,
    testName: (id, name) => translated(id) ?? name,
    translation: r.meta(stale),
  };
}

export interface LocalizedAiPrompt {
  promptText: string;
  contextText: string | null;
  /** Judge-only guidance, in the same locale as the rubric. */
  graderNotes: string | null;
  /** The rubric to show AND grade with (source order). */
  rubricJson: unknown;
  /**
   * Locale of `rubricJson`: the requested locale when its translated rubric
   * is served, else the source locale. Explanations are written in it, so
   * they match the criteria labels the learner reads.
   */
  rubricLocale: string | null;
  translation: TranslationMeta | null;
}

/**
 * An AI prompt's task, context and rubric in the caller's content locale.
 * The translated rubric is used only while it is current (not marked
 * outdated by a source edit) and still fits the source rubric
 * (`rubricTranslationIssues`); otherwise the source rubric is, so learners
 * are never graded by rules the author has since changed. `graderNotes` is
 * judge-only: a missing translation of it is not a learner-facing fallback.
 */
export async function localizeAiPrompt(
  localizer: ContentLocalizer | undefined,
  sourceLocale: string | null | undefined,
  p: AiPromptSource,
  locale?: string,
): Promise<LocalizedAiPrompt> {
  const r = await resolve(
    localizer,
    'AI_PROMPT',
    p.id,
    sourceLocale,
    aiPromptSourceValues(p),
    locale,
    ['graderNotes'],
  );
  const source = {
    promptText: p.promptText,
    contextText: p.contextText,
    graderNotes: p.graderNotes ?? null,
    rubricJson: p.rubricJson,
  };
  if (!r)
    return {
      ...source,
      rubricLocale: sourceLocale ?? null,
      translation: sourceMeta(sourceLocale),
    };
  const raw = r.get('rubric');
  let rubricJson = p.rubricJson;
  let rubricLocale: string | null = sourceLocale ?? null;
  let stale = false;
  if (raw !== undefined) {
    const translated = parse(raw);
    stale =
      r.outdated('rubric') ||
      rubricTranslationIssues(p.rubricJson, translated, p.passThreshold)
        .length > 0;
    if (!stale) {
      rubricLocale = r.locale;
      const byId = new Map(
        (translated as { id: string }[]).map((c) => [c.id, c]),
      );
      rubricJson = (p.rubricJson as { id: string }[]).map((c) =>
        byId.get(c.id),
      );
    }
  }
  return {
    promptText: r.get('promptText') ?? p.promptText,
    contextText: r.get('contextText') ?? p.contextText,
    graderNotes: r.get('graderNotes') ?? p.graderNotes ?? null,
    rubricJson,
    rubricLocale,
    translation: r.meta(stale),
  };
}

export interface LocalizedScenario {
  graph: ScenarioGraph;
  translation: TranslationMeta | null;
}

/**
 * A scenario graph in the caller's content locale — the translated graph
 * only while it has the source's nodes, choices and edges, so a path
 * walked on either graph is valid on the other.
 */
export async function localizeScenario(
  localizer: ContentLocalizer | undefined,
  sourceLocale: string | null | undefined,
  s: ScenarioSource,
  locale?: string,
): Promise<LocalizedScenario> {
  const graph = s.graphJson as ScenarioGraph;
  const r = await resolve(
    localizer,
    'SCENARIO',
    s.id,
    sourceLocale,
    scenarioSourceValues(s),
    locale,
  );
  if (!r) return { graph, translation: sourceMeta(sourceLocale) };
  const raw = r.get('graph');
  if (raw === undefined) return { graph, translation: r.meta(false) };
  const translated = parse(raw);
  const stale = scenarioTranslationIssues(graph, translated).length > 0;
  return {
    graph: stale ? graph : (translated as ScenarioGraph),
    translation: r.meta(stale),
  };
}
