import { CategoriesService } from './categories.service.js';

describe('CategoriesService.list', () => {
  it('filters to featured when requested', async () => {
    let whereSeen: unknown;
    const prisma = {
      $transaction: async (ops: Promise<unknown>[]) => Promise.all(ops),
      category: {
        findMany: (args: { where: unknown }) => { whereSeen = args.where; return Promise.resolve([]); },
        count: () => Promise.resolve(0),
      },
    };
    const svc = new CategoriesService(prisma as never);
    await svc.list({ skip: 0, take: 50, featured: true });
    expect(whereSeen).toMatchObject({ featured: true });
  });
});
