#!/usr/bin/env node
/**
 * Launch courses (docs/20-launch-courses.md): check them, write the plan,
 * or create them in the database through the admin API.
 *
 *   node tools/scripts/seed-launch-courses.mjs --check   # validate; no API
 *   node tools/scripts/seed-launch-courses.mjs --plan    # rewrite docs/20
 *   node tools/scripts/seed-launch-courses.mjs           # seed + publish
 *
 * Options:
 *   --only <slug>[,<slug>]  work on these courses only
 *   --draft                 seed without publishing
 *   --no-verify             skip the code-runner and sample-answer checks
 *   --skip-python           seed, leaving out courses with Python exercises
 *                           (for an API without JUDGE0_URL or
 *                           DEV_PYTHON_PATH)
 *
 * Environment: API_URL (default http://localhost:3000/api) and SEED_TOKEN
 * (default the dev admin token; in staging/production an ADMIN session
 * token, passed on the command line and never committed).
 */

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import prettier from 'prettier';
import { loadCatalog } from '../content/catalog.mjs';
import { renderPlan } from '../content/lib/plan.mjs';
import { checkExercise } from '../content/lib/run-solutions.mjs';
import {
  SeedError,
  createClient,
  ensureCategories,
  seedCourse,
} from '../content/lib/seed.mjs';
import {
  lessonsOf,
  translatedCatalog,
  validateCatalog,
  validateTranslation,
} from '../content/lib/validate.mjs';

const PLAN_PATH = fileURLToPath(
  new URL('../../docs/20-launch-courses.md', import.meta.url),
);

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const only = (() => {
  const i = args.indexOf('--only');
  return i < 0 ? null : (args[i + 1] ?? '').split(',').filter(Boolean);
})();

async function planText(catalog) {
  const config = (await prettier.resolveConfig(PLAN_PATH)) ?? {};
  return prettier.format(renderPlan(catalog), {
    ...config,
    parser: 'markdown',
  });
}

/** Static checks + local exercise runs. Returns the number of errors. */
async function check(catalog, selected) {
  const { errors, warnings } = validateCatalog(catalog);
  // Each translation: same course as the source, and sound on its own.
  for (const locale of catalog.translationLocales) {
    const translated = validateCatalog(translatedCatalog(catalog, locale));
    const tag = (e) => e.replace(/^([^ :]+)/, `$1 [${locale}]`);
    errors.push(...translated.errors.map(tag));
    warnings.push(...translated.warnings.map(tag));
    for (const course of catalog.courses) {
      const tr = course.translations[locale];
      if (!tr)
        errors.push(`${course.slug} [${locale}]: translation is missing`);
      else errors.push(...validateTranslation(course, tr, locale));
    }
  }
  const mine = (line) =>
    !only ||
    selected.some((c) => line.startsWith(c.slug)) ||
    line.startsWith('catalog');

  const skipped = new Set();
  for (const course of selected) {
    const versions = [
      ['', course],
      ...Object.entries(course.translations).map(([l, c]) => [` [${l}]`, c]),
    ];
    for (const [tag, version] of versions) {
      for (const l of lessonsOf(version)) {
        if (!l.exercise) continue;
        const problems = checkExercise(l.exercise);
        if (problems === null) skipped.add(l.exercise.language);
        else
          for (const p of problems)
            errors.push(
              `${course.slug}${tag} › ${l.module.title} › ${l.title}: ${p}`,
            );
      }
    }
  }

  if (!only) {
    const current = await readFile(PLAN_PATH, 'utf8').catch(() => '');
    if (current !== (await planText(catalog)))
      errors.push(
        'catalog: docs/20-launch-courses.md is out of date; run with --plan',
      );
  }

  const shownWarnings = warnings.filter(mine);
  const shownErrors = errors.filter(mine);
  for (const w of shownWarnings) console.log(`⚠︎ ${w}`);
  for (const e of shownErrors) console.log(`✗ ${e}`);
  for (const language of skipped)
    console.log(
      `⚠︎ ${language} is not installed here; its exercises were not run locally`,
    );

  for (const course of selected) {
    const lessons = lessonsOf(course);
    console.log(
      `${shownErrors.some((e) => e.startsWith(course.slug)) ? '✗' : '✓'} ${course.slug}: ${course.modules.length} modules, ${lessons.length} lessons, ${lessons.filter((l) => l.exercise).length} exercises`,
    );
  }
  console.log(
    shownErrors.length
      ? `\n${shownErrors.length} error(s), ${shownWarnings.length} warning(s)`
      : `\nAll checks passed (${shownWarnings.length} warning(s))`,
  );
  return shownErrors.length;
}

async function main() {
  const catalog = await loadCatalog({ tolerant: Boolean(only) });
  let selected = catalog.courses;
  if (only) {
    const unknown = only.filter(
      (slug) => !catalog.courses.some((c) => c.slug === slug),
    );
    if (unknown.length) throw new SeedError(`Unknown course: ${unknown}`);
    selected = catalog.courses.filter((c) => only.includes(c.slug));
  }

  if (flag('--plan')) {
    await writeFile(PLAN_PATH, await planText(catalog));
    console.log(`Wrote ${PLAN_PATH}`);
    return;
  }

  const problems = await check(catalog, selected);
  if (problems) process.exit(1);
  if (flag('--check')) return;

  if (flag('--skip-python'))
    selected = selected.filter((course) => {
      const python = lessonsOf(course).some(
        (l) => l.exercise?.language === 'python',
      );
      if (python) console.log(`• skipping ${course.slug} (Python exercises)`);
      return !python;
    });

  const apiUrl = process.env.API_URL || 'http://localhost:3000/api';
  const api = createClient({
    apiUrl,
    token: process.env.SEED_TOKEN || 'dev-token-admin',
    locale: catalog.sourceLocale,
  });
  const opts = { publish: !flag('--draft'), verify: !flag('--no-verify') };
  console.log(`\nSeeding ${selected.length} course(s) into ${apiUrl}`);
  const categoryIds = await ensureCategories(api, catalog.categories, (m) =>
    console.log(m),
  );

  const extras = [];
  for (const course of selected) {
    console.log(`\n${course.title} (${course.slug})`);
    const result = await seedCourse(api, course, categoryIds, opts, (m) =>
      console.log(m),
    );
    extras.push(...result.extras.map((e) => `${course.slug}: ${e}`));
  }

  if (extras.length) {
    console.log('\nIn the database but not in the course files (left alone):');
    for (const e of extras) console.log(`  - ${e}`);
  }
  console.log(
    `\n✅ ${selected.length} course(s) ${opts.publish ? 'seeded and published' : 'seeded as drafts'}.`,
  );
}

main().catch((err) => {
  console.error(`\n❌ ${err instanceof SeedError ? err.message : err.stack}`);
  process.exit(1);
});
