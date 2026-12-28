import { Prisma } from '@prisma/client';
import { AppConfigService } from '../config/app-config.service.js';
import { parseEnv } from '../config/env.schema.js';
import {
  AuthMiddleware,
  LAST_SEEN_INTERVAL_MS,
  parseStubToken,
} from './auth.middleware.js';
import type { ClerkService } from './clerk.service.js';

const DB = 'postgres://x';

interface Row {
  id: string;
  clerkId: string;
  email: string;
  role: 'STUDENT' | 'TEACHER' | 'SUPPORT' | 'ADMIN';
  displayName: string;
  lastSeenAt: Date | null;
  deletedAt: Date | null;
  deletionRequestedAt?: Date | null;
  purgedAt?: Date | null;
  suspendedAt?: Date | null;
}

function fakePrisma(rows: Row[] = []) {
  const unique = () =>
    new Prisma.PrismaClientKnownRequestError('unique', {
      code: 'P2002',
      clientVersion: '7',
    });
  const prisma = {
    rows,
    user: {
      findUnique: jest.fn(
        async ({ where }: { where: { clerkId?: string; email?: string } }) =>
          rows.find((r) =>
            where.clerkId
              ? r.clerkId === where.clerkId
              : r.email === where.email,
          ) ?? null,
      ),
      create: jest.fn(
        async ({ data }: { data: Omit<Row, 'id' | 'deletedAt'> }) => {
          if (
            rows.some(
              (r) => r.email === data.email || r.clerkId === data.clerkId,
            )
          )
            throw unique();
          const row: Row = {
            id: `id-${rows.length + 1}`,
            deletedAt: null,
            ...data,
          } as Row;
          rows.push(row);
          return row;
        },
      ),
      update: jest.fn(
        async ({
          where,
          data,
        }: {
          where: { id: string };
          data: Partial<Row>;
        }) => {
          const r = rows.find((x) => x.id === where.id)!;
          Object.assign(r, data);
          return r;
        },
      ),
      updateMany: jest.fn(async () => ({ count: 1 })),
    },
  };
  return prisma;
}

function clerkStub(over: Partial<ClerkService> = {}): ClerkService {
  return {
    verify: jest.fn(async () => null),
    fetchProfile: jest.fn(async () => null),
    ...over,
  } as unknown as ClerkService;
}

const cfg = (env: Record<string, string> = {}) =>
  new AppConfigService(parseEnv({ DATABASE_URL: DB, ...env }));

describe('parseStubToken', () => {
  it('parses role and numbered-student tokens', () => {
    expect(parseStubToken('dev-token-admin')?.role).toBe('ADMIN');
    expect(parseStubToken('dev-token-student7')).toMatchObject({
      clerkId: 'dev-student7',
      role: 'STUDENT',
    });
    expect(parseStubToken('dev-token-student~Jo%C3%A3o')).toMatchObject({
      clerkId: 'dev-student',
      displayName: 'João',
    });
    expect(parseStubToken('dev-token-student7~%E0%A4%A')).toMatchObject({
      clerkId: 'dev-student7',
      displayName: 'Student 7',
    });
    expect(parseStubToken('dev-token-root')).toBeNull();
    expect(parseStubToken('eyJhbGciOi')).toBeNull();
  });
});

describe('AuthMiddleware', () => {
  it('rejects dev tokens unless ALLOW_DEV_AUTH=true', async () => {
    const prisma = fakePrisma();
    const mw = new AuthMiddleware(prisma as never, cfg(), clerkStub());
    expect(await mw.resolve('dev-token-admin')).toBeNull();
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it('rejects dev tokens in production even with ALLOW_DEV_AUTH', async () => {
    const prod = new AppConfigService({
      ...parseEnv({ DATABASE_URL: DB }),
      NODE_ENV: 'production',
      ALLOW_DEV_AUTH: true,
    });
    const mw = new AuthMiddleware(fakePrisma() as never, prod, clerkStub());
    expect(await mw.resolve('dev-token-admin')).toBeNull();
  });

  it('provisions dev users with their stub role when enabled', async () => {
    const prisma = fakePrisma();
    const mw = new AuthMiddleware(
      prisma as never,
      cfg({ ALLOW_DEV_AUTH: 'true' }),
      clerkStub(),
    );
    const user = await mw.resolve('dev-token-teacher');
    expect(user).toMatchObject({
      clerkId: 'dev-teacher',
      role: 'TEACHER',
      email: 'teacher@codify.local',
    });
  });

  it('provisions a first-seen Clerk subject as STUDENT with the Clerk profile', async () => {
    const prisma = fakePrisma();
    const clerk = clerkStub({
      verify: jest.fn(async () => ({
        sub: 'user_1',
        claims: { role: 'ADMIN', sub: 'user_1' },
      })),
      fetchProfile: jest.fn(async () => ({
        email: 'ana@example.com',
        displayName: 'Ana Lima',
      })),
    });
    const mw = new AuthMiddleware(
      prisma as never,
      cfg({ CLERK_JWT_KEY: 'pem' }),
      clerk,
    );
    const user = await mw.resolve('jwt');
    expect(user).toMatchObject({
      clerkId: 'user_1',
      role: 'STUDENT',
      email: 'ana@example.com',
      displayName: 'Ana Lima',
    });
    expect(prisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ role: 'STUDENT' }),
      }),
    );
  });

  it('falls back to a placeholder email when the profile lookup is unavailable', async () => {
    const prisma = fakePrisma();
    const clerk = clerkStub({
      verify: jest.fn(async () => ({ sub: 'user_X', claims: {} })),
    });
    const mw = new AuthMiddleware(
      prisma as never,
      cfg({ CLERK_JWT_KEY: 'pem' }),
      clerk,
    );
    const user = await mw.resolve('jwt');
    expect(user?.email).toBe('user_x@users.clerk.invalid');
    // The Clerk id is not a name: no claims → the fallback.
    expect(user?.displayName).toBe('Learner');
  });

  it('returns null for invalid Clerk tokens', async () => {
    const mw = new AuthMiddleware(
      fakePrisma() as never,
      cfg({ CLERK_JWT_KEY: 'pem' }),
      clerkStub(),
    );
    expect(await mw.resolve('garbage')).toBeNull();
  });

  it('treats soft-deleted users as unauthenticated', async () => {
    const prisma = fakePrisma([
      {
        id: 'u1',
        clerkId: 'user_1',
        email: 'a@b.c',
        role: 'ADMIN',
        displayName: 'A',
        lastSeenAt: null,
        deletedAt: new Date(),
      },
    ]);
    const clerk = clerkStub({
      verify: jest.fn(async () => ({ sub: 'user_1', claims: {} })),
    });
    const mw = new AuthMiddleware(
      prisma as never,
      cfg({ CLERK_JWT_KEY: 'pem' }),
      clerk,
    );
    expect(await mw.resolve('jwt')).toBeNull();
  });

  it('keeps the DB role (never the token) for existing users', async () => {
    const prisma = fakePrisma([
      {
        id: 'u1',
        clerkId: 'user_1',
        email: 'a@b.c',
        role: 'TEACHER',
        displayName: 'A',
        lastSeenAt: new Date(),
        deletedAt: null,
      },
    ]);
    const clerk = clerkStub({
      verify: jest.fn(async () => ({
        sub: 'user_1',
        claims: { role: 'ADMIN' },
      })),
    });
    const mw = new AuthMiddleware(
      prisma as never,
      cfg({ CLERK_JWT_KEY: 'pem' }),
      clerk,
    );
    expect((await mw.resolve('jwt'))?.role).toBe('TEACHER');
  });

  it('writes lastSeenAt at most once per interval', async () => {
    const recent = new Date(Date.now() - 60_000);
    const stale = new Date(Date.now() - LAST_SEEN_INTERVAL_MS - 1000);
    const prisma = fakePrisma([
      {
        id: 'u1',
        clerkId: 'dev-admin',
        email: 'admin@codify.local',
        role: 'ADMIN',
        displayName: 'A',
        lastSeenAt: recent,
        deletedAt: null,
      },
      {
        id: 'u2',
        clerkId: 'dev-support',
        email: 'support@codify.local',
        role: 'SUPPORT',
        displayName: 'S',
        lastSeenAt: stale,
        deletedAt: null,
      },
    ]);
    const mw = new AuthMiddleware(
      prisma as never,
      cfg({ ALLOW_DEV_AUTH: 'true' }),
      clerkStub(),
    );
    await mw.resolve('dev-token-admin');
    expect(prisma.user.updateMany).not.toHaveBeenCalled();
    await mw.resolve('dev-token-support');
    expect(prisma.user.updateMany).toHaveBeenCalledTimes(1);
    expect(prisma.user.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ id: 'u2' }) }),
    );
  });

  it('releases the email of a soft-deleted account for a new Clerk identity', async () => {
    const prisma = fakePrisma([
      {
        id: 'old',
        clerkId: 'user_old',
        email: 'ana@example.com',
        role: 'STUDENT',
        displayName: 'A',
        lastSeenAt: null,
        deletedAt: new Date(),
      },
    ]);
    const clerk = clerkStub({
      verify: jest.fn(async () => ({ sub: 'user_new', claims: {} })),
      fetchProfile: jest.fn(async () => ({
        email: 'ana@example.com',
        displayName: 'Ana',
      })),
    });
    const mw = new AuthMiddleware(
      prisma as never,
      cfg({ CLERK_JWT_KEY: 'pem' }),
      clerk,
    );
    const user = await mw.resolve('jwt');
    expect(user).toMatchObject({
      clerkId: 'user_new',
      email: 'ana@example.com',
    });
    expect(prisma.rows.find((r) => r.id === 'old')?.email).toBe(
      'deleted+old@deleted.codify.invalid',
    );
  });

  it('never re-links a live account to a different Clerk subject', async () => {
    const prisma = fakePrisma([
      {
        id: 'live',
        clerkId: 'user_live',
        email: 'ana@example.com',
        role: 'ADMIN',
        displayName: 'A',
        lastSeenAt: null,
        deletedAt: null,
      },
    ]);
    const clerk = clerkStub({
      verify: jest.fn(async () => ({ sub: 'user_other', claims: {} })),
      fetchProfile: jest.fn(async () => ({
        email: 'ana@example.com',
        displayName: 'Ana',
      })),
    });
    const mw = new AuthMiddleware(
      prisma as never,
      cfg({ CLERK_JWT_KEY: 'pem' }),
      clerk,
    );
    expect(await mw.resolve('jwt')).toBeNull();
  });

  it('use() attaches req.user and always calls next', async () => {
    const mw = new AuthMiddleware(
      fakePrisma() as never,
      cfg({ ALLOW_DEV_AUTH: 'true' }),
      clerkStub(),
    );
    const req = {
      headers: { authorization: 'Bearer dev-token-student' },
    } as never as { user?: unknown };
    const next = jest.fn();
    await mw.use(req as never, {} as never, next);
    expect(req.user).toMatchObject({ role: 'STUDENT' });
    expect(next).toHaveBeenCalled();

    const anon = { headers: {} } as { user?: unknown; headers: object };
    await mw.use(anon as never, {} as never, next);
    expect(anon.user).toBeUndefined();
    expect(next).toHaveBeenCalledTimes(2);
  });

  describe('account lifecycle', () => {
    const DAY = 86_400_000;
    const base = {
      id: 'u1',
      clerkId: 'dev-student',
      email: 'student@codify.local',
      role: 'STUDENT' as const,
      displayName: 'S',
      lastSeenAt: null,
      deletedAt: null,
    };
    const mwFor = (row: Partial<Row>) =>
      new AuthMiddleware(
        fakePrisma([{ ...base, ...row }]) as never,
        cfg({ ALLOW_DEV_AUTH: 'true' }),
        clerkStub(),
      );
    const call = async (
      mw: AuthMiddleware,
      method: string,
      originalUrl: string,
    ) => {
      const req = {
        method,
        originalUrl,
        headers: { authorization: 'Bearer dev-token-student' },
      } as { user?: { userId: string } };
      const next = jest.fn();
      try {
        await mw.use(req as never, {} as never, next);
        return { user: req.user, next: next.mock.calls.length, error: null };
      } catch (error) {
        return {
          user: req.user,
          next: next.mock.calls.length,
          error: error as { status: number; response: Record<string, unknown> },
        };
      }
    };

    it('deleted (restorable): only account-status and restore pass', async () => {
      const deletedAt = new Date(Date.now() - 2 * DAY);
      const mw = mwFor({ deletedAt, deletionRequestedAt: deletedAt });
      expect(await mw.resolve('dev-token-student')).toBeNull();
      expect(
        (await mw.resolveAccount('dev-token-student'))?.lifecycle.deletedAt,
      ).toEqual(deletedAt);

      const blocked = await call(mw, 'GET', '/api/me?x=1');
      expect(blocked.error?.status).toBe(403);
      expect(blocked.error?.response).toMatchObject({
        code: 'ACCOUNT_DELETED',
        restorableUntil: new Date(deletedAt.getTime() + 14 * DAY).toISOString(),
      });
      expect(blocked.next).toBe(0);

      const status = await call(mw, 'GET', '/api/me/account-status');
      expect(status).toMatchObject({
        error: null,
        next: 1,
        user: { userId: 'u1' },
      });
      const restore = await call(mw, 'POST', '/api/me/restore');
      expect(restore).toMatchObject({ error: null, next: 1 });
      expect((await call(mw, 'GET', '/api/me/restore')).error?.status).toBe(
        403,
      );
    });

    it('deleted past 14 days or by the provider: restorableUntil null', async () => {
      const old = new Date(Date.now() - 20 * DAY);
      const late = await call(
        mwFor({ deletedAt: old, deletionRequestedAt: old }),
        'GET',
        '/api/today',
      );
      expect(late.error?.response).toMatchObject({
        code: 'ACCOUNT_DELETED',
        restorableUntil: null,
      });
      const byProvider = await call(
        mwFor({ deletedAt: new Date() }),
        'GET',
        '/api/today',
      );
      expect(byProvider.error?.response).toMatchObject({
        code: 'ACCOUNT_DELETED',
        restorableUntil: null,
      });
    });

    it('suspended: only account-status passes', async () => {
      const mw = mwFor({ suspendedAt: new Date() });
      expect(await mw.resolve('dev-token-student')).toBeNull();
      expect(
        (await call(mw, 'GET', '/api/me/account-status')).error,
      ).toBeNull();
      for (const [m, u] of [
        ['POST', '/api/me/restore'],
        ['GET', '/api/league/current'],
      ]) {
        const r = await call(mw, m, u);
        expect(r.error?.response).toMatchObject({ code: 'ACCOUNT_SUSPENDED' });
      }
    });

    it('purged accounts are unauthenticated', async () => {
      const at = new Date(Date.now() - 40 * DAY);
      const mw = mwFor({
        deletedAt: at,
        deletionRequestedAt: at,
        purgedAt: new Date(),
      });
      expect(await mw.resolveAccount('dev-token-student')).toBeNull();
      const r = await call(mw, 'GET', '/api/me/account-status');
      expect(r).toMatchObject({ error: null, next: 1, user: undefined });
    });
  });

  describe('country (CF-IPCountry)', () => {
    const CF_EDGE = '173.245.48.10';
    const DAY_MS = 86_400_000;
    const use = (
      mw: AuthMiddleware,
      headers: Record<string, string>,
      ip = '127.0.0.1',
    ) =>
      mw.use(
        {
          method: 'GET',
          originalUrl: '/api/me',
          ip,
          headers: { authorization: 'Bearer dev-token-student', ...headers },
        } as never,
        {} as never,
        jest.fn(),
      );

    it('stores the country when provisioning a new user', async () => {
      const prisma = fakePrisma();
      const mw = new AuthMiddleware(
        prisma as never,
        cfg({ ALLOW_DEV_AUTH: 'true' }),
        clerkStub(),
      );
      await use(mw, { 'cf-ipcountry': 'br' }, CF_EDGE);
      expect(prisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            country: 'BR',
            countryUpdatedAt: expect.any(Date),
          }),
        }),
      );
    });

    it('a new account takes its language from Accept-Language (docs/15 Phase 16)', async () => {
      const created = async (headers: Record<string, string>) => {
        const prisma = fakePrisma();
        const mw = new AuthMiddleware(
          prisma as never,
          cfg({ ALLOW_DEV_AUTH: 'true' }),
          clerkStub(),
        );
        await use(mw, headers);
        return (
          prisma.user.create.mock.calls[0] as unknown as [
            { data: Record<string, unknown> },
          ]
        )[0].data;
      };
      expect(
        (await created({ 'accept-language': 'pt-BR,pt;q=0.9,en;q=0.8' }))[
          'locale'
        ],
      ).toBe('pt-BR');
      expect((await created({ 'accept-language': 'en-GB' }))['locale']).toBe(
        'en-US',
      );
      // Unknown or missing: left to the column default (en-US).
      expect(
        (await created({ 'accept-language': 'ja-JP' }))['locale'],
      ).toBeUndefined();
      expect((await created({}))['locale']).toBeUndefined();
    });

    it('ignores CF-IPCountry that did not come through Cloudflare', async () => {
      const prisma = fakePrisma();
      const dev = new AuthMiddleware(
        prisma as never,
        cfg({ ALLOW_DEV_AUTH: 'true' }),
        clerkStub(),
      );
      await use(dev, { 'cf-ipcountry': 'BR' }, '203.0.113.5');
      const data = (
        prisma.user.create.mock.calls[0] as unknown as [
          { data: Record<string, unknown> },
        ]
      )[0].data;
      expect(data['country']).toBeUndefined();
    });

    it('takes x-dev-country with ALLOW_DEV_AUTH', async () => {
      const prisma = fakePrisma();
      const mw = new AuthMiddleware(
        prisma as never,
        cfg({ ALLOW_DEV_AUTH: 'true' }),
        clerkStub(),
      );
      await use(mw, { 'x-dev-country': 'pt' });
      expect(prisma.rows[0]).toMatchObject({ country: 'PT' });
    });

    it('refreshes a day-old country on the lastSeenAt write only', async () => {
      const stale = new Date(Date.now() - LAST_SEEN_INTERVAL_MS - 1000);
      const row = {
        id: 'u1',
        clerkId: 'dev-student',
        email: 'student@codify.local',
        role: 'STUDENT' as const,
        displayName: 'S',
        lastSeenAt: stale,
        deletedAt: null,
        country: 'BR',
        countryUpdatedAt: new Date(Date.now() - DAY_MS - 1000),
      };
      const prisma = fakePrisma([row]);
      const mw = new AuthMiddleware(
        prisma as never,
        cfg({ ALLOW_DEV_AUTH: 'true' }),
        clerkStub(),
      );
      await use(mw, { 'x-dev-country': 'PT' });
      expect(prisma.user.updateMany).toHaveBeenCalledTimes(1);
      expect(prisma.user.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            lastSeenAt: expect.any(Date),
            country: 'PT',
          }),
        }),
      );

      // Recently seen → no write at all, whatever the header says.
      prisma.user.updateMany.mockClear();
      row.lastSeenAt = new Date();
      await use(mw, { 'x-dev-country': 'AR' });
      expect(prisma.user.updateMany).not.toHaveBeenCalled();
    });

    it('keeps a fresh country on the lastSeenAt write', async () => {
      const row = {
        id: 'u1',
        clerkId: 'dev-student',
        email: 'student@codify.local',
        role: 'STUDENT' as const,
        displayName: 'S',
        lastSeenAt: null,
        deletedAt: null,
        country: 'BR',
        countryUpdatedAt: new Date(Date.now() - 60_000),
      };
      const prisma = fakePrisma([row]);
      const mw = new AuthMiddleware(
        prisma as never,
        cfg({ ALLOW_DEV_AUTH: 'true' }),
        clerkStub(),
      );
      await use(mw, { 'x-dev-country': 'PT' });
      const args = (
        prisma.user.updateMany.mock.calls[0] as unknown as [
          { data: Record<string, unknown> },
        ]
      )[0];
      expect(args.data['lastSeenAt']).toBeInstanceOf(Date);
      expect(args.data['country']).toBeUndefined();
    });
  });
});
