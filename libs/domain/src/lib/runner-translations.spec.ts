import {
  rubricTranslationIssues,
  scenarioTranslationIssues,
  testNamesTranslationIssues,
} from './runner-translations.js';

describe('rubricTranslationIssues', () => {
  const source = [
    {
      id: 'r1',
      label: 'Long enough',
      weight: 1,
      kind: 'minWords',
      config: { min: 20 },
    },
    {
      id: 'r2',
      label: 'Names the inputs',
      weight: 1,
      kind: 'keyword',
      config: { any: ['input'] },
    },
    {
      id: 'r3',
      label: 'Clear',
      weight: 2,
      kind: 'llm',
      config: { instruction: 'Is it clear?', concepts: ['step'] },
    },
  ];
  const translated = [
    {
      id: 'r1',
      label: 'Tamanho suficiente',
      weight: 1,
      kind: 'minWords',
      config: { min: 15 },
    },
    {
      id: 'r2',
      label: 'Diz as entradas',
      weight: 1,
      kind: 'keyword',
      config: { any: ['entrada'] },
    },
    {
      id: 'r3',
      label: 'Claro',
      weight: 2,
      kind: 'llm',
      config: { instruction: 'Está claro?', concepts: ['passo'] },
    },
  ];

  it('accepts other words, terms and word counts', () => {
    expect(rubricTranslationIssues(source, translated, 60)).toEqual([]);
  });

  it('rejects a changed kind or weight, a missing and an unknown criterion', () => {
    const bad = [
      { ...translated[0], kind: 'maxWords', config: { max: 15 } },
      { ...translated[1], weight: 5 },
      {
        id: 'r9',
        label: 'Extra',
        weight: 1,
        kind: 'keyword',
        config: { any: ['x'] },
      },
    ];
    const issues = rubricTranslationIssues(source, bad, 60).join('\n');
    expect(issues).toContain('criterion "r1": kind must stay "minWords"');
    expect(issues).toContain('criterion "r2": weight must stay 1');
    expect(issues).toContain(
      'criterion "r9" does not exist in the source rubric',
    );
    expect(issues).toContain('missing criteria from the source rubric: "r3"');
  });

  it('keeps the grading bar: word limits within 25%, required terms, flags', () => {
    const src = [
      ...source,
      {
        id: 'r4',
        label: 'Mentions both',
        weight: 1,
        kind: 'keyword',
        config: { all: ['input', 'output'], any: ['loop'] },
      },
      {
        id: 'r5',
        label: 'Has a number',
        weight: 1,
        kind: 'regex',
        config: { pattern: '\\d+', flags: 'i' },
      },
    ];
    const ok = [
      ...translated,
      {
        id: 'r4',
        label: 'Cita os dois',
        weight: 1,
        kind: 'keyword',
        config: { all: ['entrada', 'saída'], any: ['laço', 'loop'] },
      },
      {
        id: 'r5',
        label: 'Tem um número',
        weight: 1,
        kind: 'regex',
        config: { pattern: '\\d+', flags: 'i' },
      },
    ];
    expect(rubricTranslationIssues(src, ok, 60)).toEqual([]);

    const loosened = [
      { ...ok[0], config: { min: 1 } },
      ok[1],
      ok[2],
      { ...ok[3], config: { all: ['entrada'], any: [] } },
      { ...ok[4], config: { pattern: '\\d+', flags: '' } },
    ];
    const issues = rubricTranslationIssues(src, loosened, 60).join('\n');
    expect(issues).toContain(
      'criterion "r1": min must stay between 15 and 25 (source 20, got 1)',
    );
    expect(issues).toContain(
      'criterion "r4": all must keep 2 required term(s)',
    );
    expect(issues).toContain('criterion "r4": any must keep at least one term');
    expect(issues).toContain('criterion "r5": flags must stay "i"');
  });

  it('rejects a rubric that is not valid on its own', () => {
    const bad = [
      { ...translated[0] },
      { ...translated[1], config: {} },
      translated[2],
    ];
    expect(rubricTranslationIssues(source, bad, 60).length).toBeGreaterThan(0);
    expect(rubricTranslationIssues(source, 'nope', 60)).toEqual([
      'rubric must be an array of criteria',
    ]);
  });
});

describe('scenarioTranslationIssues', () => {
  const source = {
    startId: 'start',
    nodes: {
      start: {
        id: 'start',
        speaker: 'Lead',
        text: 'How is it going?',
        choices: [
          { id: 'c1', label: 'Tell the truth', to: 'next' },
          {
            id: 'c2',
            label: 'Say it is fine',
            ending: true,
            outcome: 'Hidden',
            to: 'bad',
          },
        ],
      },
      next: {
        id: 'next',
        speaker: 'Lead',
        text: 'What do you need?',
        choices: [
          {
            id: 'c1',
            label: 'Pair',
            ending: true,
            outcome: 'Unblocked',
            to: 'good',
          },
        ],
      },
      good: {
        id: 'good',
        speaker: 'Narrator',
        text: 'It worked.',
        choices: [],
      },
      bad: { id: 'bad', speaker: 'Narrator', text: 'It did not.', choices: [] },
    },
  };
  const clone = () => structuredClone(source);

  it('accepts translated speaker, text, labels and outcomes', () => {
    const t = clone();
    t.nodes.start.speaker = 'Líder';
    t.nodes.start.text = 'Como está indo?';
    t.nodes.start.choices[1].label = 'Dizer que está tudo bem';
    t.nodes.start.choices[1].outcome = 'Escondeu';
    expect(scenarioTranslationIssues(source, t)).toEqual([]);
  });

  it('rejects a moved edge, a changed ending, and missing or extra nodes and choices', () => {
    const t = clone() as unknown as {
      startId: string;
      nodes: Record<
        string,
        {
          id: string;
          text: string;
          speaker?: string;
          choices: Record<string, unknown>[];
        }
      >;
    };
    t.nodes['start'].choices[0]['to'] = 'good';
    t.nodes['next'].choices[0]['ending'] = false;
    t.nodes['start'].choices.push({ id: 'c3', label: 'New', to: 'next' });
    delete t.nodes['bad'];
    t.nodes['extra'] = { id: 'extra', text: 'x', choices: [] };
    const issues = scenarioTranslationIssues(source, t).join('\n');
    expect(issues).toContain('node "start" choice "c1": "to" must stay "next"');
    expect(issues).toContain(
      'node "next" choice "c1": "ending" must stay true',
    );
    expect(issues).toContain('node "start": choices not in the source: "c3"');
    expect(issues).toContain('missing nodes from the source graph: "bad"');
    expect(issues).toContain('nodes not in the source graph: "extra"');
  });

  it('rejects another start node and non-graphs', () => {
    const t = clone();
    t.startId = 'next';
    expect(scenarioTranslationIssues(source, t).join('\n')).toContain(
      'startId must stay "start"',
    );
    expect(scenarioTranslationIssues(source, [])).toEqual([
      'graph must be an object with startId and nodes',
    ]);
  });
});

describe('testNamesTranslationIssues', () => {
  const ids = ['v1', 'v2', 'h1'];

  it('accepts a name for every test', () => {
    expect(
      testNamesTranslationIssues(ids, { v1: 'um', v2: 'dois', h1: 'três' }),
    ).toEqual([]);
  });

  it('rejects unknown, empty, overlong and missing names', () => {
    const issues = testNamesTranslationIssues(ids, {
      v1: '',
      v2: 'x'.repeat(201),
      h9: 'nope',
    }).join('\n');
    expect(issues).toContain('test "v1": name must be a non-empty string');
    expect(issues).toContain('test "v2": name is longer than 200 characters');
    expect(issues).toContain('test "h9" does not exist in the exercise');
    expect(issues).toContain('missing test names: "h1"');
    expect(testNamesTranslationIssues(ids, ['a'])).toEqual([
      'testNames must be an object mapping test id to translated name',
    ]);
  });
});
