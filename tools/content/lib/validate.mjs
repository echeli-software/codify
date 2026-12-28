/**
 * Static checks for the launch courses. Runs without the API and answers the
 * question an author can't easily answer by reading one lesson at a time:
 * does the catalog make sense as a whole?
 *
 *   - structure: lengths and shapes the API will accept (the API re-validates);
 *   - pedagogy: every reading checks understanding, every module is graded,
 *     quizzes explain their answer, exercises have honest tests, AI-graded
 *     answers have a sample that passes and one that fails, scenarios have a
 *     good and a bad ending;
 *   - coherence: each concept is taught once in the whole catalog (no
 *     redundancy) and only used after it was taught, in this course or in a
 *     declared prerequisite (no gaps).
 */

const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,58}[a-z0-9])?$/;
const CONCEPT = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)+$/;
const ENTRY = /^[A-Za-z_][A-Za-z0-9_]{0,79}$/;
const CODE_LANGUAGE = /^[A-Za-z0-9+#._-]{1,40}$/;
const EXERCISE_LANGUAGES = ['javascript', 'typescript', 'python'];
const GRADED = ['QUIZ', 'EXERCISE', 'AI_PROMPT', 'SCENARIO', 'CAPSTONE'];
const PLACEHOLDER = /\b(TODO|FIXME|TBD)\b|lorem ipsum|\bxxx\b/;
const MAX_DOC_BYTES = 500_000;

const fold = (s) => s.normalize('NFKD').replace(/\p{M}/gu, '');
const hasAccent = (s) => fold(s) !== s.normalize('NFKD');
const norm = (s) => s.normalize('NFKD').toLowerCase();
const words = (s) => (s.trim().match(/\S+/g) ?? []).length;

/** All text of a block tree (prose only; code blocks are skipped). */
export function proseOf(blocks) {
  const out = [];
  const walk = (n) => {
    if (!n || typeof n !== 'object') return;
    if (n.type === 'codeBlock') return;
    if (n.type === 'quiz') {
      out.push(n.attrs.question, ...n.attrs.options.map((o) => o.text));
      return;
    }
    if (n.type === 'text') out.push(n.text);
    (n.content ?? []).forEach(walk);
  };
  blocks.forEach(walk);
  return out.join(' ');
}

const blocksOfType = (blocks, type) => {
  const found = [];
  const walk = (n) => {
    if (!n || typeof n !== 'object') return;
    if (n.type === type) found.push(n);
    (n.content ?? []).forEach(walk);
  };
  blocks.forEach(walk);
  return found;
};

// ─── AI rubric (mirrors libs/domain ai-grading + the dev heuristic) ────────

function gradeCriterion(response, c) {
  const text = norm(response);
  const cfg = c.config ?? {};
  switch (c.kind) {
    case 'keyword': {
      const all = cfg.all ?? [];
      const any = cfg.any ?? [];
      return (
        all.every((k) => text.includes(norm(k))) &&
        (any.length === 0 || any.some((k) => text.includes(norm(k))))
      );
    }
    case 'minWords':
      return words(response) >= cfg.min;
    case 'maxWords':
      return words(response) <= cfg.max;
    case 'llm': {
      const concepts = cfg.concepts ?? [];
      const hit = concepts.filter((k) => text.includes(norm(k)));
      return concepts.length > 0 && hit.length * 2 >= concepts.length;
    }
    default:
      return false;
  }
}

/** Score (0–100) of a sample answer with the offline graders. */
export function gradeSample(response, rubric) {
  const total = rubric.reduce((sum, c) => sum + c.weight, 0);
  const got = rubric
    .filter((c) => gradeCriterion(response, c))
    .reduce((sum, c) => sum + c.weight, 0);
  return total === 0 ? 0 : Math.round((got / total) * 100);
}

// ─── Scenario ──────────────────────────────────────────────────────────────

function checkScenario(graph, err) {
  if (!graph?.nodes?.[graph.startId]) return err('scenario has no start node');
  const nodes = graph.nodes;
  const reachable = new Set();
  const stack = [graph.startId];
  while (stack.length) {
    const id = stack.pop();
    if (reachable.has(id)) continue;
    reachable.add(id);
    for (const c of nodes[id]?.choices ?? [])
      if (c.to && nodes[c.to]) stack.push(c.to);
  }
  const qualities = new Set();
  const closings = new Set();
  for (const [id, n] of Object.entries(nodes)) {
    if (!reachable.has(id)) err(`scenario node "${id}" is never reached`);
    if (!n.text) err(`scenario node "${id}" has no text`);
    if (!n.speaker) err(`scenario node "${id}" has no speaker`);
    if (n.choices.length === 1)
      err(`scenario node "${id}" offers a single choice (no decision)`);
    if (n.choices.length > 4)
      err(`scenario node "${id}" has more than 4 choices`);
    for (const c of n.choices) {
      if (!c.label) err(`a choice in "${id}" has no label`);
      else if (c.label.length > 140)
        err(`choice "${c.label.slice(0, 30)}…" in "${id}" is over 140 chars`);
      if (!c.to || !nodes[c.to])
        err(`choice "${c.label}" in "${id}" points to a missing node`);
      if (c.ending) {
        qualities.add(c.quality);
        if (closings.has(c.to))
          err(`two endings share the closing node "${c.to}"`);
        closings.add(c.to);
        if (!c.outcome || c.outcome.length > 40)
          err(`ending "${c.label}" needs an outcome label of ≤ 40 chars`);
        if (nodes[c.to] && nodes[c.to].choices.length > 0)
          err(`ending "${c.label}" must point to a closing() node`);
        if (!['good', 'ok', 'bad'].includes(c.quality))
          err(`ending "${c.label}" has an unknown quality "${c.quality}"`);
      } else if (nodes[c.to] && nodes[c.to].choices.length === 0) {
        err(`choice "${c.label}" reaches a closing node without end()`);
      }
    }
  }
  if (!qualities.has('good')) err('scenario has no good ending');
  if (!qualities.has('bad')) err('scenario has no bad ending');
  const depth = (id, seen) => {
    let best = 0;
    for (const c of nodes[id].choices) {
      if (c.ending) best = Math.max(best, 1);
      else if (nodes[c.to] && !seen.has(c.to))
        best = Math.max(best, 1 + depth(c.to, new Set([...seen, c.to])));
    }
    return best;
  };
  if (depth(graph.startId, new Set([graph.startId])) < 2)
    err('scenario needs at least two decisions on its longest path');
}

// ─── Lesson ────────────────────────────────────────────────────────────────

/** Right answers (option texts) that a quiz text gives away. */
function revealedAnswers(a) {
  const ids = new Set(a.correctOptionIds);
  const right =
    a.kind === 'match'
      ? a.targets.filter((t) =>
          a.correctOptionIds.some((c) => c.endsWith(`:${t.id}`)),
        )
      : a.kind === 'order'
        ? []
        : a.options.filter((o) => ids.has(o.id));
  // Whole words only: the answer "7" is not in "17".
  const pad = (t) =>
    ` ${norm(t)
      .replace(/[^\p{L}\p{N}_%$]+/gu, ' ')
      .trim()} `;
  const hint = pad(a.hint);
  return right
    .map((o) => o.text)
    .filter((t) => {
      const needle = pad(t);
      // Symbols only (`&&`): compare the raw text.
      return needle.trim() ? hint.includes(needle) : a.hint.includes(t.trim());
    });
}

function checkQuiz(q, err, warn) {
  const a = q.attrs;
  const label = `quiz "${String(a.question).slice(0, 40)}…"`;
  if (!a.question || a.question.length > 1000) err(`${label}: bad question`);
  if (/\n/.test(a.question ?? ''))
    err(
      `${label}: no line breaks in a question; put code in a code() block before the quiz`,
    );
  for (const t of [
    a.question,
    a.explanation,
    a.hint,
    ...a.options.map((o) => o.text),
  ])
    if (/\*\*\S(?:[^*]*\S)?\*\*/.test(t ?? ''))
      err(`${label}: quiz text is plain; remove the **bold** markup`);
  if (!a.explanation) err(`${label}: needs an explanation`);
  else if (a.explanation.length > 2000) err(`${label}: explanation too long`);
  if (!a.hint) warn(`${label}: has no hint for a wrong answer`);
  else {
    if (a.hint.length > 300) err(`${label}: hint too long (max 300)`);
    for (const t of revealedAnswers(a))
      warn(`${label}: the hint contains the right answer "${t}"`);
  }
  if (a.options.length < 2 || a.options.length > 10)
    err(`${label}: needs 2–10 options`);
  const texts = a.options.map((o) => o.text?.trim());
  if (texts.some((t) => !t || t.length > 500)) err(`${label}: bad option text`);
  if (new Set(texts).size !== texts.length) err(`${label}: repeated option`);
  if (a.kind === 'single' && a.options.length < 3)
    err(`${label}: single choice needs at least 3 options`);
  if (a.kind === 'single' && a.correctOptionIds.length !== 1)
    err(`${label}: single choice needs exactly one correct option`);
  if (a.kind === 'multiple') {
    if (a.correctOptionIds.length < 2)
      err(`${label}: multiple choice needs at least 2 correct options`);
    if (a.correctOptionIds.length === a.options.length)
      err(`${label}: every option is correct`);
  }
  if (a.kind === 'order' && a.options.length < 3)
    err(`${label}: order needs at least 3 steps`);
  if (a.kind === 'match') {
    if (a.options.length < 3) err(`${label}: match needs at least 3 pairs`);
    const rights = (a.targets ?? []).map((t) => t.text?.trim());
    if (new Set(rights).size !== rights.length)
      err(`${label}: repeated answer on the right`);
  }
}

function checkExercise(l, err) {
  const e = l.exercise;
  if (!e) return err('exercise lesson without an exercise');
  if (!EXERCISE_LANGUAGES.includes(e.language))
    err(`unsupported exercise language "${e.language}"`);
  if (!ENTRY.test(e.entryFunction ?? '')) err('bad entryFunction');
  for (const field of ['starterCode', 'solutionCode'])
    if (typeof e[field] !== 'string' || !e[field] || e[field].length > 20000)
      err(`exercise ${field} missing or too long`);
  if (!e.starterCode?.includes(e.entryFunction))
    err('starterCode does not declare the entry function');
  if (!e.solutionCode?.includes(e.entryFunction))
    err('solutionCode does not declare the entry function');
  if ((e.visibleTests ?? []).length < 2) err('needs at least 2 visible tests');
  if ((e.hiddenTests ?? []).length < 2) err('needs at least 2 hidden tests');
  const names = [...(e.visibleTests ?? []), ...(e.hiddenTests ?? [])].map(
    (t) => t.name,
  );
  if (names.some((n) => !n)) err('every test needs a name');
  if (new Set(names).size !== names.length) err('test names must be unique');
  if (l.content.length === 0) err('exercise needs instructions in content');
}

function checkAiPrompt(l, err) {
  const a = l.aiPrompt;
  if (!a) return err(`${l.type} lesson without an aiPrompt`);
  if (!a.promptText || a.promptText.length > 8000) err('bad promptText');
  if ((a.contextText ?? '').length > 8000) err('contextText too long');
  // Learners see contextText. What a good answer contains is for the judge.
  if ((a.graderNotes ?? '').length > 1500) err('graderNotes too long');
  if (
    /good answer|boa resposta|must contain|deve conter/i.test(
      a.contextText ?? '',
    )
  )
    err(
      'contextText is shown to the learner; move grading guidance to graderNotes',
    );
  if (!Number.isInteger(a.passThreshold) || a.passThreshold < 40)
    err('passThreshold must be an integer ≥ 40');
  if (!Array.isArray(a.rubric) || a.rubric.length < 3)
    return err('rubric needs at least 3 criteria');
  if (!a.rubric.some((c) => c.kind === 'llm'))
    err('rubric needs at least one llm criterion (quality, not keywords)');
  for (const c of a.rubric) {
    const where = `criterion "${c.label}"`;
    if (!c.label || c.label.length > 200) err(`${where}: bad label`);
    if (!Number.isInteger(c.weight) || c.weight < 1) err(`${where}: weight`);
    const cfg = c.config ?? {};
    if (c.kind === 'keyword') {
      const all = cfg.all ?? [];
      const any = cfg.any ?? [];
      if (all.length + any.length === 0) err(`${where}: no terms`);
      // Matching keeps accents, so "validação" would miss "validacao".
      for (const k of all)
        if (hasAccent(k))
          err(
            `${where}: "${k}" in all[] has an accent; use an accent-free stem`,
          );
      for (const k of any)
        if (hasAccent(k) && !any.some((o) => norm(o) === norm(fold(k))))
          err(`${where}: add the accent-free form of "${k}" to any[]`);
    }
    if (c.kind === 'llm') {
      const concepts = cfg.concepts ?? [];
      if (!cfg.instruction) err(`${where}: llm needs an instruction`);
      if (concepts.length < 3) err(`${where}: llm needs ≥ 3 concepts`);
      for (const k of concepts)
        if (hasAccent(k))
          err(
            `${where}: concept "${k}" has an accent; use an accent-free stem`,
          );
    }
    if (c.kind === 'minWords' && !(cfg.min >= 1)) err(`${where}: min`);
    if (c.kind === 'maxWords' && !(cfg.max >= 1)) err(`${where}: max`);
  }
  const { good, weak } = a.samples ?? {};
  if (!good || !weak)
    return err('aiPrompt needs samples: { good, weak } answers');
  const goodScore = gradeSample(good, a.rubric);
  const weakScore = gradeSample(weak, a.rubric);
  if (goodScore < a.passThreshold)
    err(`the good sample scores ${goodScore} < ${a.passThreshold}`);
  if (weakScore >= a.passThreshold)
    err(`the weak sample passes (${weakScore} ≥ ${a.passThreshold})`);
}

function checkLesson(l, err, warn) {
  if (!l.title || l.title.length > 120) err('bad title');
  if (!Number.isInteger(l.minutes) || l.minutes < 2 || l.minutes > 20)
    err('minutes must be an integer between 2 and 20');
  if (JSON.stringify(l.content).length > MAX_DOC_BYTES) err('content too big');

  for (const b of l.content)
    if (
      [
        'callout',
        'table',
        'quiz',
        'embed',
        'videoBlock',
        'exerciseRef',
      ].includes(b.type) === false &&
      blocksOfType([b], 'quiz').length + blocksOfType([b], 'callout').length > 0
    )
      err(`${b.type} contains a root-only block (quiz/callout)`);
  for (const c of blocksOfType(l.content, 'callout'))
    if (blocksOfType(c.content, 'callout').length)
      err('callout inside a callout');
  for (const c of blocksOfType(l.content, 'codeBlock')) {
    if (!CODE_LANGUAGE.test(c.attrs.language ?? ''))
      err(`code block with a bad language "${c.attrs.language}"`);
    if (!c.content?.[0]?.text) err('empty code block');
  }

  const quizzes = l.content.filter((b) => b.type === 'quiz');
  quizzes.forEach((q) => checkQuiz(q, err, warn));
  const prose = proseOf(l.content.filter((b) => b.type !== 'quiz'));
  const text = JSON.stringify([l.content, l.exercise?.starterCode, l.aiPrompt]);
  if (PLACEHOLDER.test(proseOf(l.content))) err('placeholder text left in');
  if (/\bem breve\b/i.test(text)) warn('mentions "em breve"');

  switch (l.type) {
    case 'READING':
      if (quizzes.length < 1)
        err('a reading needs at least one quiz to check understanding');
      if (words(prose) < 90) err(`reading is too thin (${words(prose)} words)`);
      if (words(prose) > 520)
        err(`reading is too long for one session (${words(prose)} words)`);
      break;
    case 'QUIZ':
      if (quizzes.length < 4) err('a quiz lesson needs at least 4 questions');
      break;
    case 'EXERCISE':
      checkExercise(l, err);
      break;
    case 'AI_PROMPT':
    case 'CAPSTONE':
      checkAiPrompt(l, err);
      if (l.content.length === 0) err('needs a briefing in content');
      break;
    case 'SCENARIO':
      if (!l.scenario) err('scenario lesson without a scenario');
      else checkScenario(l.scenario, err);
      if (l.content.length === 0) err('needs a briefing in content');
      break;
    default:
      err(`unknown lesson type "${l.type}"`);
  }

  for (const key of ['teaches', 'practices', 'requires'])
    for (const c of l[key])
      if (!CONCEPT.test(c)) err(`bad concept id "${c}" in ${key}`);
  if (l.teaches.length + l.practices.length === 0)
    err('declares neither teaches nor practices');
  if (l.type === 'READING' && l.teaches.length === 0)
    err('a reading must teach at least one concept');
  if (l.teaches.length > 4)
    err(`teaches ${l.teaches.length} concepts; split the lesson (max 4)`);
}

// ─── Catalog ───────────────────────────────────────────────────────────────

/** Lessons of a course in order, with their module. */
export const lessonsOf = (course) =>
  course.modules.flatMap((m, mi) =>
    m.lessons.map((l) => ({ ...l, module: m, moduleIndex: mi })),
  );

export const minutesOf = (course) =>
  lessonsOf(course).reduce((sum, l) => sum + (l.minutes || 0), 0);

/**
 * Validate the whole catalog. Returns `{ errors, warnings }`, each a list of
 * `"where: problem"` strings.
 */
export function validateCatalog(catalog) {
  const errors = [];
  const warnings = [];
  const courses = catalog.courses;
  const categorySlugs = new Set(catalog.categories.map((c) => c.slug));
  const bySlug = new Map(courses.map((c) => [c.slug, c]));
  /** concept → { course, lesson } that teaches it. */
  const taughtBy = new Map();
  /** concept → number of later uses (practices / requires). */
  const used = new Map();

  if (bySlug.size !== courses.length) errors.push('catalog: repeated slug');

  /** Concepts a learner has after the prerequisites of a course (transitive). */
  const inherited = (course, seen = new Set()) => {
    const known = new Set();
    for (const slug of course.prerequisites) {
      const pre = bySlug.get(slug);
      if (!pre || seen.has(slug)) continue;
      seen.add(slug);
      inherited(pre, seen).forEach((c) => known.add(c));
      lessonsOf(pre).forEach((l) => l.teaches.forEach((c) => known.add(c)));
    }
    return known;
  };

  courses.forEach((course, ci) => {
    const at = (where) => `${course.slug}${where ? ` › ${where}` : ''}`;
    const err = (where, msg) => errors.push(`${at(where)}: ${msg}`);

    if (!SLUG.test(course.slug)) err('', 'bad slug');
    if (!course.title || course.title.length > 120) err('', 'bad title');
    if (!course.description || course.description.length > 2000)
      err('', 'bad description');
    if (course.description && course.description.length < 80)
      err('', 'description is too short to sell the course');
    if (!Number.isInteger(course.difficulty) || course.difficulty < 1)
      err('', 'bad difficulty');
    if (!course.audience) err('', 'missing audience');
    if (!Array.isArray(course.outcomes) || course.outcomes.length < 3)
      err('', 'needs at least 3 outcomes');
    if (!(course.categories ?? []).length) err('', 'needs a category');
    for (const c of course.categories ?? [])
      if (!categorySlugs.has(c)) err('', `unknown category "${c}"`);
    for (const slug of course.prerequisites) {
      const index = courses.findIndex((c) => c.slug === slug);
      if (index < 0) err('', `unknown prerequisite "${slug}"`);
      else if (index >= ci)
        err('', `prerequisite "${slug}" must come earlier in the catalog`);
    }
    if (course.modules.length < 3) err('', 'needs at least 3 modules');
    if (course.freeModules < 1 || course.freeModules >= course.modules.length)
      err('', 'freeModules must leave both free and paid modules');

    const moduleTitles = course.modules.map((m) => m.title);
    if (new Set(moduleTitles).size !== moduleTitles.length)
      err('', 'repeated module title');
    const titles = lessonsOf(course).map((l) => l.title);
    titles.forEach((t, i) => {
      if (titles.indexOf(t) !== i) err(t, 'repeated lesson title');
    });

    const known = inherited(course);
    const positions = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    let singles = 0;

    course.modules.forEach((m) => {
      if (!m.title || m.title.length > 120) err(m.title, 'bad module title');
      if (!m.summary) err(m.title, 'module needs a summary');
      if (m.lessons.length < 3 || m.lessons.length > 8)
        err(m.title, 'a module has 3 to 8 lessons');
      if (!m.lessons.some((l) => GRADED.includes(l.type)))
        err(m.title, 'module has no graded lesson');
      if (m.lessons[0] && m.lessons[0].type !== 'READING')
        err(m.title, 'a module opens with a reading');

      m.lessons.forEach((l) => {
        const where = `${m.title} › ${l.title}`;
        checkLesson(
          l,
          (msg) => err(where, msg),
          (msg) => warnings.push(`${at(where)}: ${msg}`),
        );

        for (const c of [...l.requires, ...l.practices]) {
          if (!known.has(c))
            err(
              where,
              taughtBy.has(c) || anyTeaches(courses, c)
                ? `uses "${c}" before it is taught (or without the prerequisite course)`
                : `uses "${c}", which no lesson teaches`,
            );
          used.set(c, (used.get(c) ?? 0) + 1);
        }
        for (const c of l.teaches) {
          const prev = taughtBy.get(c);
          if (prev)
            err(
              where,
              `"${c}" is already taught in ${prev.course} › ${prev.lesson}`,
            );
          else taughtBy.set(c, { course: course.slug, lesson: l.title });
          known.add(c);
        }

        for (const q of l.content.filter((b) => b.type === 'quiz')) {
          if (q.attrs.kind !== 'single') continue;
          singles += 1;
          positions['abcdefghij'.indexOf(q.attrs.correctOptionIds[0])] += 1;
        }
      });
    });

    if (singles >= 8) {
      const top = Math.max(...positions);
      if (top / singles > 0.4)
        err(
          '',
          `the right answer is option ${'ABCDEFGHIJ'[positions.indexOf(top)]} in ${top} of ${singles} single-choice quizzes; spread it out`,
        );
    }
  });

  for (const [concept, where] of taughtBy)
    if (!used.has(concept))
      warnings.push(
        `${where.course} › ${where.lesson}: "${concept}" is taught but never practised or required later`,
      );

  return { errors, warnings };
}

function anyTeaches(courses, concept) {
  return courses.some((c) =>
    lessonsOf(c).some((l) => l.teaches.includes(concept)),
  );
}

// ─── Translations ──────────────────────────────────────────────────────────

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * A translation must be the same course in another language: same modules,
 * lessons, block sequence, quiz keys, tests, rubric shape and scenario
 * graph. Only the words (and the comments in starter code) may differ.
 * Returns a list of `"where: problem"` strings.
 */
export function validateTranslation(source, translated, locale) {
  const errors = [];
  const at = (where) =>
    `${source.slug} [${locale}]${where ? ` › ${where}` : ''}`;
  const err = (where, msg) => errors.push(`${at(where)}: ${msg}`);

  for (const key of [
    'slug',
    'difficulty',
    'categories',
    'prerequisites',
    'freeModules',
  ])
    if (!same(source[key], translated[key]))
      err('', `${key} differs from the source`);
  if (
    translated.title === source.title &&
    translated.description === source.description
  )
    err('', 'title and description are not translated');
  if (source.modules.length !== translated.modules.length)
    return [
      ...errors,
      `${at('')}: ${translated.modules.length} modules, the source has ${source.modules.length}`,
    ];

  source.modules.forEach((m, mi) => {
    const tm = translated.modules[mi];
    if (m.lessons.length !== tm.lessons.length)
      return err(
        m.title,
        `${tm.lessons.length} lessons, the source has ${m.lessons.length}`,
      );
    m.lessons.forEach((l, li) => {
      const t = tm.lessons[li];
      const where = `${m.title} › ${l.title}`;
      const e = (msg) => err(where, msg);
      for (const key of [
        'type',
        'minutes',
        'baseXp',
        'baseCoins',
        'teaches',
        'practices',
        'requires',
      ])
        if (!same(l[key], t[key])) e(`${key} differs from the source`);

      const kinds = (c) => c.map((b) => b.type).join(' ');
      if (kinds(l.content) !== kinds(t.content))
        return e(
          `block sequence differs from the source (${kinds(t.content)} vs ${kinds(l.content)})`,
        );
      l.content.forEach((b, bi) => {
        const tb = t.content[bi];
        if (b.type === 'codeBlock' && b.attrs.language !== tb.attrs.language)
          e(`code block ${bi + 1} has another language`);
        if (b.type !== 'quiz') return;
        const q = `quiz ${b.attrs.id}`;
        if (b.attrs.kind !== tb.attrs.kind) e(`${q}: kind differs`);
        if (b.attrs.options.length !== tb.attrs.options.length)
          e(`${q}: number of options differs`);
        if ((b.attrs.targets ?? []).length !== (tb.attrs.targets ?? []).length)
          e(`${q}: number of answers on the right differs`);
        if (!same(b.attrs.correctOptionIds, tb.attrs.correctOptionIds))
          e(`${q}: the answer key differs`);
      });

      if (Boolean(l.exercise) !== Boolean(t.exercise))
        return e('exercise missing on one side');
      if (l.exercise) {
        const a = l.exercise;
        const b = t.exercise;
        for (const key of ['language', 'entryFunction', 'solutionCode'])
          if (a[key] !== b[key])
            e(`exercise ${key} must be identical to the source`);
        for (const group of ['visibleTests', 'hiddenTests']) {
          if (a[group].length !== b[group].length) e(`${group}: count differs`);
          else
            a[group].forEach((test, i) => {
              if (
                !same(
                  [test.args, test.expected],
                  [b[group][i].args, b[group][i].expected],
                )
              )
                e(
                  `${group} #${i + 1}: args / expected must be identical to the source`,
                );
            });
        }
      }

      if (Boolean(l.aiPrompt) !== Boolean(t.aiPrompt))
        return e('aiPrompt missing on one side');
      if (l.aiPrompt) {
        const a = l.aiPrompt;
        const b = t.aiPrompt;
        if (a.passThreshold !== b.passThreshold) e('passThreshold differs');
        if ((a.maxAttempts ?? null) !== (b.maxAttempts ?? null))
          e('maxAttempts differs');
        if (a.rubric.length !== b.rubric.length)
          e('rubric: number of criteria differs');
        else
          a.rubric.forEach((c, i) => {
            if (c.kind !== b.rubric[i].kind || c.weight !== b.rubric[i].weight)
              e(
                `rubric criterion ${i + 1}: kind and weight must match the source`,
              );
          });
      }

      if (Boolean(l.scenario) !== Boolean(t.scenario))
        return e('scenario missing on one side');
      if (l.scenario) {
        const a = l.scenario;
        const b = t.scenario;
        if (
          a.startId !== b.startId ||
          !same(Object.keys(a.nodes), Object.keys(b.nodes))
        )
          return e('scenario: node ids differ from the source');
        for (const [id, n] of Object.entries(a.nodes)) {
          const shape = (node) =>
            node.choices.map((c) => [
              c.id,
              c.to ?? null,
              Boolean(c.ending),
              c.quality ?? null,
            ]);
          if (!same(shape(n), shape(b.nodes[id])))
            e(
              `scenario node "${id}": choices (target, ending, quality) differ from the source`,
            );
        }
      }
    });
  });
  return errors;
}

/**
 * The catalog as a learner of `locale` sees it: every course replaced by
 * its translation, so the same course-level checks run on the translated
 * text (reading length, quiz explanations, sample answers, …).
 */
export function translatedCatalog(catalog, locale) {
  return {
    ...catalog,
    courses: catalog.courses
      .filter((c) => c.translations?.[locale])
      .map((c) => c.translations[locale]),
  };
}
