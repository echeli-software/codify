/**
 * The launch catalog (docs/20-launch-courses.md): categories, the courses in
 * the order a newcomer would take them, and the notes the plan prints.
 *
 * Catalog order matters: a course may only list earlier courses as
 * prerequisites.
 */

const COURSE_FILES = [
  'logica-de-programacao-com-javascript',
  'python-fundamentos',
  'git-e-github-na-pratica',
  'ia-para-desenvolvedores',
  'comunicacao-para-devs',
  'carreira-em-ti',
];

export const categories = [
  {
    slug: 'programacao',
    name: 'Programação',
    description:
      'Lógica, linguagens e as ferramentas do dia a dia de quem programa.',
    iconName: 'code-slash',
    colorToken: 'primary',
  },
  {
    slug: 'inteligencia-artificial',
    name: 'Inteligência Artificial',
    description: 'Como usar IA para programar melhor, com senso crítico.',
    iconName: 'sparkles',
    colorToken: 'info',
  },
  {
    slug: 'carreira',
    name: 'Carreira',
    description:
      'Do primeiro currículo ao primeiro ano de trabalho em tecnologia.',
    iconName: 'briefcase',
    colorToken: 'success',
  },
  {
    slug: 'habilidades-interpessoais',
    name: 'Habilidades Interpessoais',
    description:
      'Comunicação, feedback e trabalho em equipe para times de tecnologia.',
    iconName: 'people',
    colorToken: 'warning',
  },
];

export const paths = [
  {
    name: 'Começando do zero',
    for: 'quem nunca programou',
    courses: [
      'logica-de-programacao-com-javascript',
      'git-e-github-na-pratica',
      'python-fundamentos',
    ],
  },
  {
    name: 'Programar com IA',
    for: 'quem já escreve código e quer usar IA com critério',
    courses: [
      'logica-de-programacao-com-javascript',
      'ia-para-desenvolvedores',
    ],
  },
  {
    name: 'Primeira vaga',
    for: 'quem está se preparando para o mercado',
    courses: [
      'git-e-github-na-pratica',
      'carreira-em-ti',
      'comunicacao-para-devs',
    ],
  },
];

export const boundaries = [
  '**What a variable, a condition, a loop and a function are** is taught once, in Lógica de Programação com JavaScript. Python: Fundamentos assumes it and teaches how Python writes them, plus what is specific to Python (slicing, tuples, dictionaries, sets, comprehensions, exceptions, modules).',
  '**Commit messages and pull-request mechanics** belong to Git e GitHub na Prática. **Reviewing code and giving or receiving feedback** belong to Comunicação e Trabalho em Equipe para Devs.',
  '**Writing prompts and judging generated code** belong to IA para Desenvolvedores. The other courses use AI-graded answers as an assessment format but do not teach prompting.',
  '**Asking for help, async writing, conflict and negotiation of deadlines** belong to Comunicação. Carreira em TI covers the hiring process, the offer negotiation and the first 90 days, and points to feedback as a habit without teaching the technique.',
  '**Portfolio and README** belong to Carreira em TI; the Git course teaches the repository mechanics they rely on.',
];

export const notCovered = [
  '**en-US translations.** The courses are authored in pt-BR; en-US learners get the pt-BR text through the source-locale fallback (docs/11 §3) until the translations are written in the admin Translations page.',
  '**Cover images.** Courses are created without a cover; upload them in the admin.',
  '**Video lessons** (post-launch backlog, docs/15).',
  '**Next courses:** TypeScript, HTML/CSS, SQL and APIs with Node.js are the natural follow-ups of the two paths above.',
];

/**
 * Load the course files. With `tolerant`, a file that is missing or does
 * not load is skipped with a warning (used while working on one course).
 */
export async function loadCatalog({ tolerant = false } = {}) {
  const courses = [];
  for (const name of COURSE_FILES) {
    try {
      const mod = await import(`./courses/${name}.mjs`);
      courses.push({ locale: 'pt-BR', ...mod.default });
    } catch (err) {
      if (!tolerant) throw err;
      console.log(`⚠︎ courses/${name}.mjs was not loaded: ${err.message}`);
    }
  }
  return { categories, courses, paths, boundaries, notCovered };
}
