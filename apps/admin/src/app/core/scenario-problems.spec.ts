import { validateScenario } from '@codify/domain';
import { staticTranslationBundles } from '@codify/i18n/testing';
import {
  serverOnlyProblems,
  translateScenarioProblem,
} from './scenario-problems';

const keyOnly = (key: string, params?: Record<string, unknown>) =>
  `${key} ${JSON.stringify(params ?? {})}`;

describe('scenario problems', () => {
  it('maps every sentence the validator can produce to a key', () => {
    const graphs: unknown[] = [
      null,
      { startId: 'start', nodes: {} },
      { startId: 'nope', nodes: { a: { id: 'a', text: 't', choices: [] } } },
      {
        startId: 'start',
        nodes: {
          start: {
            id: 'other',
            text: '',
            choices: [
              { id: 'c1', label: '', to: 'ghost' },
              { id: 'c1', label: 'again', to: 'start' },
              { label: 'no id', to: 'start' },
            ],
          },
          bad: 'not an object',
          list: { id: 'list', text: 't', choices: 'x' },
          many: {
            id: 'many',
            text: 't',
            choices: Array.from({ length: 12 }, (_, i) => ({
              id: `m${i}`,
              label: 'l',
              to: 'start',
            })),
          },
        },
      },
      {
        startId: 'start',
        nodes: {
          start: {
            id: 'start',
            text: 't',
            choices: [{ id: 'a', label: 'l', to: 'start' }],
          },
          end: {
            id: 'end',
            text: 't',
            choices: [{ id: 'z', label: 'l', ending: true, outcome: 'o' }],
          },
        },
      },
    ];
    const problems = graphs.flatMap((g) => validateScenario(g as never));
    expect(problems.length).toBeGreaterThan(10);
    for (const p of problems)
      expect(translateScenarioProblem(p, keyOnly)).toMatch(
        /^admin\.scenario\.problem\./,
      );
  });

  it('passes names through as params and leaves unknown text alone', () => {
    expect(
      translateScenarioProblem('choice "c1" in "start" has no label', keyOnly),
    ).toBe(
      'admin.scenario.problem.choiceNoLabel {"choice":"c1","node":"start"}',
    );
    expect(translateScenarioProblem('something new', keyOnly)).toBe(
      'something new',
    );
  });

  it('every key exists in both locales', () => {
    const problemStrings = (locale: 'en-US' | 'pt-BR') => {
      const bundle = staticTranslationBundles()[locale] as Record<
        string,
        Record<string, Record<string, Record<string, string>>>
      >;
      return bundle['admin']['scenario']['problem'];
    };
    const en = problemStrings('en-US');
    const pt = problemStrings('pt-BR');
    expect(Object.keys(pt).sort()).toEqual(Object.keys(en).sort());
    const key = translateScenarioProblem('scenario has no ending', (k) => k);
    expect(en[key.split('.').pop() as string]).toBeTruthy();
  });

  it('lists a server problem once, and only when the editor lacks it', () => {
    expect(
      serverOnlyProblems(
        ['node "a" has no text', 'scenario has no ending', 'only on server'],
        ['node "a" has no text', 'scenario has no ending'],
      ),
    ).toEqual(['only on server']);
  });
});
