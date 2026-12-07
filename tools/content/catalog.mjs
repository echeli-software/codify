/**
 * The launch catalog (docs/20-launch-courses.md): categories, the courses in
 * the order a newcomer would take them, and the notes the plan prints.
 *
 * English is the source language. Portuguese (pt-BR) is a translation kept
 * next to it, lesson for lesson.
 *
 * Catalog order matters: a course may only list earlier courses as
 * prerequisites.
 */

const COURSE_FILES = [
  'programming-logic-with-javascript',
  'python-fundamentals',
  'git-and-github-in-practice',
  'ai-for-developers',
  'communication-for-devs',
  'tech-career',
];

/** Courses are written in English first; every other locale is a translation. */
export const SOURCE_LOCALE = 'en-US';
export const TRANSLATION_LOCALES = ['pt-BR'];

export const categories = [
  {
    slug: 'programming',
    goals: ['newTech', 'career'],
    name: 'Programming',
    description:
      'Logic, languages and the everyday tools of people who write code.',
    iconName: 'code-slash',
    colorToken: 'primary',
    translations: {
      'pt-BR': {
        name: 'Programação',
        description:
          'Lógica, linguagens e as ferramentas do dia a dia de quem programa.',
      },
    },
  },
  {
    slug: 'artificial-intelligence',
    goals: ['ai'],
    name: 'Artificial Intelligence',
    description: 'How to use AI to program better, with critical judgement.',
    iconName: 'sparkles',
    colorToken: 'info',
    translations: {
      'pt-BR': {
        name: 'Inteligência Artificial',
        description: 'Como usar IA para programar melhor, com senso crítico.',
      },
    },
  },
  {
    slug: 'career',
    goals: ['career'],
    name: 'Career',
    description: 'From the first résumé to the first year working in tech.',
    iconName: 'briefcase',
    colorToken: 'success',
    translations: {
      'pt-BR': {
        name: 'Carreira',
        description:
          'Do primeiro currículo ao primeiro ano de trabalho em tecnologia.',
      },
    },
  },
  {
    slug: 'people-skills',
    goals: ['softSkills'],
    name: 'People Skills',
    description: 'Communication, feedback and teamwork for technology teams.',
    iconName: 'people',
    colorToken: 'warning',
    translations: {
      'pt-BR': {
        name: 'Habilidades Interpessoais',
        description:
          'Comunicação, feedback e trabalho em equipe para times de tecnologia.',
      },
    },
  },
];

export const paths = [
  {
    name: 'Starting from zero',
    for: 'people who have never programmed',
    courses: [
      'programming-logic-with-javascript',
      'git-and-github-in-practice',
      'python-fundamentals',
    ],
  },
  {
    name: 'Programming with AI',
    for: 'people who already write code and want to use AI with judgement',
    courses: ['programming-logic-with-javascript', 'ai-for-developers'],
  },
  {
    name: 'First job',
    for: 'people getting ready for the job market',
    courses: [
      'git-and-github-in-practice',
      'tech-career',
      'communication-for-devs',
    ],
  },
];

export const boundaries = [
  '**What a variable, a condition, a loop and a function are** is taught once, in Programming Logic with JavaScript. Python Fundamentals assumes it and teaches how Python writes them, plus what is specific to Python (slicing, tuples, dictionaries, sets, comprehensions, exceptions, modules).',
  '**Commit messages and pull-request mechanics** belong to Git and GitHub in Practice. **Reviewing code and giving or receiving feedback** belong to Communication and Teamwork for Devs.',
  '**Writing prompts and judging generated code** belong to AI for Developers. The other courses use AI-graded answers as an assessment format but do not teach prompting.',
  '**Asking for help, async writing, conflict and negotiation of deadlines** belong to Communication. Tech Career covers the hiring process, the offer negotiation and the first 90 days, and points to feedback as a habit without teaching the technique.',
  '**Portfolio and README** belong to Tech Career; the Git course teaches the repository mechanics they rely on.',
];

export const notCovered = [
  '**Cover images.** Courses are created without a cover; upload them in the admin.',
  '**Video lessons** (post-launch backlog, docs/15).',
  '**More locales.** Adding one means a `courses/<locale>/` folder with a translation of each course file and the locale in `TRANSLATION_LOCALES`.',
  '**Next courses:** TypeScript, HTML/CSS, SQL and APIs with Node.js are the natural follow-ups of the paths above.',
];

/**
 * Load the course files: the English source of each course and its
 * translations (`courses/<locale>/<same file>`), attached as
 * `course.translations[locale]`. With `tolerant`, a file that is missing or
 * does not load is skipped with a warning (used while working on one course).
 */
export async function loadCatalog({ tolerant = false } = {}) {
  const courses = [];
  for (const name of COURSE_FILES) {
    try {
      const mod = await import(`./courses/${name}.mjs`);
      const course = {
        locale: SOURCE_LOCALE,
        ...mod.default,
        translations: {},
      };
      for (const locale of TRANSLATION_LOCALES) {
        try {
          const tr = await import(`./courses/${locale}/${name}.mjs`);
          course.translations[locale] = { locale, ...tr.default };
        } catch (err) {
          if (!tolerant) throw err;
          console.log(
            `⚠︎ courses/${locale}/${name}.mjs was not loaded: ${err.message}`,
          );
        }
      }
      courses.push(course);
    } catch (err) {
      if (!tolerant) throw err;
      console.log(`⚠︎ courses/${name}.mjs was not loaded: ${err.message}`);
    }
  }
  return {
    categories,
    courses,
    paths,
    boundaries,
    notCovered,
    sourceLocale: SOURCE_LOCALE,
    translationLocales: TRANSLATION_LOCALES,
  };
}
