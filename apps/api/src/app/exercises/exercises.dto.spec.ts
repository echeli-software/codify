import { ValidationPipe } from '@nestjs/common';
import { CreateExerciseDto } from './exercises.dto.js';

/** The same pipe options as main.ts. */
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  transformOptions: { enableImplicitConversion: true },
});

const parse = (body: unknown) =>
  pipe.transform(body, {
    type: 'body',
    metatype: CreateExerciseDto,
  }) as Promise<CreateExerciseDto>;

describe('CreateExerciseDto test cases', () => {
  const base = {
    language: 'javascript',
    entryFunction: 'total',
    starterCode: '',
    solutionCode: 'function total() {}',
  };

  it('keeps objects nested in args and expected as sent', async () => {
    const args = [
      [
        { nome: 'Café', preco: 18, quantidade: 2 },
        { nome: 'Pão', preco: 5, tags: ['a', { b: null }] },
      ],
      { limite: 10 },
      '7',
      true,
    ];
    const expected = { total: 56, itens: [{ nome: 'Café' }], vazio: [] };
    const dto = await parse({
      ...base,
      visibleTests: [{ id: 'v1', name: 'n', args, expected }],
      hiddenTests: [{ id: 'h1', name: 'h', args: [[]], expected: [[1], {}] }],
    });
    expect(dto.visibleTests[0]).toEqual({
      id: 'v1',
      name: 'n',
      args,
      expected,
    });
    expect(dto.hiddenTests[0]).toEqual({
      id: 'h1',
      name: 'h',
      args: [[]],
      expected: [[1], {}],
    });
  });

  it('still rejects unknown fields on a test case', async () => {
    await expect(
      parse({
        ...base,
        visibleTests: [{ id: 'v1', args: [], expected: 1, extra: true }],
        hiddenTests: [],
      }),
    ).rejects.toThrow();
  });
});
