import 'reflect-metadata';
import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { AddressInfo } from 'node:net';
import { AuditService } from '../audit/audit.service.js';
import { FeatureFlagService } from '../flags/feature-flag.service.js';
import { ItemsController } from './items.controller.js';
import { SavingsGoalService } from './savings-goal.service.js';
import { ItemsService } from './items.service.js';

/**
 * The real controller over HTTP, with the service mocked: which routes exist
 * and what the DTOs let through (the avatar routes are gone, Task 22).
 */
describe('ItemsController routes', () => {
  const goals = {
    set: jest.fn(async () => ({ itemId: 'i1' })),
    clear: jest.fn(async () => undefined),
  };
  let app: INestApplication;
  let base: string;
  const items = {
    inventory: jest.fn(async () => []),
    createItem: jest.fn(async () => ({ id: 'i1' })),
  };

  beforeAll(async () => {
    const mod = await Test.createTestingModule({
      controllers: [ItemsController],
      providers: [
        { provide: ItemsService, useValue: items },
        { provide: SavingsGoalService, useValue: goals },
        { provide: AuditService, useValue: { record: jest.fn() } },
        {
          provide: FeatureFlagService,
          useValue: { isEnabled: jest.fn(async () => true) },
        },
      ],
    }).compile();
    app = mod.createNestApplication();
    app.use((req: { user?: unknown }, _res: unknown, next: () => void) => {
      req.user = { userId: 'u1', role: 'ADMIN' };
      next();
    });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    await app.listen(0, '127.0.0.1');
    const { port } = app.getHttpServer().address() as AddressInfo;
    base = `http://127.0.0.1:${port}`;
  });

  afterAll(() => app.close());

  const call = (method: string, path: string, body?: unknown) =>
    fetch(`${base}${path}`, {
      method,
      headers: { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

  it('the harness reaches a live route (GET /inventory is 200)', async () => {
    expect((await call('GET', '/inventory')).status).toBe(200);
  });

  it('GET /avatar is 404', async () => {
    expect((await call('GET', '/avatar')).status).toBe(404);
  });

  it('PUT /avatar/config, PUT /avatar/equip and POST /avatar/random are 404', async () => {
    expect((await call('PUT', '/avatar/config', { config: {} })).status).toBe(
      404,
    );
    expect(
      (await call('PUT', '/avatar/equip', { slot: 'FRAME', itemId: 'i1' }))
        .status,
    ).toBe(404);
    expect((await call('POST', '/avatar/random', {})).status).toBe(404);
  });

  it('creating an item with part: or emoji: or slot HAT is 400', async () => {
    const valid = {
      slug: 'gold-frame',
      name: 'Gold',
      slot: 'FRAME',
      categorySlug: 'frames',
      spriteAssetId: 'frame:gold',
    };
    expect((await call('POST', '/items', valid)).status).toBe(201);
    for (const bad of [
      { ...valid, spriteAssetId: 'part:hat.wizard' },
      { ...valid, slot: 'EMOTE', spriteAssetId: 'emoji:🎉' },
      { ...valid, slot: 'HAT' },
      { ...valid, spriteAssetId: 'frame:gold', thumbnailAssetId: 'emoji:🎩' },
    ])
      expect([bad, (await call('POST', '/items', bad)).status]).toEqual([
        bad,
        400,
      ]);
  });

  it('PUT and DELETE /shop/goal pin and drop the savings goal', async () => {
    expect((await call('PUT', '/shop/goal', { itemId: 'i1' })).status).toBe(
      200,
    );
    expect(goals.set).toHaveBeenCalledWith('u1', 'i1');
    expect((await call('PUT', '/shop/goal', {})).status).toBe(400);
    expect((await call('DELETE', '/shop/goal/i1')).status).toBe(204);
    expect(goals.clear).toHaveBeenCalledWith('u1', 'i1');
  });
});
