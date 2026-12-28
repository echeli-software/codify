/**
 * Authoring helpers for the launch courses (docs/20-launch-courses.md).
 *
 * A course file describes its lessons with these helpers; the result is the
 * same Tiptap JSON the admin editor saves (`libs/lesson-schema`), so the API
 * validates it exactly like hand-authored content.
 *
 * Inline text accepts a small markup: `**bold**`, `*italic*` and `` `code` ``.
 */

// ─── Inline ────────────────────────────────────────────────────────────────

const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g;

/** Turn a string with the inline markup into Tiptap text nodes. */
export function inline(text) {
  if (typeof text !== 'string' || text.length === 0)
    throw new Error('inline(): text must be a non-empty string');
  return text
    .split(INLINE)
    .filter((part) => part.length > 0)
    .map((part) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4)
        return {
          type: 'text',
          text: part.slice(2, -2),
          marks: [{ type: 'bold' }],
        };
      if (part.startsWith('`') && part.endsWith('`') && part.length > 2)
        return {
          type: 'text',
          text: part.slice(1, -1),
          marks: [{ type: 'code' }],
        };
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2)
        return {
          type: 'text',
          text: part.slice(1, -1),
          marks: [{ type: 'italic' }],
        };
      return { type: 'text', text: part };
    });
}

/** A string becomes a paragraph; a block passes through. */
const asBlock = (x) => (typeof x === 'string' ? p(x) : x);
const asBlocks = (xs) => xs.flat().map(asBlock);

// ─── Text & structure blocks ───────────────────────────────────────────────

export const p = (text) => ({ type: 'paragraph', content: inline(text) });

export const h2 = (text) => ({
  type: 'heading',
  attrs: { level: 2 },
  content: inline(text),
});

export const h3 = (text) => ({
  type: 'heading',
  attrs: { level: 3 },
  content: inline(text),
});

/** Code block. `source` is kept verbatim (no inline markup). */
export const code = (language, source) => ({
  type: 'codeBlock',
  attrs: { language },
  content: [{ type: 'text', text: source.replace(/\n+$/, '') }],
});

const listItem = (item) => ({
  type: 'listItem',
  content: asBlocks(Array.isArray(item) ? item : [item]),
});

/** Bullet list; each item is a string or an array of blocks/strings. */
export const ul = (...items) => ({
  type: 'bulletList',
  content: items.map(listItem),
});

/** Numbered list. */
export const ol = (...items) => ({
  type: 'orderedList',
  content: items.map(listItem),
});

export const quote = (...blocks) => ({
  type: 'blockquote',
  content: asBlocks(blocks),
});

export const divider = () => ({ type: 'horizontalRule' });

const callout =
  (kind) =>
  (...blocks) => ({
    type: 'callout',
    attrs: { kind },
    content: asBlocks(blocks),
  });

export const info = callout('info');
export const tip = callout('tip');
export const warn = callout('warn');
export const danger = callout('danger');
export const success = callout('success');

/** Table: a header row and data rows, each cell a string. */
export const table = (headers, ...rows) => ({
  type: 'table',
  content: [
    {
      type: 'tableRow',
      content: headers.map((cell) => ({
        type: 'tableHeader',
        content: [p(cell)],
      })),
    },
    ...rows.map((row) => ({
      type: 'tableRow',
      content: row.map((cell) => ({ type: 'tableCell', content: [p(cell)] })),
    })),
  ],
});

// ─── Quiz ──────────────────────────────────────────────────────────────────

const LETTERS = 'abcdefghij';
/**
 * Quiz and scenario text is shown as plain text (no inline markup), so the backticks an
 * author writes around code out of habit are dropped.
 */
export const plain = (text) =>
  typeof text === 'string' ? text.replace(/`([^`]+)`/g, '$1') : text;
const toOptions = (texts, prefix = '') =>
  texts.map((text, i) => ({ id: `${prefix}${LETTERS[i]}`, text: plain(text) }));

/**
 * Quiz block. `hint` is shown after a wrong answer and is sent with the
 * lesson, so it must not give the answer away. The id is assigned per lesson (`q1`, `q2`, …) by `lesson()`.
 *
 *   quiz({ question, options: ['…', '…'], correct: 1, explanation })
 *     single choice; `correct` is the 0-based index of the right option.
 *   quiz({ kind: 'multiple', question, options, correct: [0, 2], explanation })
 *   quiz({ kind: 'order', question, options: [in the correct order], explanation })
 *   quiz({ kind: 'match', question, pairs: [['left', 'right'], …],
 *          distractors: ['extra right'], explanation })
 */
export function quiz(spec) {
  const kind = spec.kind ?? 'single';
  const attrs = {
    id: spec.id ?? '',
    question: plain(spec.question),
    kind,
    options: [],
    correctOptionIds: [],
    explanation: plain(spec.explanation) ?? null,
    ...(spec.hint ? { hint: plain(spec.hint) } : {}),
  };
  if (kind === 'match') {
    attrs.options = toOptions(spec.pairs.map(([left]) => left));
    const rights = [
      ...spec.pairs.map(([, right]) => right),
      ...(spec.distractors ?? []),
    ];
    attrs.targets = toOptions(rights, 't');
    attrs.correctOptionIds = spec.pairs.map(
      (_, i) => `${LETTERS[i]}:t${LETTERS[i]}`,
    );
  } else {
    attrs.options = toOptions(spec.options);
    if (kind === 'order') {
      attrs.correctOptionIds = attrs.options.map((o) => o.id);
    } else {
      const correct = Array.isArray(spec.correct)
        ? spec.correct
        : [spec.correct];
      attrs.correctOptionIds = correct.map((i) => {
        if (!Number.isInteger(i) || i < 0 || i >= attrs.options.length)
          throw new Error(
            `quiz("${spec.question}"): correct index ${i} is out of range`,
          );
        return LETTERS[i];
      });
    }
  }
  return { type: 'quiz', attrs };
}

// ─── Exercises, AI prompts, scenarios ──────────────────────────────────────

/** A test case of a code exercise. */
export const test = (name, args, expected) => ({ name, args, expected });

/** Rubric criteria of an AI-graded answer (docs/17). */
export const rubric = {
  /** Passes when the answer contains ANY of the terms (case-insensitive). */
  any: (label, terms, weight = 1) => ({
    label,
    weight,
    kind: 'keyword',
    config: { any: terms },
  }),
  /** Passes when the answer contains ALL of the terms. Use accent-free stems. */
  all: (label, terms, weight = 1) => ({
    label,
    weight,
    kind: 'keyword',
    config: { all: terms },
  }),
  minWords: (label, min, weight = 1) => ({
    label,
    weight,
    kind: 'minWords',
    config: { min },
  }),
  maxWords: (label, max, weight = 1) => ({
    label,
    weight,
    kind: 'maxWords',
    config: { max },
  }),
  /**
   * Judged by the model in production. `concepts` drive the offline
   * heuristic used in development (half of them must appear).
   */
  llm: (label, instruction, concepts, weight = 2) => ({
    label,
    weight,
    kind: 'llm',
    config: { instruction, concepts },
  }),
};

/** Scenario node with choices. */
export const node = (id, speaker, text, ...choices) => ({
  id,
  speaker,
  text,
  choices,
});

/** Closing node (no choices): the text is the feedback of an ending. */
export const closing = (id, speaker, text) => ({
  id,
  speaker,
  text,
  choices: [],
});

/** Choice that moves to another node. */
export const go = (label, to) => ({ label, to });

/**
 * Choice that ends the scenario. `outcome` is the short label shown as a
 * badge; `to` is a `closing()` node explaining the consequence.
 * `quality` ('good' | 'ok' | 'bad') is authoring metadata for the checks.
 */
export const end = (label, outcome, to, quality = 'ok') => ({
  label,
  ending: true,
  outcome,
  to,
  quality,
});

/** Build a scenario graph; the first node is the start. */
export function scenario(...nodes) {
  const graph = { startId: nodes[0].id, nodes: {} };
  for (const n of nodes) {
    if (graph.nodes[n.id])
      throw new Error(`scenario(): duplicate node id "${n.id}"`);
    // Dialogue is shown as plain text, like quiz text.
    graph.nodes[n.id] = {
      ...n,
      text: plain(n.text),
      choices: n.choices.map((c, i) => ({
        id: `c${i + 1}`,
        ...c,
        label: plain(c.label),
      })),
    };
  }
  return graph;
}

// ─── Lessons, modules, courses ─────────────────────────────────────────────

/** Default rewards per lesson type (docs/07). */
export const REWARDS = {
  READING: { baseXp: 10, baseCoins: 5 },
  QUIZ: { baseXp: 15, baseCoins: 8 },
  EXERCISE: { baseXp: 25, baseCoins: 12 },
  AI_PROMPT: { baseXp: 30, baseCoins: 15 },
  SCENARIO: { baseXp: 25, baseCoins: 12 },
  CAPSTONE: { baseXp: 60, baseCoins: 30 },
};

function lesson(type, spec) {
  let n = 0;
  const content = asBlocks(spec.content ?? []).map((block) =>
    block.type === 'quiz'
      ? { ...block, attrs: { ...block.attrs, id: block.attrs.id || `q${++n}` } }
      : block,
  );
  return {
    type,
    title: spec.title,
    minutes: spec.minutes,
    teaches: spec.teaches ?? [],
    practices: spec.practices ?? [],
    requires: spec.requires ?? [],
    ...REWARDS[type],
    ...(spec.baseXp ? { baseXp: spec.baseXp } : {}),
    ...(spec.baseCoins ? { baseCoins: spec.baseCoins } : {}),
    content,
    exercise: spec.exercise ?? null,
    aiPrompt: spec.aiPrompt ?? null,
    scenario: spec.scenario ?? null,
  };
}

/**
 * Lesson constructors. Common fields:
 *   title, minutes, content: [blocks],
 *   teaches:   concepts introduced here (each concept is taught once in the catalog),
 *   practices: concepts taught earlier that this lesson exercises,
 *   requires:  concepts the learner must already know to follow the lesson.
 */
export const reading = (spec) => lesson('READING', spec);
export const quizLesson = (spec) => lesson('QUIZ', spec);
export const exercise = (spec) => lesson('EXERCISE', spec);
export const aiPrompt = (spec) => lesson('AI_PROMPT', spec);
export const scenarioLesson = (spec) => lesson('SCENARIO', spec);
export const capstone = (spec) => lesson('CAPSTONE', spec);

export const module = (title, summary, ...lessons) => ({
  title,
  summary,
  lessons,
});

/**
 * A course. `freeModules` (default 1) is how many leading modules are free
 * preview; the rest need a plan.
 */
export const course = (spec) => ({
  freeModules: 1,
  prerequisites: [],
  ...spec,
});
