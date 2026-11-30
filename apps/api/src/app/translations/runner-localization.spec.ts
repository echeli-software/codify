import {
  Localized,
  type ContentLocalizer,
} from './content-localizer.service.js';
import {
  localizeAiPrompt,
  type AiPromptSource,
} from './runner-localization.js';
import {
  localizeValues,
  type LocalizeGroup,
  type TranslationRowLike,
} from './translations.logic.js';

type Row = Pick<
  TranslationRowLike,
  'entityType' | 'entityId' | 'locale' | 'field' | 'value' | 'outdated'
>;

/** A ContentLocalizer over in-memory rows (same resolution as the real one). */
function localizerWith(rows: Row[]): ContentLocalizer {
  return {
    localize: async (groups: readonly LocalizeGroup[], locale?: string) => {
      const loc = locale ?? 'pt-BR';
      const r = localizeValues(groups, rows, loc);
      return new Localized(loc, r.values, r.fallbackFrom, r.outdated);
    },
  } as unknown as ContentLocalizer;
}

const rubric = [
  {
    id: 'r1',
    label: 'Long enough',
    weight: 1,
    kind: 'minWords',
    config: { min: 30 },
  },
  {
    id: 'r2',
    label: 'Names the input',
    weight: 1,
    kind: 'keyword',
    config: { any: ['input'] },
  },
];
const ptRubric = [
  {
    id: 'r1',
    label: 'Tamanho suficiente',
    weight: 1,
    kind: 'minWords',
    config: { min: 35 },
  },
  {
    id: 'r2',
    label: 'Cita a entrada',
    weight: 1,
    kind: 'keyword',
    config: { any: ['entrada'] },
  },
];

const prompt: AiPromptSource = {
  id: 'p1',
  promptText: 'Explain the function.',
  contextText: null,
  graderNotes: 'A good answer names the input.',
  rubricJson: rubric,
  passThreshold: 60,
};

const row = (field: string, value: string, outdated = false): Row => ({
  entityType: 'AI_PROMPT',
  entityId: 'p1',
  locale: 'pt-BR',
  field,
  value,
  outdated,
});

describe('localizeAiPrompt', () => {
  it('serves the translated rubric and grades in the learner locale', async () => {
    const served = await localizeAiPrompt(
      localizerWith([
        row('promptText', 'Explique a função.'),
        row('rubric', JSON.stringify(ptRubric)),
      ]),
      'en-US',
      prompt,
      'pt-BR',
    );
    expect(served.rubricJson).toEqual(ptRubric);
    expect(served.rubricLocale).toBe('pt-BR');
    // graderNotes has no pt-BR row: judge-only, so not a learner fallback.
    expect(served.graderNotes).toBe(prompt.graderNotes);
    expect(served.translation).toEqual({
      locale: 'pt-BR',
      source: 'pt-BR',
      fallback: false,
    });
  });

  it('falls back to the source rubric when the translation is outdated', async () => {
    const served = await localizeAiPrompt(
      localizerWith([
        row('promptText', 'Explique a função.'),
        row('rubric', JSON.stringify(ptRubric), true),
      ]),
      'en-US',
      prompt,
      'pt-BR',
    );
    expect(served.rubricJson).toEqual(rubric);
    expect(served.rubricLocale).toBe('en-US');
    expect(served.translation?.fallback).toBe(true);
  });

  it('falls back to the source rubric when a translation lowers the bar', async () => {
    const loosened = [{ ...ptRubric[0], config: { min: 1 } }, ptRubric[1]];
    const served = await localizeAiPrompt(
      localizerWith([
        row('promptText', 'Explique a função.'),
        row('rubric', JSON.stringify(loosened)),
      ]),
      'en-US',
      prompt,
      'pt-BR',
    );
    expect(served.rubricJson).toEqual(rubric);
    expect(served.rubricLocale).toBe('en-US');
  });

  it('reports a fallback when a learner-facing field is untranslated', async () => {
    const served = await localizeAiPrompt(
      localizerWith([row('rubric', JSON.stringify(ptRubric))]),
      'en-US',
      prompt,
      'pt-BR',
    );
    expect(served.promptText).toBe(prompt.promptText);
    expect(served.rubricLocale).toBe('pt-BR');
    expect(served.translation?.fallback).toBe(true);
  });
});
