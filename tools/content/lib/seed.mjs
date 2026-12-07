/**
 * Writes the launch courses through the admin API, so every lesson goes
 * through the same validation as content authored in the admin app (lesson
 * schema, scenario graph, rubric rules, exercise verification on the code
 * runner).
 *
 * Each course is created in its source language (English) and every
 * translation is stored through the Translations API: course, module and
 * lesson text, starter code and test names, AI prompts with their rubric,
 * and scenario dialogue.
 *
 * Idempotent and resumable. A course is found by its slug, modules and
 * lessons by their (source-language) title: missing pieces are created, existing ones are
 * brought back to the spec, the curriculum order and the free lessons are
 * set, every reference solution is verified, and the course is published
 * last. Modules or lessons that exist in the database but not in the spec
 * are reported and left alone.
 */

import { plain } from './blocks.mjs';
import { minutesOf } from './validate.mjs';

export class SeedError extends Error {}

/** How many times one call waits out a 429 before giving up. */
const MAX_RATE_LIMIT_RETRIES = 10;

/** `Retry-After` (seconds or an HTTP date) → ms to wait, with 1 s slack. */
export function retryAfterMs(header, now = Date.now()) {
  const seconds = Number(header);
  if (header && Number.isFinite(seconds)) return (seconds + 1) * 1000;
  const date = header ? Date.parse(header) : NaN;
  if (Number.isFinite(date)) return Math.max(0, date - now) + 1000;
  return 30_000;
}

export function createClient({ apiUrl, token, locale }) {
  const base = apiUrl.replace(/\/+$/, '');
  const headers = {
    'content-type': 'application/json',
    authorization: `Bearer ${token}`,
    // Titles are read back in the source locale: lessons are matched by title.
    ...(locale ? { 'accept-language': locale } : {}),
  };
  async function call(method, path, body) {
    // One key per logical call, reused on retries so a write that landed
    // before its 429 is not applied twice.
    const key = method === 'GET' ? null : crypto.randomUUID();
    let r;
    for (let attempt = 1; ; attempt++) {
      r = await fetch(base + path, {
        method,
        headers: key ? { ...headers, 'idempotency-key': key } : headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      // The API rate-limits every user, staff included (60/min, docs/14
      // §7) and throttling stays on in production: wait as told and retry.
      if (r.status !== 429 || attempt >= MAX_RATE_LIMIT_RETRIES) break;
      const wait = retryAfterMs(r.headers.get('retry-after'));
      await r.body?.cancel();
      process.stdout.write(
        `  … rate limited, waiting ${Math.ceil(wait / 1000)}s\n`,
      );
      await new Promise((done) => setTimeout(done, wait));
    }
    const text = await r.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = text;
    }
    if (!r.ok) {
      const err = new SeedError(
        `${method} ${path} → ${r.status}: ${typeof json === 'string' ? json : JSON.stringify(json)}`,
      );
      err.status = r.status;
      err.body = json;
      throw err;
    }
    return json;
  }
  return {
    get: (p) => call('GET', p),
    post: (p, b = {}) => call('POST', p, b),
    patch: (p, b) => call('PATCH', p, b),
    put: (p, b) => call('PUT', p, b),
    /** GET that answers `null` on 404. */
    find: async (p) => {
      try {
        return await call('GET', p);
      } catch (err) {
        if (err.status === 404) return null;
        throw err;
      }
    },
  };
}

/** Queue of translation rows, sent in batches (the API takes 200 per call). */
export function createTranslationQueue(api) {
  const items = [];
  return {
    add(entityType, entityId, locale, field, value) {
      if (value === undefined || value === null || value === '') return;
      items.push({
        entityType,
        entityId,
        locale,
        field,
        value: typeof value === 'string' ? value : JSON.stringify(value),
      });
    },
    async flush() {
      // Lesson bodies are large: keep the batches small.
      while (items.length)
        await api.put('/admin/translations', { items: items.splice(0, 20) });
    },
  };
}

const lessonDoc = (course, lesson) => ({
  type: 'doc',
  version: 1,
  attrs: { sourceLocale: course.locale },
  content: lesson.content,
});

const withIds = (tests, prefix) =>
  tests.map((t, i) => ({
    id: `${prefix}${i + 1}`,
    name: t.name,
    args: t.args,
    expected: t.expected,
  }));

/** Authoring-only fields (`quality`) never reach the stored graph. */
const cleanGraph = (graph) => ({
  startId: graph.startId,
  nodes: Object.fromEntries(
    Object.entries(graph.nodes).map(([id, n]) => [
      id,
      {
        id: n.id,
        speaker: n.speaker,
        text: n.text,
        choices: n.choices.map((c) => ({
          id: c.id,
          label: c.label,
          ...(c.to ? { to: c.to } : {}),
          ...(c.ending ? { ending: true, outcome: c.outcome } : {}),
        })),
      },
    ]),
  ),
});

/**
 * Categories keep their English text in their own columns (the API reads
 * column text as English, docs/11 §3); every other language is stored as a
 * translation.
 */
export async function ensureCategories(api, categories, log) {
  const { items } = await api.get('/categories?take=200');
  const ids = new Map();
  const translations = createTranslationQueue(api);
  for (const [i, spec] of categories.entries()) {
    const body = {
      slug: spec.slug,
      name: spec.name,
      description: spec.description,
      iconName: spec.iconName,
      colorToken: spec.colorToken,
      sortOrder: (i + 1) * 10,
      goals: spec.goals ?? [],
    };
    const found = items.find((c) => c.slug === spec.slug);
    if (found) {
      await api.patch(`/categories/${found.id}`, body);
      ids.set(spec.slug, found.id);
    } else {
      const created = await api.post('/categories', body);
      ids.set(spec.slug, created.id);
      log(`• category "${spec.name}" created`);
    }
    for (const [locale, tr] of Object.entries(spec.translations ?? {})) {
      const id = ids.get(spec.slug);
      translations.add('CATEGORY', id, locale, 'name', tr.name);
      translations.add('CATEGORY', id, locale, 'description', tr.description);
    }
  }
  await translations.flush();
  return ids;
}

async function seedExercise(api, lesson, spec, opts) {
  const e = spec.exercise;
  const body = {
    language: e.language,
    entryFunction: e.entryFunction,
    starterCode: e.starterCode,
    solutionCode: e.solutionCode,
    visibleTests: withIds(e.visibleTests, 'v'),
    hiddenTests: withIds(e.hiddenTests, 'h'),
    timeLimitMs: e.timeLimitMs ?? 2000,
    memoryLimitKb: e.memoryLimitKb ?? 128000,
  };
  const existing = await api.find(`/lessons/${lesson.id}/exercise/admin`);
  let exercise;
  try {
    exercise = existing
      ? await api.patch(`/exercises/${existing.id}`, body)
      : await api.post(`/lessons/${lesson.id}/exercise`, body);
  } catch (err) {
    if (err.body?.code === 'LANGUAGE_NOT_SUPPORTED')
      throw new SeedError(
        `The API cannot run ${e.language}. Start it with JUDGE0_URL (and JUDGE0_AUTH_TOKEN) pointing at a Judge0 instance, or seed the other courses with --only.`,
      );
    throw err;
  }
  for (const [locale, tr] of translationsOf(spec)) {
    const t = tr.exercise;
    opts.translations.add(
      'EXERCISE',
      exercise.id,
      locale,
      'starterCode',
      t.starterCode,
    );
    opts.translations.add('EXERCISE', exercise.id, locale, 'testNames', {
      ...Object.fromEntries(
        t.visibleTests.map((x, i) => [`v${i + 1}`, x.name]),
      ),
      ...Object.fromEntries(t.hiddenTests.map((x, i) => [`h${i + 1}`, x.name])),
    });
  }
  if (opts.verify === false) return;
  const check = await api.post(`/exercises/${exercise.id}/verify`);
  if (!check.ok)
    throw new SeedError(
      `Reference solution of "${spec.title}" did not pass on the code runner (${check.verdict}): ${JSON.stringify((check.results ?? []).filter((r) => !r.passed))}${check.message ? `\n${check.message}` : ''}`,
    );
}

const rubricWithIds = (rubric) =>
  rubric.map((c, i) => ({ id: `r${i + 1}`, ...c }));

/** Grade the two sample answers; `locale` picks a translated rubric. */
async function checkSamples(api, id, title, samples, locale) {
  const tag = locale ? ` [${locale}]` : '';
  const preview = (response) =>
    api.post(`/ai-prompts/${id}/preview`, {
      response,
      ...(locale ? { locale } : {}),
    });
  const good = await preview(samples.good);
  if (!good.passed)
    throw new SeedError(
      `The good sample answer of "${title}"${tag} was not accepted (${good.scorePct}%, ${good.gradedBy}): ${JSON.stringify(good.results.filter((r) => !r.passed))}`,
    );
  const weak = await preview(samples.weak);
  if (weak.passed)
    throw new SeedError(
      `The weak sample answer of "${title}"${tag} was accepted (${weak.scorePct}%, ${weak.gradedBy}); tighten the rubric.`,
    );
}

async function seedAiPrompt(api, lesson, spec, opts) {
  const a = spec.aiPrompt;
  const body = {
    // Shown as plain text: drop the backticks around code.
    promptText: plain(a.promptText),
    contextText: plain(a.contextText ?? ''),
    passThreshold: a.passThreshold,
    // What a good answer contains: for the judge only (docs/17).
    graderNotes: plain(a.graderNotes ?? ''),
    rubric: rubricWithIds(a.rubric),
    ...(a.maxAttempts ? { maxAttempts: a.maxAttempts } : {}),
  };
  const existing = await api.find(`/lessons/${lesson.id}/ai-prompt/admin`);
  const prompt = existing
    ? await api.patch(`/ai-prompts/${existing.id}`, body)
    : await api.post(`/lessons/${lesson.id}/ai-prompt`, body);
  const id = prompt?.id ?? existing?.id;
  for (const [locale, tr] of translationsOf(spec)) {
    const t = tr.aiPrompt;
    opts.translations.add(
      'AI_PROMPT',
      id,
      locale,
      'promptText',
      plain(t.promptText),
    );
    opts.translations.add(
      'AI_PROMPT',
      id,
      locale,
      'contextText',
      plain(t.contextText ?? ''),
    );
    opts.translations.add(
      'AI_PROMPT',
      id,
      locale,
      'rubric',
      rubricWithIds(t.rubric),
    );
    opts.translations.add(
      'AI_PROMPT',
      id,
      locale,
      'graderNotes',
      plain(t.graderNotes ?? ''),
    );
  }
  if (opts.verify === false) return;
  // Grade the sample answers with the API's own grader (the model when
  // ANTHROPIC_API_KEY is set, the offline heuristic otherwise). Translated
  // samples are graded after the translations are stored.
  await checkSamples(api, id, spec.title, a.samples);
  for (const [locale, tr] of translationsOf(spec))
    opts.afterTranslations.push(() =>
      checkSamples(api, id, tr.title, tr.aiPrompt.samples, locale),
    );
}

async function seedScenario(api, lesson, spec, opts) {
  const body = { graph: cleanGraph(spec.scenario) };
  const existing = await api.find(`/lessons/${lesson.id}/scenario/admin`);
  const saved = existing
    ? await api.patch(`/scenarios/${existing.id}`, body)
    : await api.post(`/lessons/${lesson.id}/scenario`, body);
  const id = saved?.id ?? existing?.id;
  for (const [locale, tr] of translationsOf(spec))
    opts.translations.add(
      'SCENARIO',
      id,
      locale,
      'graph',
      cleanGraph(tr.scenario),
    );
}

/** `[locale, translatedLesson]` pairs of a lesson spec. */
const translationsOf = (spec) => Object.entries(spec.translated ?? {});

/**
 * Create or update one course. `opts`: `{ publish = true, verify = true }`.
 * Returns `{ created, lessons, extras }`.
 */
export async function seedCourse(api, course, categoryIds, opts, log) {
  const meta = {
    title: course.title,
    description: course.description,
    difficulty: course.difficulty,
    estimatedMinutes: minutesOf(course),
    categoryIds: course.categories.map((slug) => categoryIds.get(slug)),
  };
  let found = await api.find(`/courses/${course.slug}`);
  const created = !found;
  if (!found) {
    await api.post('/courses', {
      slug: course.slug,
      sourceLocale: course.locale,
      ...meta,
    });
    found = await api.get(`/courses/${course.slug}`);
    log(`• course created`);
  } else {
    if (found.sourceLocale !== course.locale)
      throw new SeedError(
        `Course ${course.slug} exists with source locale ${found.sourceLocale}, not ${course.locale}. Fix it in the admin before seeding.`,
      );
    await api.patch(`/courses/${found.id}`, meta);
    log(`• course exists (${found.status}); bringing it up to the spec`);
  }
  const courseId = found.id;
  const translations = createTranslationQueue(api);
  const afterTranslations = [];
  opts = { ...opts, translations, afterTranslations };
  const locales = Object.entries(course.translations ?? {});
  for (const [locale, tr] of locales) {
    translations.add('COURSE', courseId, locale, 'title', tr.title);
    translations.add('COURSE', courseId, locale, 'description', tr.description);
  }

  const extras = [];
  const moduleByTitle = new Map(
    (await api.get(`/courses/${courseId}/modules`)).map((m) => [m.title, m]),
  );
  const lessonsByModule = new Map(
    (found.modules ?? []).map((m) => [
      m.id,
      new Map(m.lessons.map((l) => [l.title, l])),
    ]),
  );

  const order = [];
  const freeLessonIds = [];
  let count = 0;
  for (const [mi, m] of course.modules.entries()) {
    const mod =
      moduleByTitle.get(m.title) ??
      (await api.post(`/courses/${courseId}/modules`, { title: m.title }));
    moduleByTitle.delete(m.title);
    for (const [locale, tr] of locales)
      translations.add('MODULE', mod.id, locale, 'title', tr.modules[mi].title);
    const existing = lessonsByModule.get(mod.id) ?? new Map();
    const lessonIds = [];

    for (const [li, source] of m.lessons.entries()) {
      // The same lesson in each translation, by position.
      const spec = {
        ...source,
        translated: Object.fromEntries(
          locales.map(([locale, tr]) => [locale, tr.modules[mi].lessons[li]]),
        ),
      };
      const fields = {
        type: spec.type,
        isFree: mi < course.freeModules,
        estimatedMinutes: spec.minutes,
        baseXp: spec.baseXp,
        baseCoins: spec.baseCoins,
      };
      let lesson = existing.get(spec.title);
      existing.delete(spec.title);
      if (!lesson)
        lesson = await api.post(`/modules/${mod.id}/lessons`, {
          title: spec.title,
          ...fields,
        });
      await api.patch(`/lessons/${lesson.id}`, {
        ...fields,
        contentJson: lessonDoc(course, spec),
      });
      for (const [locale, tr] of locales) {
        const t = spec.translated[locale];
        translations.add('LESSON', lesson.id, locale, 'title', t.title);
        translations.add(
          'LESSON',
          lesson.id,
          locale,
          'contentJson',
          lessonDoc(tr, t),
        );
      }
      if (spec.exercise) await seedExercise(api, lesson, spec, opts);
      if (spec.aiPrompt) await seedAiPrompt(api, lesson, spec, opts);
      if (spec.scenario) await seedScenario(api, lesson, spec, opts);
      lessonIds.push(lesson.id);
      if (fields.isFree) freeLessonIds.push(lesson.id);
      count += 1;
    }
    for (const [title, l] of existing) {
      extras.push(`lesson "${title}" (module "${m.title}")`);
      lessonIds.push(l.id);
    }
    order.push({ id: mod.id, lessonIds });
    log(`  ✓ ${m.title} (${m.lessons.length} lessons)`);
  }
  for (const [title, mod] of moduleByTitle) {
    extras.push(`module "${title}"`);
    order.push({
      id: mod.id,
      lessonIds: [...(lessonsByModule.get(mod.id)?.values() ?? [])].map(
        (l) => l.id,
      ),
    });
  }

  await translations.flush();
  for (const check of afterTranslations) await check();

  await api.put(`/courses/${courseId}/curriculum/order`, { modules: order });
  await api.put(`/courses/${courseId}/free-lessons`, {
    lessonIds: freeLessonIds,
  });

  if (opts.publish !== false && found.status !== 'PUBLISHED') {
    await api.post(`/courses/${courseId}/publish`);
    log('• published');
  }
  return { created, lessons: count, extras };
}
