/**
 * Renders docs/20-launch-courses.md from the course files, so the written
 * plan and what the seed creates cannot drift apart. `--check` fails when
 * the committed file is stale.
 */

import { lessonsOf, minutesOf } from './validate.mjs';

const TYPE = {
  READING: 'Reading',
  QUIZ: 'Quiz',
  EXERCISE: 'Exercise',
  AI_PROMPT: 'AI-graded answer',
  SCENARIO: 'Scenario',
  CAPSTONE: 'Final project',
};

const hours = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min`;
};

const countBy = (items, key) =>
  items.reduce((acc, i) => ({ ...acc, [key(i)]: (acc[key(i)] ?? 0) + 1 }), {});

export function renderPlan(catalog) {
  const { courses, categories } = catalog;
  const title = (slug) => courses.find((c) => c.slug === slug)?.title ?? slug;
  const out = [];
  const line = (s = '') => out.push(s);

  line('# 20 — Launch courses');
  line();
  line(
    '> Generated from `tools/content/courses/*.mjs` by `node tools/scripts/seed-launch-courses.mjs --plan`. Do not edit by hand: change the course files and regenerate. `--check` fails when this file is stale.',
  );
  line();
  line(
    `The first courses of the catalog. They are written in English (${catalog.sourceLocale}, the source) and translated to ${catalog.translationLocales.join(', ')}; this plan shows the English source. They are created through the admin API by \`tools/scripts/seed-launch-courses.mjs\`; see [How it is checked](#how-it-is-checked) and [Running the seed](#running-the-seed).`,
  );
  line();
  line('## Catalog');
  line();
  line('| # | Course | Category | Level | Lessons | Time | Needs first |');
  line('| --- | --- | --- | --- | --- | --- | --- |');
  courses.forEach((c, i) => {
    line(
      `| ${i + 1} | [${c.title}](#${i + 1}-${c.slug}) | ${c.categories
        .map((s) => categories.find((k) => k.slug === s)?.name ?? s)
        .join(
          ', ',
        )} | ${c.difficulty}/5 | ${lessonsOf(c).length} | ${hours(minutesOf(c))} | ${
        c.prerequisites.map(title).join(', ') || '—'
      } |`,
    );
  });
  line();
  line('### Learning paths');
  line();
  for (const path of catalog.paths) {
    line(
      `- **${path.name}** — ${path.for}: ${path.courses.map(title).join(' → ')}`,
    );
  }
  line();
  line('### What each course owns');
  line();
  line(
    'Each concept is taught in exactly one lesson of the catalog. Where two courses touch the same subject, this is the split:',
  );
  line();
  for (const b of catalog.boundaries) line(`- ${b}`);
  line();

  courses.forEach((c, i) => {
    const lessons = lessonsOf(c);
    const types = countBy(lessons, (l) => l.type);
    line(`## ${i + 1}. ${c.title}`);
    line();
    line(`<a id="${i + 1}-${c.slug}"></a>`);
    line();
    line(
      `\`${c.slug}\` · level ${c.difficulty}/5 · ${lessons.length} lessons · ${hours(minutesOf(c))}`,
    );
    line();
    line(c.description);
    line();
    line(`**For whom:** ${c.audience}`);
    line();
    line(
      `**Needs first:** ${c.prerequisites.map(title).join(', ') || 'nothing — starts from zero.'}`,
    );
    line();
    line('**By the end the learner can:**');
    line();
    for (const o of c.outcomes) line(`- ${o}`);
    line();
    line(
      `**Lesson mix:** ${Object.entries(types)
        .map(([t, n]) => `${n} × ${TYPE[t]}`)
        .join(
          ', ',
        )}. Free preview: the first ${c.freeModules === 1 ? 'module' : `${c.freeModules} modules`}.`,
    );
    line();
    c.modules.forEach((m, mi) => {
      line(
        `### ${i + 1}.${mi + 1} ${m.title}${mi < c.freeModules ? ' (free)' : ''}`,
      );
      line();
      line(m.summary);
      line();
      line('| Lesson | Type | Min | Teaches | Practises / builds on |');
      line('| --- | --- | --- | --- | --- |');
      for (const l of m.lessons) {
        const list = (xs) =>
          xs.length ? xs.map((x) => `\`${x}\``).join(' ') : '—';
        line(
          `| ${l.title} | ${TYPE[l.type]} | ${l.minutes} | ${list(l.teaches)} | ${list([...new Set([...l.practices, ...l.requires])])} |`,
        );
      }
      line();
    });
  });

  line('## How it is checked');
  line();
  line(
    '`node tools/scripts/seed-launch-courses.mjs --check` runs in CI and needs no API. It fails on any of these:',
  );
  line();
  line(
    '- **Redundancy:** a concept taught by two lessons anywhere in the catalog.',
  );
  line(
    '- **Gaps:** a lesson that practises or requires a concept not taught earlier in the same course or in a declared prerequisite course.',
  );
  line(
    '- **Thin teaching:** a reading without a quiz, a module without a graded lesson or not opening with a reading, a lesson teaching more than four concepts, readings under 90 or over 520 words.',
  );
  line(
    '- **Weak assessment:** quizzes without an explanation or with the right answer mostly in one position; exercises whose reference solution fails a test, whose starter code already passes, or whose `wrongCode` survives the hidden tests; AI-graded answers whose good sample fails or weak sample passes; scenarios without a good and a bad ending or with fewer than two decisions.',
  );
  line(
    '- **Shape:** anything the API would reject (lengths, ids, block nesting), and this document being out of date.',
  );
  line(
    '- **Translation drift:** a translation that is not the same course as its English source: a different number of modules, lessons, blocks, quiz options or tests, another answer key, test data, rubric shape or scenario graph. Every check above also runs on the translated text.',
  );
  line();
  line(
    'It warns, without failing, about a quiz without a hint for a wrong answer and a hint that contains the right answer.',
  );
  line();
  line(
    'Concepts that are taught but never used again are listed as warnings. The seed then repeats the authoritative checks through the API: lesson schema, scenario graph, rubric rules, every reference solution on the code runner, and the two sample answers through the grader.',
  );
  line();
  line('## Running the seed');
  line();
  line('```sh');
  line('# check only (no API needed)');
  line('node tools/scripts/seed-launch-courses.mjs --check');
  line();
  line('# local dev API (dev admin token)');
  line('node tools/scripts/seed-launch-courses.mjs');
  line();
  line('# staging / production: an ADMIN session token, never committed');
  line(
    'API_URL=https://api.staging.codify.app/api SEED_TOKEN=… node tools/scripts/seed-launch-courses.mjs',
  );
  line();
  line('# one course, or leave everything as a draft for review');
  line('node tools/scripts/seed-launch-courses.mjs --only python-fundamentals');
  line('node tools/scripts/seed-launch-courses.mjs --draft');
  line('```');
  line();
  line(
    'The seed is idempotent: courses are found by slug, modules and lessons by title; running it again brings existing content back to the spec and re-verifies it. Renaming a lesson in a course file creates a new lesson and reports the old one as an extra to remove in the admin. Python exercises need the API to run with `JUDGE0_URL`; without it, seed the other courses with `--only`.',
  );
  line();
  line('## Not covered yet');
  line();
  for (const item of catalog.notCovered) line(`- ${item}`);
  line();
  return out.join('\n');
}
