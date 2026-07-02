# Student Activation / First-Run Onboarding Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a first-login activation flow (intro → interests → skill level → daily XP goal → notification opt-in) that commits a new Student user to a daily habit and persists goal/interests/level/consent server-side.

**Architecture:** A dedicated `/onboarding` route outside the tab shell, gated by an `onboardingGuard` that redirects there while `User.onboardedAt` is null. Four new `ui-ionic` step components + the existing `OnboardingCarousel` are orchestrated by an `OnboardingPage` that submits once via a new `POST /api/me/onboarding` endpoint. Onboarding outcome is written atomically to the `User` row + a `UserInterest` join table; the interest picker reads a curated set of `featured` categories.

**Tech Stack:** Angular 21 (standalone, zoneless, signals), Ionic standalone, NestJS, Prisma + Postgres, Nx, Jest (`@swc/jest` for api, `jest-preset-angular` for student/ui-ionic), class-validator.

## Global Constraints

- **ESM imports:** every intra-package import uses an explicit `.js` suffix; `import type` for type-only imports.
- **Component convention (ui-ionic):** `cdf-`-prefixed selector, `ChangeDetectionStrategy.OnPush`, `input()`/`output()` signals, `styleUrl`, exported types beside the class, a CSF3 `.stories.ts`, and at most a logic-only `.spec.ts`.
- **Prisma is `@Global`:** never list `PrismaService` in a feature module's `providers`.
- **Self endpoints take no `@Roles`** (any authenticated user passes RolesGuard).
- **Allowed values:** `dailyXpGoal ∈ {10, 20, 30, 50}`; `startingLevel ∈ {NEW, SOME, EXPERIENCED}`; interests are category **slugs**, max 8 selected.
- **Goal→effort copy (verbatim):** 10 XP = "≈ 1 lesson · ~5 min a day", 20 XP = "≈ 2 lessons · ~10 min a day", 30 XP = "≈ 3 lessons · ~15 min a day", 50 XP = "≈ 5 lessons · ~25 min a day". Default selection is 20 (Regular). Grounded in `Lesson.baseXp=10` / `estimatedMinutes=5`.
- **Push target is native (Capacitor):** the opt-in step calls `NativePlatformService.registerForPush()` which no-ops on web; web stores consent intent only.
- **Migrations:** generated with `pnpm prisma:migrate`, committed; client refreshed with `pnpm prisma:generate`. Local `DATABASE_URL=postgresql://codify:codify@localhost:55432/codify_dev?schema=public`.
- **Tests run via Nx:** `nx test api`, `nx test student`, `nx test ui-ionic`. Run with `NX_IGNORE_UNSUPPORTED_TS_SETUP=true`.
- **Every commit message ends with:** `Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>` and uses conventional-commit prefixes (`feat(api)`, `feat(student)`, `feat(ui-ionic)`, `feat(api-client)`).
- **`onboardedAt` and `timezone` already exist** on `User` and in `MeResponse` — do NOT re-add them.

---

## File structure

**Backend (`apps/api`):**
- Modify `prisma/schema.prisma` — User fields, `StartingLevel` enum, `UserInterest` model, `Category.featured`.
- Create `prisma/migrations/<ts>_add_onboarding_fields/migration.sql`.
- Modify `apps/api/src/app/users/users.dto.ts` — `CompleteOnboardingDto`, extend `MeResponse`.
- Modify `apps/api/src/app/users/users.service.ts` — `ME_FIELDS`, `toMeResponse`, `completeOnboarding()`.
- Modify `apps/api/src/app/users/users.controller.ts` — `@Post('onboarding')` on `MeController`.
- Modify `apps/api/src/app/categories/categories.dto.ts` + `categories.service.ts` + `categories.controller.ts` — `featured` create field + `?featured=` list filter.
- Create `tools/scripts/seed-interest-topics.mjs`.
- Tests: `users.service.spec.ts`, `users.onboarding.dto.spec.ts`, `categories.service.spec.ts`.

**api-client (`libs/api-client`):**
- Modify `src/lib/types.ts` — extend `MeResponse`, add `CompleteOnboardingBody`, `CategoryTopic`.
- Modify `src/lib/me.client.ts` — `submitOnboarding()`.
- Create `src/lib/categories.client.ts` + export in `src/index.ts`.

**ui-ionic (`libs/ui-ionic`):**
- Create organisms `interest-picker/`, `skill-level-step/`, `daily-goal-step/`, `notification-opt-in-step/` (each `.ts` + `.scss` + `.stories.ts` + logic `.spec.ts`).
- Modify `src/index.ts` — export the four.

**Student app (`apps/student`):**
- Create `src/app/onboarding/onboarding-state.service.ts` + `.spec.ts`.
- Create `src/app/onboarding/onboarding.guard.ts` + `.spec.ts`.
- Create `src/app/pages/onboarding.page.ts`.
- Modify `src/app/app.routes.ts` — `/onboarding` route + apply `onboardingGuard()` to the shell.
- Modify `src/app/pages/profile.page.ts` — editable daily-goal row.

---

## Task 1: Prisma schema + migration

**Files:**
- Modify: `prisma/schema.prisma`
- Create: `prisma/migrations/<timestamp>_add_onboarding_fields/migration.sql` (generated)

**Interfaces:**
- Produces: `User.dailyXpGoal Int?`, `User.startingLevel StartingLevel?`, `User.pushConsentAt DateTime?`, `User.interests UserInterest[]`; `Category.featured Boolean @default(false)`, `Category.interestedUsers UserInterest[]`; `model UserInterest`; `enum StartingLevel { NEW SOME EXPERIENCED }`.

- [ ] **Step 1: Add the enum** to `prisma/schema.prisma` near the other enums (after `enum UserRole`):

```prisma
enum StartingLevel {
  NEW
  SOME
  EXPERIENCED
}
```

- [ ] **Step 2: Add User fields.** In `model User`, after the `onboardedAt DateTime?` line add:

```prisma
  dailyXpGoal         Int?
  startingLevel       StartingLevel?
  pushConsentAt       DateTime?
```

And in the relations block of `User` (next to `userBadges UserBadge[]`) add:

```prisma
  interests        UserInterest[]
```

- [ ] **Step 3: Add Category.featured + back-relation.** In `model Category`, after `colorToken String?` add:

```prisma
  /// Curated for the onboarding interest picker. See docs/superpowers/specs/2026-06-30-student-activation-onboarding-design.md.
  featured    Boolean  @default(false)
```

And in the `Category` relations block (next to `courses CourseCategory[]`) add:

```prisma
  interestedUsers UserInterest[]
```

- [ ] **Step 4: Add the join model** (mirror `UserBadge` exactly), placed near `UserBadge`:

```prisma
/// A user's selected interest topics, captured at onboarding. Join of User ↔ Category.
model UserInterest {
  userId     String
  categoryId String
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  category   Category @relation(fields: [categoryId], references: [id], onDelete: Cascade)
  createdAt  DateTime @default(now())

  @@id([userId, categoryId])
  @@index([userId])
}
```

- [ ] **Step 5: Ensure DB is up, generate the migration.**

Run:
```bash
pnpm db:up
DATABASE_URL=postgresql://codify:codify@localhost:55432/codify_dev?schema=public pnpm exec prisma migrate dev --schema=prisma/schema.prisma --name add_onboarding_fields
```
Expected: a new `prisma/migrations/<ts>_add_onboarding_fields/migration.sql` is written and applied; output ends "Your database is now in sync with your schema." The generated SQL should contain `CREATE TYPE "StartingLevel"`, `ALTER TABLE "User" ADD COLUMN "dailyXpGoal"...`, `ALTER TABLE "Category" ADD COLUMN "featured"...`, and `CREATE TABLE "UserInterest"`.

- [ ] **Step 6: Regenerate the client + verify the api still builds.**

Run:
```bash
pnpm prisma:generate
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx build api
```
Expected: build succeeds (the new fields are now on the generated Prisma types).

- [ ] **Step 7: Commit.**

```bash
git add prisma/schema.prisma prisma/migrations
git commit -m "feat(api): onboarding fields on User + UserInterest join + Category.featured

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

## Task 2: Extend MeResponse with the onboarding fields

**Files:**
- Modify: `apps/api/src/app/users/users.dto.ts`
- Modify: `apps/api/src/app/users/users.service.ts`
- Test: `apps/api/src/app/users/users.service.spec.ts` (create)

**Interfaces:**
- Consumes: Task 1's Prisma fields.
- Produces: `MeResponse.dailyXpGoal: number | null`, `.startingLevel: StartingLevel | null`, `.pushConsentAt: string | null`, `.interests: string[]`; `UsersService.getById` returns them.

- [ ] **Step 1: Write the failing test.** Create `apps/api/src/app/users/users.service.spec.ts`:

```ts
import { UsersService } from './users.service.js';

describe('UsersService.getById', () => {
  it('maps onboarding fields + interest slugs into MeResponse', async () => {
    const prisma = {
      user: {
        findUnique: async () => ({
          id: 'u1', email: 'a@x', displayName: 'A', role: 'STUDENT',
          locale: 'pt-BR', timezone: 'UTC', marketingEmailOptIn: false,
          quietHoursStart: null, quietHoursEnd: null,
          onboardedAt: new Date('2026-06-30T00:00:00Z'),
          dailyXpGoal: 20, startingLevel: 'SOME', pushConsentAt: null,
          lastSeenAt: null, createdAt: new Date('2026-01-01T00:00:00Z'),
          totalXp: 100, coins: 5,
          interests: [{ category: { slug: 'frontend' } }, { category: { slug: 'ai-llms' } }],
        }),
      },
    };
    const svc = new UsersService(prisma as never);
    const me = await svc.getById('u1');
    expect(me.dailyXpGoal).toBe(20);
    expect(me.startingLevel).toBe('SOME');
    expect(me.interests).toEqual(['frontend', 'ai-llms']);
    expect(me.pushConsentAt).toBeNull();
  });
});
```

- [ ] **Step 2: Run it — expect FAIL** (`interests`/`dailyXpGoal` not on `MeResponse`, mapper drops them):

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test api --testFile=users.service.spec.ts
```

- [ ] **Step 3: Extend the DTO.** In `apps/api/src/app/users/users.dto.ts`, add to the `MeResponse` interface (after `onboardedAt: string | null;`):

```ts
  dailyXpGoal: number | null;
  startingLevel: 'NEW' | 'SOME' | 'EXPERIENCED' | null;
  pushConsentAt: string | null;
  /** Selected interest category slugs. */
  interests: string[];
```

- [ ] **Step 4: Extend ME_FIELDS + mapper.** In `apps/api/src/app/users/users.service.ts`, add to `ME_FIELDS` (after `onboardedAt: true,`):

```ts
  dailyXpGoal: true,
  startingLevel: true,
  pushConsentAt: true,
  interests: { select: { category: { select: { slug: true } } } },
```

Change `getById`'s `toMeResponse(user)` call site to pass the relation-bearing row (no change needed — `select` already includes it). Then in `toMeResponse`, change the parameter type to `any`-safe access and add the new fields. Replace the `toMeResponse` body's return with:

```ts
  return {
    id: u.id,
    email: u.email,
    displayName: u.displayName,
    role: u.role,
    locale: u.locale,
    timezone: u.timezone,
    marketingEmailOptIn: u.marketingEmailOptIn,
    quietHoursStart: u.quietHoursStart ?? null,
    quietHoursEnd: u.quietHoursEnd ?? null,
    onboardedAt: u.onboardedAt?.toISOString() ?? null,
    dailyXpGoal: u.dailyXpGoal ?? null,
    startingLevel: u.startingLevel ?? null,
    pushConsentAt: u.pushConsentAt?.toISOString() ?? null,
    interests: (u.interests ?? []).map((i) => i.category.slug),
    lastSeenAt: u.lastSeenAt?.toISOString() ?? null,
    createdAt: u.createdAt.toISOString(),
    totalXp: u.totalXp,
    coins: u.coins,
  };
```

Update `toMeResponse`'s signature from `Pick<User, keyof typeof ME_FIELDS>` to a hand-written type (the relation breaks the `Pick`):

```ts
function toMeResponse(u: {
  id: string; email: string; displayName: string; role: MeResponse['role'];
  locale: string; timezone: string; marketingEmailOptIn: boolean;
  quietHoursStart: number | null; quietHoursEnd: number | null;
  onboardedAt: Date | null; dailyXpGoal: number | null;
  startingLevel: MeResponse['startingLevel']; pushConsentAt: Date | null;
  interests: { category: { slug: string } }[];
  lastSeenAt: Date | null; createdAt: Date; totalXp: number; coins: number;
}): MeResponse {
```

(Remove the now-unused `import type { User }` if TypeScript flags it.)

- [ ] **Step 5: Run the test — expect PASS:**

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test api --testFile=users.service.spec.ts
```

- [ ] **Step 6: Commit.**

```bash
git add apps/api/src/app/users/users.dto.ts apps/api/src/app/users/users.service.ts apps/api/src/app/users/users.service.spec.ts
git commit -m "feat(api): surface onboarding fields + interests in /api/me

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

## Task 3: POST /api/me/onboarding endpoint

**Files:**
- Modify: `apps/api/src/app/users/users.dto.ts` (add `CompleteOnboardingDto`)
- Modify: `apps/api/src/app/users/users.service.ts` (add `completeOnboarding`)
- Modify: `apps/api/src/app/users/users.controller.ts` (add `@Post('onboarding')`)
- Test: `apps/api/src/app/users/users.service.spec.ts`, `apps/api/src/app/users/users.onboarding.dto.spec.ts`

**Interfaces:**
- Consumes: Task 2 `MeResponse`, `ME_FIELDS`, `toMeResponse`.
- Produces: `CompleteOnboardingDto`; `UsersService.completeOnboarding(userId: string, dto: CompleteOnboardingDto): Promise<MeResponse>`; `POST /api/me/onboarding`.

- [ ] **Step 1: Write the failing DTO-validation test.** Create `apps/api/src/app/users/users.onboarding.dto.spec.ts`:

```ts
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { CompleteOnboardingDto } from './users.dto.js';

async function errorsFor(obj: unknown) {
  return validate(plainToInstance(CompleteOnboardingDto, obj));
}

describe('CompleteOnboardingDto', () => {
  it('accepts a valid payload', async () => {
    expect(await errorsFor({ dailyXpGoal: 20, startingLevel: 'SOME', interests: ['frontend'] })).toHaveLength(0);
  });
  it('rejects a non-tier goal', async () => {
    expect((await errorsFor({ dailyXpGoal: 17, startingLevel: 'NEW', interests: [] })).length).toBeGreaterThan(0);
  });
  it('rejects an unknown level', async () => {
    expect((await errorsFor({ dailyXpGoal: 10, startingLevel: 'WIZARD', interests: [] })).length).toBeGreaterThan(0);
  });
  it('rejects more than 8 interests', async () => {
    const interests = Array.from({ length: 9 }, (_, i) => `c${i}`);
    expect((await errorsFor({ dailyXpGoal: 10, startingLevel: 'NEW', interests })).length).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Run it — expect FAIL** (`CompleteOnboardingDto` undefined):

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test api --testFile=users.onboarding.dto.spec.ts
```

- [ ] **Step 3: Add the DTO.** In `apps/api/src/app/users/users.dto.ts`, update the imports line to include the validators used, then append the DTO:

```ts
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';

export const DAILY_XP_GOALS = [10, 20, 30, 50] as const;
export const STARTING_LEVELS = ['NEW', 'SOME', 'EXPERIENCED'] as const;

export class CompleteOnboardingDto {
  @IsIn(DAILY_XP_GOALS)
  dailyXpGoal!: (typeof DAILY_XP_GOALS)[number];

  @IsIn(STARTING_LEVELS)
  startingLevel!: (typeof STARTING_LEVELS)[number];

  /** Selected interest category slugs (max 8). */
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(8)
  interests!: string[];

  @IsOptional()
  @IsString()
  @Length(2, 64)
  timezone?: string;

  @IsOptional()
  @IsBoolean()
  pushConsent?: boolean;
}
```

- [ ] **Step 4: Run the DTO test — expect PASS:**

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test api --testFile=users.onboarding.dto.spec.ts
```

- [ ] **Step 5: Write the failing service test.** Append to `apps/api/src/app/users/users.service.spec.ts`:

```ts
import type { CompleteOnboardingDto } from './users.dto.js';

describe('UsersService.completeOnboarding', () => {
  function makePrisma() {
    const calls: Record<string, unknown[]> = { deleteMany: [], createMany: [], update: [] };
    const tx = {
      userInterest: {
        deleteMany: async (a: unknown) => (calls.deleteMany.push(a), { count: 0 }),
        createMany: async (a: unknown) => (calls.createMany.push(a), { count: 1 }),
      },
      user: {
        update: async (a: unknown) => {
          calls.update.push(a);
          return {
            id: 'u1', email: 'a@x', displayName: 'A', role: 'STUDENT', locale: 'pt-BR',
            timezone: 'UTC', marketingEmailOptIn: false, quietHoursStart: null, quietHoursEnd: null,
            onboardedAt: new Date(), dailyXpGoal: 20, startingLevel: 'SOME', pushConsentAt: null,
            lastSeenAt: null, createdAt: new Date(), totalXp: 0, coins: 0,
            interests: [{ category: { slug: 'frontend' } }],
          };
        },
      },
    };
    const prisma = {
      category: { findMany: async () => [{ id: 'cat-fe' }] },
      $transaction: async (fn: (t: typeof tx) => unknown) => fn(tx),
    };
    return { prisma, calls };
  }

  it('writes interests + onboarding fields and stamps onboardedAt', async () => {
    const { prisma, calls } = makePrisma();
    const svc = new UsersService(prisma as never);
    const dto: CompleteOnboardingDto = { dailyXpGoal: 20, startingLevel: 'SOME', interests: ['frontend'] };
    const me = await svc.completeOnboarding('u1', dto);
    expect(calls.deleteMany).toHaveLength(1);
    expect(calls.createMany).toHaveLength(1);
    const updateArg = calls.update[0] as { data: { dailyXpGoal: number; onboardedAt: Date } };
    expect(updateArg.data.dailyXpGoal).toBe(20);
    expect(updateArg.data.onboardedAt).toBeInstanceOf(Date);
    expect(me.interests).toEqual(['frontend']);
  });
});
```

- [ ] **Step 6: Run it — expect FAIL** (`completeOnboarding` undefined):

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test api --testFile=users.service.spec.ts
```

- [ ] **Step 7: Implement `completeOnboarding`.** Add to `UsersService` (in `users.service.ts`), and import the DTO type at the top:

```ts
  async completeOnboarding(userId: string, dto: CompleteOnboardingDto): Promise<MeResponse> {
    // Resolve selected slugs to ids, restricted to featured categories.
    const cats = dto.interests.length
      ? await this.prisma.category.findMany({
          where: { slug: { in: dto.interests }, featured: true, deletedAt: null },
          select: { id: true },
        })
      : [];

    const user = await this.prisma.$transaction(async (tx) => {
      await tx.userInterest.deleteMany({ where: { userId } });
      if (cats.length) {
        await tx.userInterest.createMany({
          data: cats.map((c) => ({ userId, categoryId: c.id })),
          skipDuplicates: true,
        });
      }
      return tx.user.update({
        where: { id: userId },
        data: {
          dailyXpGoal: dto.dailyXpGoal,
          startingLevel: dto.startingLevel,
          timezone: dto.timezone ?? undefined,
          pushConsentAt: dto.pushConsent ? new Date() : null,
          onboardedAt: new Date(),
        },
        select: ME_FIELDS,
      });
    });
    return toMeResponse(user);
  }
```

Update the DTO import at the top of `users.service.ts`:

```ts
import type { AdminUserListItem, CompleteOnboardingDto, MeResponse, UpdateMeDto } from './users.dto.js';
```

- [ ] **Step 8: Run the service test — expect PASS:**

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test api --testFile=users.service.spec.ts
```

- [ ] **Step 9: Wire the controller.** In `apps/api/src/app/users/users.controller.ts`, add `Post` to the `@nestjs/common` import, add `CompleteOnboardingDto` to the dto import, and add this method to `MeController`:

```ts
  /** First-run onboarding submit — any authenticated user. */
  @Post('onboarding')
  async completeOnboarding(
    @CurrentUser() actor: ApiUser,
    @Body() body: CompleteOnboardingDto,
    @Req() req: Request,
  ): Promise<MeResponse> {
    const updated = await this.users.completeOnboarding(actor.userId, body);
    void this.audit.record(actor, {
      action: 'user.complete_onboarding',
      entity: 'User',
      entityId: actor.userId,
      diff: { dailyXpGoal: body.dailyXpGoal, startingLevel: body.startingLevel },
      ip: req.ip ?? null,
      userAgent: (req.headers['user-agent'] as string) ?? null,
    });
    return updated;
  }
```

- [ ] **Step 10: Verify the api builds + all api tests pass:**

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx build api
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test api
```
Expected: build + tests green.

- [ ] **Step 11: Commit.**

```bash
git add apps/api/src/app/users
git commit -m "feat(api): POST /api/me/onboarding completes activation

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

## Task 4: Category `featured` create field + `?featured=` list filter

**Files:**
- Modify: `apps/api/src/app/categories/categories.dto.ts`
- Modify: `apps/api/src/app/categories/categories.service.ts`
- Modify: `apps/api/src/app/categories/categories.controller.ts`
- Test: `apps/api/src/app/categories/categories.service.spec.ts` (create)

**Interfaces:**
- Produces: `CreateCategoryDto.featured?: boolean`; `CategoriesService.list({ featured })`; `GET /api/categories?featured=true`; `CategoryResponse.featured: boolean`.

- [ ] **Step 1: Write the failing test.** Create `apps/api/src/app/categories/categories.service.spec.ts`:

```ts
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
```

- [ ] **Step 2: Run it — expect FAIL** (`list` doesn't accept `featured`):

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test api --testFile=categories.service.spec.ts
```

- [ ] **Step 3: Add `featured` to the create DTO + response.** In `apps/api/src/app/categories/categories.dto.ts`, add `@IsOptional() @IsBoolean() featured?: boolean;` to `CreateCategoryDto` (import `IsBoolean` if missing), and `featured: boolean;` to `CategoryResponse`. In the `toResponse` mapper add `featured: c.featured,`.

- [ ] **Step 4: Thread `featured` through the service.** In `categories.service.ts`:
  - Add `featured` to the `list` options type and build the where clause:

```ts
  async list(opts: { skip: number; take: number; featured?: boolean }) {
    const where = { deletedAt: null, ...(opts.featured ? { featured: true } : {}) };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.category.findMany({ skip: opts.skip, take: opts.take, where, orderBy: { createdAt: 'desc' } }),
      this.prisma.category.count({ where }),
    ]);
    return { items: items.map(toResponse), total };
  }
```
  - In `create`, persist the flag: add `featured: input.featured ?? false,` to the `data:` object.

- [ ] **Step 5: Add the query param to the controller.** In `categories.controller.ts`, on the list handler add a `featured` query param (mirror the existing `DefaultValuePipe`/pagination style):

```ts
    @Query('featured', new DefaultValuePipe(false), ParseBoolPipe) featured: boolean,
```
and pass `featured` into `this.categories.list({ skip, take, featured })`. Import `ParseBoolPipe` from `@nestjs/common`.

- [ ] **Step 6: Run the test — expect PASS, then build:**

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test api --testFile=categories.service.spec.ts
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx build api
```

- [ ] **Step 7: Commit.**

```bash
git add apps/api/src/app/categories
git commit -m "feat(api): Category.featured create field + ?featured list filter

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

## Task 5: Seed the 8 featured interest topics

**Files:**
- Create: `tools/scripts/seed-interest-topics.mjs`

**Interfaces:**
- Consumes: Task 4's `POST /api/categories` (with `featured`).
- Produces: 8 featured categories with stable slugs: `frontend, backend, mobile, ai-llms, data, devops, security, soft-skills`.

- [ ] **Step 1: Write the seed script** (mirror `tools/scripts/seed-shop.mjs`'s tolerate-409 idempotency):

```js
// Seed the 8 curated featured categories for the onboarding interest picker.
// Idempotent: skips slugs that already exist (409). Requires the API running.
//   node tools/scripts/seed-interest-topics.mjs
const API = process.env.API_URL || 'http://localhost:3000/api';
const ADMIN = 'Bearer dev-token-admin';

async function api(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'content-type': 'application/json', authorization: ADMIN, 'idempotency-key': crypto.randomUUID() },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.text().then((t) => (t ? JSON.parse(t) : null)) };
}

const TOPICS = [
  { slug: 'frontend',    name: 'Frontend',    iconName: 'browsers',  colorToken: 'primary' },
  { slug: 'backend',     name: 'Backend',     iconName: 'server',    colorToken: 'success' },
  { slug: 'mobile',      name: 'Mobile',      iconName: 'phone-portrait', colorToken: 'tertiary' },
  { slug: 'ai-llms',     name: 'AI & LLMs',   iconName: 'sparkles',  colorToken: 'warning' },
  { slug: 'data',        name: 'Data',        iconName: 'bar-chart', colorToken: 'primary' },
  { slug: 'devops',      name: 'DevOps',      iconName: 'git-branch', colorToken: 'medium' },
  { slug: 'security',    name: 'Security',    iconName: 'shield',    colorToken: 'danger' },
  { slug: 'soft-skills', name: 'Soft skills', iconName: 'people',    colorToken: 'tertiary' },
];

async function main() {
  for (const t of TOPICS) {
    const res = await api('POST', '/categories', { ...t, featured: true });
    if (res.status === 201) console.log(`✓ created ${t.slug}`);
    else if (res.status === 409) console.log(`• exists  ${t.slug} (skipped)`);
    else throw new Error(`POST /categories ${t.slug} → ${res.status}: ${JSON.stringify(res.body)}`);
  }
  console.log('Done.');
}
main().catch((e) => { console.error('❌', e.message); process.exit(1); });
```

**Note on icon names:** the `iconName` values must exist in `ICON_NAMES` (`libs/ui-ionic/src/lib/atoms/icon/icon.ts`). Before committing, open that file and swap any name not present for the closest available one (the API does not validate icon names, but the picker renders them).

- [ ] **Step 2: Run it against the running API:**

```bash
node tools/scripts/seed-interest-topics.mjs
```
Expected: 8 lines of `✓ created` (or `• exists` on re-run). Re-run once to confirm idempotency (all `• exists`).

- [ ] **Step 3: Verify the endpoint returns them:**

```bash
curl -s -H "Authorization: Bearer dev-token-student" "http://localhost:3000/api/categories?featured=true" | python3 -c "import json,sys; d=json.load(sys.stdin); print(len(d['items']), 'featured:', [c['slug'] for c in d['items']])"
```
Expected: `8 featured: [...]` containing the 8 slugs.

- [ ] **Step 4: Commit.**

```bash
git add tools/scripts/seed-interest-topics.mjs
git commit -m "chore(seed): 8 featured interest topics for onboarding

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

## Task 6: api-client — types, MeClient.submitOnboarding, CategoriesClient

**Files:**
- Modify: `libs/api-client/src/lib/types.ts`
- Modify: `libs/api-client/src/lib/me.client.ts`
- Create: `libs/api-client/src/lib/categories.client.ts`
- Modify: `libs/api-client/src/index.ts`
- Test: `libs/api-client/src/lib/me.client.spec.ts` (create)

**Interfaces:**
- Produces: `CompleteOnboardingBody`, `CategoryTopic`; extended `MeResponse`; `MeClient.submitOnboarding(body): Promise<MeResponse>`; `CategoriesClient.featured(): Promise<CategoryTopic[]>`.

- [ ] **Step 1: Extend the client types.** In `libs/api-client/src/lib/types.ts`, add to `MeResponse` (mirror the server DTO from Task 2):

```ts
  dailyXpGoal: number | null;
  startingLevel: 'NEW' | 'SOME' | 'EXPERIENCED' | null;
  pushConsentAt: string | null;
  interests: string[];
```

and add the new types:

```ts
export interface CompleteOnboardingBody {
  dailyXpGoal: 10 | 20 | 30 | 50;
  startingLevel: 'NEW' | 'SOME' | 'EXPERIENCED';
  interests: string[];
  timezone?: string;
  pushConsent?: boolean;
}

export interface CategoryTopic {
  id: string;
  slug: string;
  name: string;
  iconName: string | null;
  colorToken: string | null;
}
```

Also extend `UpdateMeBody` with `dailyXpGoal?: number;` (used by the Settings row in Task 13).

- [ ] **Step 2: Write the failing client test.** Create `libs/api-client/src/lib/me.client.spec.ts`:

```ts
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { MeClient } from './me.client.js';
import { provideApiClient } from './provider.js';

describe('MeClient.submitOnboarding', () => {
  it('POSTs the onboarding body to /me/onboarding', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideApiClient({ baseUrl: 'http://x/api' })],
    });
    const client = TestBed.inject(MeClient);
    const http = TestBed.inject(HttpTestingController);
    const promise = client.submitOnboarding({ dailyXpGoal: 20, startingLevel: 'SOME', interests: ['frontend'] });
    const req = http.expectOne('http://x/api/me/onboarding');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ dailyXpGoal: 20, startingLevel: 'SOME', interests: ['frontend'] });
    req.flush({ id: 'u1', interests: ['frontend'] });
    await promise;
    http.verify();
  });
});
```

- [ ] **Step 3: Run it — expect FAIL** (`submitOnboarding` undefined):

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test api-client --testFile=me.client.spec.ts
```

- [ ] **Step 4: Add the method.** In `libs/api-client/src/lib/me.client.ts`, add the import + method:

```ts
import type { CompleteOnboardingBody, MeResponse, UpdateMeBody } from './types.js';
import { withIdempotency } from './idempotency.js';
```
```ts
  /** POST /api/me/onboarding */
  submitOnboarding(body: CompleteOnboardingBody): Promise<MeResponse> {
    return firstValueFrom(
      this.http.post<MeResponse>(`${this.config.baseUrl}/me/onboarding`, body, { context: withIdempotency() }),
    );
  }
```

- [ ] **Step 5: Run the test — expect PASS:**

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test api-client --testFile=me.client.spec.ts
```

- [ ] **Step 6: Create the categories client.** Create `libs/api-client/src/lib/categories.client.ts`:

```ts
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_CLIENT_CONFIG } from './api-config.js';
import type { CategoryTopic } from './types.js';

@Injectable({ providedIn: 'root' })
export class CategoriesClient {
  private readonly http = inject(HttpClient);
  private readonly config = inject(API_CLIENT_CONFIG);

  /** GET /api/categories?featured=true → curated onboarding topics. */
  async featured(): Promise<CategoryTopic[]> {
    const params = new HttpParams().set('featured', 'true');
    const res = await firstValueFrom(
      this.http.get<{ items: CategoryTopic[]; total: number }>(`${this.config.baseUrl}/categories`, { params }),
    );
    return res.items;
  }
}
```

- [ ] **Step 7: Export both in the barrel.** In `libs/api-client/src/index.ts` add:

```ts
export { CategoriesClient } from './lib/categories.client.js';
export type { CompleteOnboardingBody, CategoryTopic } from './lib/types.js';
```

- [ ] **Step 8: Build + test the lib:**

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx build api-client
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test api-client
```

- [ ] **Step 9: Commit.**

```bash
git add libs/api-client
git commit -m "feat(api-client): submitOnboarding + CategoriesClient.featured + types

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

## Task 7: ui-ionic — InterestPicker

**Files:**
- Create: `libs/ui-ionic/src/lib/organisms/interest-picker/interest-picker.ts`, `.scss`, `.stories.ts`, `.spec.ts`
- Modify: `libs/ui-ionic/src/index.ts`

**Interfaces:**
- Produces: `InterestPicker` (`cdf-interest-picker`), `input.required<InterestTopic[]>() topics`, `input<string[]>() selected`, `output<string[]>() selectedChange`; `interface InterestTopic { slug: string; name: string; iconName: string }`.

- [ ] **Step 1: Write the failing logic spec.** Create `interest-picker.spec.ts`:

```ts
import { InterestPicker } from './interest-picker.js';

describe('InterestPicker.toggle', () => {
  it('adds then removes a slug, emitting the new set', () => {
    const c = new InterestPicker();
    const emitted: string[][] = [];
    // @ts-expect-error test access to the output
    c.selectedChange.subscribe((v: string[]) => emitted.push(v));
    c.toggle('frontend');
    c.toggle('ai-llms');
    c.toggle('frontend');
    expect(emitted.at(-1)).toEqual(['ai-llms']);
  });
});
```

- [ ] **Step 2: Run it — expect FAIL** (module missing):

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test ui-ionic --testFile=interest-picker.spec.ts
```

- [ ] **Step 3: Implement the component.** Create `interest-picker.ts`:

```ts
import { Component, ChangeDetectionStrategy, computed, input, output } from '@angular/core';
import { Icon, type IconName } from '../../atoms/icon/icon.js';

export interface InterestTopic {
  slug: string;
  name: string;
  iconName: IconName;
}

@Component({
  selector: 'cdf-interest-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    <div class="cdf-interests" role="group" aria-label="Interest topics">
      @for (t of topics(); track t.slug) {
      <button type="button" class="cdf-interests__chip"
        [class.cdf-interests__chip--on]="isOn()(t.slug)"
        [attr.aria-pressed]="isOn()(t.slug)"
        (click)="toggle(t.slug)">
        <cdf-icon [name]="t.iconName" size="sm" />
        <span>{{ t.name }}</span>
      </button>
      }
    </div>
  `,
  styleUrl: './interest-picker.scss',
})
export class InterestPicker {
  readonly topics = input.required<InterestTopic[]>();
  readonly selected = input<string[]>([]);
  readonly selectedChange = output<string[]>();

  protected readonly isOn = computed(() => {
    const set = new Set(this.selected());
    return (slug: string) => set.has(slug);
  });

  toggle(slug: string): void {
    const set = new Set(this.selected());
    if (set.has(slug)) set.delete(slug);
    else set.add(slug);
    this.selectedChange.emit([...set]);
  }
}
```

- [ ] **Step 4: Create `interest-picker.scss`** (chip layout; use design tokens):

```scss
.cdf-interests {
  display: flex;
  flex-wrap: wrap;
  gap: var(--cdf-space-sm, 8px);
}
.cdf-interests__chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: 999px;
  border: 1px solid var(--cdf-color-border, #e5e7eb);
  background: var(--cdf-color-surface, #fff);
  color: var(--cdf-color-text, #1f2937);
  font-size: 14px;
  cursor: pointer;
}
.cdf-interests__chip--on {
  background: var(--cdf-color-primary, #7c4dff);
  border-color: var(--cdf-color-primary, #7c4dff);
  color: #fff;
}
```

(If a token name above doesn't resolve, check `libs/ui-tokens/src/scss/` and use the real `--cdf-*` name; the fallbacks keep it rendering meanwhile.)

- [ ] **Step 5: Create `interest-picker.stories.ts`:**

```ts
import type { Meta, StoryObj } from '@storybook/angular';
import { InterestPicker, type InterestTopic } from './interest-picker.js';

const TOPICS: InterestTopic[] = [
  { slug: 'frontend', name: 'Frontend', iconName: 'browsers' },
  { slug: 'ai-llms', name: 'AI & LLMs', iconName: 'sparkles' },
  { slug: 'mobile', name: 'Mobile', iconName: 'phone-portrait' },
];

const meta: Meta<InterestPicker> = {
  title: 'Organisms/InterestPicker',
  component: InterestPicker,
  render: (args) => ({ props: args, template: `<cdf-interest-picker [topics]="topics" [selected]="selected" />` }),
};
export default meta;
type Story = StoryObj<InterestPicker>;

export const Default: Story = { args: { topics: TOPICS, selected: [] } };
export const WithSelection: Story = { args: { topics: TOPICS, selected: ['frontend'] } };
```

(Use `iconName` values that exist in `ICON_NAMES`; adjust if needed.)

- [ ] **Step 6: Export in `libs/ui-ionic/src/index.ts`** (Organisms block):

```ts
export { InterestPicker, type InterestTopic } from './lib/organisms/interest-picker/interest-picker.js';
```

- [ ] **Step 7: Run the spec + build — expect PASS:**

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test ui-ionic --testFile=interest-picker.spec.ts
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx build ui-ionic
```

- [ ] **Step 8: Commit.**

```bash
git add libs/ui-ionic/src/lib/organisms/interest-picker libs/ui-ionic/src/index.ts
git commit -m "feat(ui-ionic): InterestPicker onboarding step

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

## Task 8: ui-ionic — SkillLevelStep

**Files:**
- Create: `libs/ui-ionic/src/lib/organisms/skill-level-step/skill-level-step.ts`, `.scss`, `.stories.ts`, `.spec.ts`
- Modify: `libs/ui-ionic/src/index.ts`

**Interfaces:**
- Produces: `SkillLevelStep` (`cdf-skill-level-step`), `input<StartingLevel | null>() value`, `output<StartingLevel>() valueChange`; `type StartingLevel = 'NEW' | 'SOME' | 'EXPERIENCED'`.

- [ ] **Step 1: Write the failing logic spec.** Create `skill-level-step.spec.ts`:

```ts
import { SkillLevelStep, SKILL_LEVELS } from './skill-level-step.js';

describe('SkillLevelStep', () => {
  it('exposes three ordered levels', () => {
    expect(SKILL_LEVELS.map((l) => l.value)).toEqual(['NEW', 'SOME', 'EXPERIENCED']);
  });
  it('emits the chosen level', () => {
    const c = new SkillLevelStep();
    const seen: string[] = [];
    // @ts-expect-error test access
    c.valueChange.subscribe((v: string) => seen.push(v));
    c.choose('SOME');
    expect(seen).toEqual(['SOME']);
  });
});
```

- [ ] **Step 2: Run — expect FAIL:**

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test ui-ionic --testFile=skill-level-step.spec.ts
```

- [ ] **Step 3: Implement `skill-level-step.ts`:**

```ts
import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';
import { Icon, type IconName } from '../../atoms/icon/icon.js';

export type StartingLevel = 'NEW' | 'SOME' | 'EXPERIENCED';

export const SKILL_LEVELS: { value: StartingLevel; label: string; icon: IconName }[] = [
  { value: 'NEW', label: 'New to coding', icon: 'leaf' },
  { value: 'SOME', label: 'Some experience', icon: 'flash' },
  { value: 'EXPERIENCED', label: 'Experienced', icon: 'trophy' },
];

@Component({
  selector: 'cdf-skill-level-step',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    <div class="cdf-levels" role="radiogroup" aria-label="Experience level">
      @for (l of levels; track l.value) {
      <button type="button" class="cdf-levels__opt" role="radio"
        [class.cdf-levels__opt--on]="value() === l.value"
        [attr.aria-checked]="value() === l.value"
        (click)="choose(l.value)">
        <cdf-icon [name]="l.icon" size="md" />
        <span>{{ l.label }}</span>
      </button>
      }
    </div>
  `,
  styleUrl: './skill-level-step.scss',
})
export class SkillLevelStep {
  protected readonly levels = SKILL_LEVELS;
  readonly value = input<StartingLevel | null>(null);
  readonly valueChange = output<StartingLevel>();

  choose(value: StartingLevel): void {
    this.valueChange.emit(value);
  }
}
```

- [ ] **Step 4: Create `skill-level-step.scss`** (stacked cards):

```scss
.cdf-levels { display: flex; flex-direction: column; gap: 10px; }
.cdf-levels__opt {
  display: flex; align-items: center; gap: 12px;
  padding: 14px; border-radius: 14px; cursor: pointer;
  border: 1.5px solid var(--cdf-color-border, #e5e7eb);
  background: var(--cdf-color-surface, #fff);
  color: var(--cdf-color-text, #1f2937); font-size: 15px; text-align: left;
}
.cdf-levels__opt--on {
  border-color: var(--cdf-color-primary, #7c4dff);
  background: var(--cdf-color-primary-50, #f4f1ff);
}
```

- [ ] **Step 5: Create `skill-level-step.stories.ts`:**

```ts
import type { Meta, StoryObj } from '@storybook/angular';
import { SkillLevelStep } from './skill-level-step.js';

const meta: Meta<SkillLevelStep> = {
  title: 'Organisms/SkillLevelStep',
  component: SkillLevelStep,
  render: (args) => ({ props: args, template: `<cdf-skill-level-step [value]="value" />` }),
};
export default meta;
type Story = StoryObj<SkillLevelStep>;

export const Unset: Story = { args: { value: null } };
export const SomeSelected: Story = { args: { value: 'SOME' } };
```

- [ ] **Step 6: Export + test + build + commit:**

```ts
// libs/ui-ionic/src/index.ts (Organisms block)
export { SkillLevelStep, SKILL_LEVELS, type StartingLevel } from './lib/organisms/skill-level-step/skill-level-step.js';
```
```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test ui-ionic --testFile=skill-level-step.spec.ts
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx build ui-ionic
git add libs/ui-ionic/src/lib/organisms/skill-level-step libs/ui-ionic/src/index.ts
git commit -m "feat(ui-ionic): SkillLevelStep onboarding step

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

## Task 9: ui-ionic — DailyGoalStep (with effort translation)

**Files:**
- Create: `libs/ui-ionic/src/lib/organisms/daily-goal-step/daily-goal-step.ts`, `.scss`, `.stories.ts`, `.spec.ts`
- Modify: `libs/ui-ionic/src/index.ts`

**Interfaces:**
- Produces: `DailyGoalStep` (`cdf-daily-goal-step`), `input<number>() value` (default 20), `output<number>() valueChange`; `export const GOAL_TIERS` (each `{ xp, label, effort }`).

- [ ] **Step 1: Write the failing logic spec.** Create `daily-goal-step.spec.ts`:

```ts
import { GOAL_TIERS } from './daily-goal-step.js';

describe('GOAL_TIERS', () => {
  it('translates each XP tier to lesson + time effort (verbatim copy)', () => {
    expect(GOAL_TIERS).toEqual([
      { xp: 10, label: 'Casual', effort: '≈ 1 lesson · ~5 min a day' },
      { xp: 20, label: 'Regular', effort: '≈ 2 lessons · ~10 min a day' },
      { xp: 30, label: 'Serious', effort: '≈ 3 lessons · ~15 min a day' },
      { xp: 50, label: 'Intense', effort: '≈ 5 lessons · ~25 min a day' },
    ]);
  });
});
```

- [ ] **Step 2: Run — expect FAIL:**

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test ui-ionic --testFile=daily-goal-step.spec.ts
```

- [ ] **Step 3: Implement `daily-goal-step.ts`:**

```ts
import { Component, ChangeDetectionStrategy, computed, input, output } from '@angular/core';

export interface GoalTier {
  xp: number;
  label: string;
  effort: string;
}

export const GOAL_TIERS: GoalTier[] = [
  { xp: 10, label: 'Casual', effort: '≈ 1 lesson · ~5 min a day' },
  { xp: 20, label: 'Regular', effort: '≈ 2 lessons · ~10 min a day' },
  { xp: 30, label: 'Serious', effort: '≈ 3 lessons · ~15 min a day' },
  { xp: 50, label: 'Intense', effort: '≈ 5 lessons · ~25 min a day' },
];

@Component({
  selector: 'cdf-daily-goal-step',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="cdf-goal" role="radiogroup" aria-label="Daily goal">
      @for (t of tiers; track t.xp) {
      <button type="button" class="cdf-goal__row" role="radio"
        [class.cdf-goal__row--on]="value() === t.xp"
        [attr.aria-checked]="value() === t.xp"
        (click)="valueChange.emit(t.xp)">
        <span class="cdf-goal__main">
          <span class="cdf-goal__label">{{ t.label }}@if (t.xp === 20) {<span class="cdf-goal__tag">Popular</span>}</span>
          <span class="cdf-goal__effort">{{ t.effort }}</span>
        </span>
        <span class="cdf-goal__xp">{{ t.xp }} XP</span>
      </button>
      }
    </div>
  `,
  styleUrl: './daily-goal-step.scss',
})
export class DailyGoalStep {
  protected readonly tiers = GOAL_TIERS;
  readonly value = input<number>(20);
  readonly valueChange = output<number>();
  protected readonly selectedLabel = computed(
    () => GOAL_TIERS.find((t) => t.xp === this.value())?.label ?? 'Regular',
  );
}
```

- [ ] **Step 4: Create `daily-goal-step.scss`:**

```scss
.cdf-goal { display: flex; flex-direction: column; gap: 10px; }
.cdf-goal__row {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 14px; border-radius: 14px; cursor: pointer; text-align: left;
  border: 1.5px solid var(--cdf-color-border, #e5e7eb);
  background: var(--cdf-color-surface, #fff);
}
.cdf-goal__row--on {
  border-color: var(--cdf-color-primary, #7c4dff);
  background: var(--cdf-color-primary-50, #f4f1ff);
}
.cdf-goal__main { display: flex; flex-direction: column; gap: 2px; }
.cdf-goal__label { font-weight: 600; color: var(--cdf-color-text, #1f2937); }
.cdf-goal__effort { font-size: 12px; color: var(--cdf-color-text-muted, #6b7280); }
.cdf-goal__xp { font-weight: 700; color: var(--cdf-color-primary, #7c4dff); }
.cdf-goal__tag {
  margin-left: 6px; font-size: 10px; padding: 2px 7px; border-radius: 999px;
  background: var(--cdf-color-primary, #7c4dff); color: #fff; vertical-align: middle;
}
```

- [ ] **Step 5: Create `daily-goal-step.stories.ts`:**

```ts
import type { Meta, StoryObj } from '@storybook/angular';
import { DailyGoalStep } from './daily-goal-step.js';

const meta: Meta<DailyGoalStep> = {
  title: 'Organisms/DailyGoalStep',
  component: DailyGoalStep,
  render: (args) => ({ props: args, template: `<cdf-daily-goal-step [value]="value" />` }),
};
export default meta;
type Story = StoryObj<DailyGoalStep>;

export const DefaultRegular: Story = { args: { value: 20 } };
export const Intense: Story = { args: { value: 50 } };
```

- [ ] **Step 6: Export + test + build + commit:**

```ts
// libs/ui-ionic/src/index.ts (Organisms block)
export { DailyGoalStep, GOAL_TIERS, type GoalTier } from './lib/organisms/daily-goal-step/daily-goal-step.js';
```
```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test ui-ionic --testFile=daily-goal-step.spec.ts
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx build ui-ionic
git add libs/ui-ionic/src/lib/organisms/daily-goal-step libs/ui-ionic/src/index.ts
git commit -m "feat(ui-ionic): DailyGoalStep with XP→effort translation

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

## Task 10: ui-ionic — NotificationOptInStep

**Files:**
- Create: `libs/ui-ionic/src/lib/organisms/notification-opt-in-step/notification-opt-in-step.ts`, `.scss`, `.stories.ts`, `.spec.ts`
- Modify: `libs/ui-ionic/src/index.ts`

**Interfaces:**
- Produces: `NotificationOptInStep` (`cdf-notification-opt-in-step`), `output<void>() enabled`, `output<void>() dismissed`. Pure presentational — actual permission handling lives in `OnboardingPage` (Task 12) via `NativePlatformService`.

- [ ] **Step 1: Write the failing logic spec.** Create `notification-opt-in-step.spec.ts`:

```ts
import { NotificationOptInStep } from './notification-opt-in-step.js';

describe('NotificationOptInStep', () => {
  it('emits enabled / dismissed', () => {
    const c = new NotificationOptInStep();
    const log: string[] = [];
    // @ts-expect-error test access
    c.enabled.subscribe(() => log.push('enabled'));
    // @ts-expect-error test access
    c.dismissed.subscribe(() => log.push('dismissed'));
    c.enabled.emit();
    c.dismissed.emit();
    expect(log).toEqual(['enabled', 'dismissed']);
  });
});
```

- [ ] **Step 2: Run — expect FAIL:**

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test ui-ionic --testFile=notification-opt-in-step.spec.ts
```

- [ ] **Step 3: Implement `notification-opt-in-step.ts`:**

```ts
import { Component, ChangeDetectionStrategy, output } from '@angular/core';
import { Icon } from '../../atoms/icon/icon.js';
import { AppButton } from '../../atoms/app-button/app-button.js';

@Component({
  selector: 'cdf-notification-opt-in-step',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, AppButton],
  template: `
    <section class="cdf-notif" aria-label="Reminders">
      <div class="cdf-notif__art"><cdf-icon name="notifications" size="xl" /></div>
      <h2 class="cdf-notif__title">Stay on track</h2>
      <p class="cdf-notif__body">A gentle nudge when you're close to missing your goal or breaking your streak.</p>
      <div class="cdf-notif__actions">
        <cdf-app-button kind="primary" size="lg" (buttonClick)="enabled.emit()">Turn on reminders</cdf-app-button>
        <cdf-app-button kind="link" size="md" (buttonClick)="dismissed.emit()">Maybe later</cdf-app-button>
      </div>
    </section>
  `,
  styleUrl: './notification-opt-in-step.scss',
})
export class NotificationOptInStep {
  readonly enabled = output<void>();
  readonly dismissed = output<void>();
}
```

(Confirm `notifications` exists in `ICON_NAMES`; substitute if not.)

- [ ] **Step 4: Create `notification-opt-in-step.scss`:**

```scss
.cdf-notif { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 8px; padding: 24px 16px; }
.cdf-notif__art { color: var(--cdf-color-primary, #7c4dff); }
.cdf-notif__title { font-size: 22px; margin: 8px 0 0; }
.cdf-notif__body { color: var(--cdf-color-text-muted, #6b7280); max-width: 28ch; }
.cdf-notif__actions { display: flex; flex-direction: column; gap: 4px; width: 100%; margin-top: 16px; }
```

- [ ] **Step 5: Create `notification-opt-in-step.stories.ts`:**

```ts
import type { Meta, StoryObj } from '@storybook/angular';
import { NotificationOptInStep } from './notification-opt-in-step.js';

const meta: Meta<NotificationOptInStep> = {
  title: 'Organisms/NotificationOptInStep',
  component: NotificationOptInStep,
  render: () => ({ template: `<cdf-notification-opt-in-step />` }),
};
export default meta;
type Story = StoryObj<NotificationOptInStep>;
export const Default: Story = {};
```

- [ ] **Step 6: Export + test + build + commit:**

```ts
// libs/ui-ionic/src/index.ts (Organisms block)
export { NotificationOptInStep } from './lib/organisms/notification-opt-in-step/notification-opt-in-step.js';
```
```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test ui-ionic --testFile=notification-opt-in-step.spec.ts
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx build ui-ionic
git add libs/ui-ionic/src/lib/organisms/notification-opt-in-step libs/ui-ionic/src/index.ts
git commit -m "feat(ui-ionic): NotificationOptInStep onboarding step

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

## Task 11: OnboardingStateService + onboardingGuard

**Files:**
- Create: `apps/student/src/app/onboarding/onboarding-state.service.ts` + `.spec.ts`
- Create: `apps/student/src/app/onboarding/onboarding.guard.ts` + `.spec.ts`

**Interfaces:**
- Produces: `OnboardingStateService { ensureLoaded(): Promise<boolean>; markOnboarded(): void; readonly onboarded }`; `onboardingGuard(): CanActivateFn`.

- [ ] **Step 1: Write the failing state-service spec.** Create `onboarding-state.service.spec.ts`:

```ts
import { TestBed } from '@angular/core/testing';
import { MeClient } from '@codify/api-client';
import { OnboardingStateService } from './onboarding-state.service.js';

describe('OnboardingStateService', () => {
  it('reports not-onboarded when /me has null onboardedAt, caches after first load', async () => {
    let calls = 0;
    const meStub = { me: async () => (calls++, { onboardedAt: null }) } as unknown as MeClient;
    TestBed.configureTestingModule({ providers: [{ provide: MeClient, useValue: meStub }] });
    const svc = TestBed.inject(OnboardingStateService);
    expect(await svc.ensureLoaded()).toBe(false);
    expect(await svc.ensureLoaded()).toBe(false);
    expect(calls).toBe(1); // cached
  });

  it('markOnboarded flips the cached state', async () => {
    const meStub = { me: async () => ({ onboardedAt: null }) } as unknown as MeClient;
    TestBed.configureTestingModule({ providers: [{ provide: MeClient, useValue: meStub }] });
    const svc = TestBed.inject(OnboardingStateService);
    await svc.ensureLoaded();
    svc.markOnboarded();
    expect(await svc.ensureLoaded()).toBe(true);
  });
});
```

- [ ] **Step 2: Run — expect FAIL:**

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test student --testFile=onboarding-state.service.spec.ts
```

- [ ] **Step 3: Implement the service.** Create `onboarding-state.service.ts`:

```ts
import { Injectable, inject, signal } from '@angular/core';
import { MeClient } from '@codify/api-client';

/** Caches whether the current user has completed first-run onboarding. */
@Injectable({ providedIn: 'root' })
export class OnboardingStateService {
  private readonly me = inject(MeClient);
  private readonly _onboarded = signal<boolean | null>(null);
  readonly onboarded = this._onboarded.asReadonly();

  /** Loads /me once and caches the result. Fails open (true) so offline users aren't trapped. */
  async ensureLoaded(): Promise<boolean> {
    const cached = this._onboarded();
    if (cached !== null) return cached;
    try {
      const me = await this.me.me();
      this._onboarded.set(me.onboardedAt != null);
    } catch {
      this._onboarded.set(true);
    }
    return this._onboarded() ?? true;
  }

  markOnboarded(): void {
    this._onboarded.set(true);
  }
}
```

- [ ] **Step 4: Run — expect PASS:**

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test student --testFile=onboarding-state.service.spec.ts
```

- [ ] **Step 5: Write the failing guard spec.** Create `onboarding.guard.spec.ts`:

```ts
import { TestBed } from '@angular/core/testing';
import { Router, type UrlTree } from '@angular/router';
import { runInInjectionContext } from '@angular/core';
import { onboardingGuard } from './onboarding.guard.js';
import { OnboardingStateService } from './onboarding-state.service.js';

function run(onboarded: boolean) {
  const stateStub = { ensureLoaded: async () => onboarded } as OnboardingStateService;
  const router = { parseUrl: (u: string) => ({ url: u } as unknown as UrlTree) } as Router;
  TestBed.configureTestingModule({
    providers: [{ provide: OnboardingStateService, useValue: stateStub }, { provide: Router, useValue: router }],
  });
  return runInInjectionContext(TestBed.inject(EnvironmentInjectorRef()), () => onboardingGuard()(null as never, null as never));
}

// helper to grab the env injector
import { EnvironmentInjector } from '@angular/core';
function EnvironmentInjectorRef() { return TestBed.inject(EnvironmentInjector); }

describe('onboardingGuard', () => {
  it('passes when onboarded', async () => {
    expect(await run(true)).toBe(true);
  });
  it('redirects to /onboarding when not onboarded', async () => {
    const res = (await run(false)) as { url: string };
    expect(res.url).toBe('/onboarding');
  });
});
```

- [ ] **Step 6: Run — expect FAIL:**

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test student --testFile=onboarding.guard.spec.ts
```

- [ ] **Step 7: Implement the guard.** Create `onboarding.guard.ts`:

```ts
import { inject } from '@angular/core';
import { Router, type CanActivateFn, type UrlTree } from '@angular/router';
import { OnboardingStateService } from './onboarding-state.service.js';

export function onboardingGuard(): CanActivateFn {
  return async (): Promise<boolean | UrlTree> => {
    const state = inject(OnboardingStateService);
    const router = inject(Router);
    const onboarded = await state.ensureLoaded();
    return onboarded ? true : router.parseUrl('/onboarding');
  };
}
```

- [ ] **Step 8: Run — expect PASS, then commit:**

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test student --testFile=onboarding.guard.spec.ts
git add apps/student/src/app/onboarding
git commit -m "feat(student): onboarding state service + route guard

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

## Task 12: OnboardingPage + route wiring

**Files:**
- Create: `apps/student/src/app/pages/onboarding.page.ts`
- Modify: `apps/student/src/app/app.routes.ts`
- Test: `apps/student/src/app/pages/onboarding.page.spec.ts`

**Interfaces:**
- Consumes: the four ui-ionic steps + `OnboardingCarousel`, `MeClient.submitOnboarding`, `CategoriesClient.featured`, `OnboardingStateService.markOnboarded`, `NativePlatformService.registerForPush`.
- Produces: `OnboardingPage` at route `/onboarding`; `onboardingGuard()` applied to the shell route.

- [ ] **Step 1: Write the failing page spec** (submit path). Create `onboarding.page.spec.ts`:

```ts
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { provideI18n } from '@codify/i18n';
import { provideAuth } from '@codify/auth';
import { provideApiClient, MeClient, CategoriesClient } from '@codify/api-client';
import { OnboardingStateService } from '../onboarding/onboarding-state.service.js';
import { OnboardingPage } from './onboarding.page.js';

describe('OnboardingPage.submit', () => {
  it('posts collected answers, marks onboarded, navigates to /today', async () => {
    const submitted: unknown[] = [];
    const me = { submitOnboarding: async (b: unknown) => (submitted.push(b), { onboardedAt: 'now' }) };
    const cats = { featured: async () => [] };
    const state = { markOnboarded: jest.fn(), ensureLoaded: async () => true };
    TestBed.configureTestingModule({
      imports: [OnboardingPage],
      providers: [
        provideRouter([]), provideHttpClient(), provideIonicAngular(), provideAuth(),
        provideApiClient({ baseUrl: 'http://x/api' }), provideI18n(),
        { provide: MeClient, useValue: me }, { provide: CategoriesClient, useValue: cats },
        { provide: OnboardingStateService, useValue: state },
      ],
    });
    const fixture = TestBed.createComponent(OnboardingPage);
    const page = fixture.componentInstance;
    const router = TestBed.inject(Router);
    const nav = jest.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    await fixture.whenStable();

    page.setInterests(['frontend']);
    page.setLevel('SOME');
    page.setGoal(30);
    await page.submit(false);

    expect(submitted[0]).toMatchObject({ dailyXpGoal: 30, startingLevel: 'SOME', interests: ['frontend'], pushConsent: false });
    expect(state.markOnboarded).toHaveBeenCalled();
    expect(nav).toHaveBeenCalledWith('/today');
  });
});
```

- [ ] **Step 2: Run — expect FAIL:**

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test student --testFile=onboarding.page.spec.ts
```

- [ ] **Step 3: Implement `onboarding.page.ts`:**

```ts
import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular/standalone';
import {
  OnboardingCarousel, type OnboardingSlide,
  InterestPicker, type InterestTopic,
  SkillLevelStep, type StartingLevel,
  DailyGoalStep,
  NotificationOptInStep,
  AppButton,
} from '@codify/ui-ionic';
import { MeClient, CategoriesClient } from '@codify/api-client';
import { OnboardingStateService } from '../onboarding/onboarding-state.service.js';
import { NativePlatformService } from '../native/native-platform.service.js';

type Step = 'intro' | 'interests' | 'level' | 'goal' | 'notif';
const ORDER: Step[] = ['intro', 'interests', 'level', 'goal', 'notif'];

const SLIDES: OnboardingSlide[] = [
  { id: 's1', title: 'Learn by doing', body: 'Short lessons and real exercises, every day.', icon: 'rocket' },
  { id: 's2', title: 'Build a streak', body: 'Keep your daily streak alive and watch it grow.', icon: 'flame' },
  { id: 's3', title: 'Earn rewards', body: 'XP, coins, badges and a weekly league.', icon: 'trophy' },
];

@Component({
  selector: 'cdf-onboarding-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonContent, OnboardingCarousel, InterestPicker, SkillLevelStep,
    DailyGoalStep, NotificationOptInStep, AppButton,
  ],
  template: `
    <ion-content class="cdf-onb">
      <div class="cdf-onb__frame">
        @if (step() !== 'intro') {
        <div class="cdf-onb__prog" aria-hidden="true"><i [style.width.%]="progressPct()"></i></div>
        }

        @switch (step()) {
          @case ('intro') {
            <cdf-onboarding-carousel [slides]="slides" (skipped)="go('interests')" (completed)="go('interests')" />
          }
          @case ('interests') {
            <h2 class="cdf-onb__h">What do you want to learn?</h2>
            <p class="cdf-onb__sub">Pick a few — we'll tailor your recommendations.</p>
            <cdf-interest-picker [topics]="topics()" [selected]="interests()" (selectedChange)="setInterests($event)" />
            <cdf-app-button kind="primary" size="lg" (buttonClick)="go('level')">Continue</cdf-app-button>
          }
          @case ('level') {
            <h2 class="cdf-onb__h">How much experience?</h2>
            <cdf-skill-level-step [value]="level()" (valueChange)="setLevel($event)" />
            <cdf-app-button kind="primary" size="lg" (buttonClick)="go('goal')">Continue</cdf-app-button>
          }
          @case ('goal') {
            <h2 class="cdf-onb__h">Set your daily goal</h2>
            <p class="cdf-onb__sub">Change it anytime in Settings.</p>
            <cdf-daily-goal-step [value]="goal()" (valueChange)="setGoal($event)" />
            <cdf-app-button kind="primary" size="lg" (buttonClick)="go('notif')">Commit</cdf-app-button>
          }
          @case ('notif') {
            <cdf-notification-opt-in-step (enabled)="submit(true)" (dismissed)="submit(false)" />
          }
        }
      </div>
    </ion-content>
  `,
  styleUrl: './onboarding.page.scss',
})
export class OnboardingPage {
  private readonly meClient = inject(MeClient);
  private readonly categories = inject(CategoriesClient);
  private readonly state = inject(OnboardingStateService);
  private readonly native = inject(NativePlatformService);
  private readonly router = inject(Router);

  protected readonly slides = SLIDES;
  protected readonly step = signal<Step>('intro');
  protected readonly topics = signal<InterestTopic[]>([]);
  protected readonly interests = signal<string[]>([]);
  protected readonly level = signal<StartingLevel>('NEW');
  protected readonly goal = signal<number>(20);
  private busy = false;

  constructor() {
    void this.loadTopics();
  }

  private async loadTopics(): Promise<void> {
    try {
      const list = await this.categories.featured();
      this.topics.set(list.map((c) => ({ slug: c.slug, name: c.name, iconName: (c.iconName ?? 'sparkles') as InterestTopic['iconName'] })));
    } catch {
      this.topics.set([]);
    }
  }

  protected progressPct(): number {
    return (ORDER.indexOf(this.step()) / (ORDER.length - 1)) * 100;
  }

  go(step: Step): void { this.step.set(step); }
  setInterests(v: string[]): void { this.interests.set(v); }
  setLevel(v: StartingLevel): void { this.level.set(v); }
  setGoal(v: number): void { this.goal.set(v); }

  async submit(pushConsent: boolean): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      await this.meClient.submitOnboarding({
        dailyXpGoal: this.goal() as 10 | 20 | 30 | 50,
        startingLevel: this.level(),
        interests: this.interests(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        pushConsent,
      });
      this.state.markOnboarded();
      if (pushConsent) await this.native.registerForPush();
      await this.router.navigateByUrl('/today');
    } finally {
      this.busy = false;
    }
  }
}
```

- [ ] **Step 4: Create `onboarding.page.scss`:**

```scss
.cdf-onb { --background: var(--cdf-color-surface-2, #fbfbfd); }
.cdf-onb__frame { max-width: 480px; margin: 0 auto; padding: 24px 18px 32px; display: flex; flex-direction: column; gap: 16px; min-height: 100%; }
.cdf-onb__prog { height: 6px; border-radius: 99px; background: var(--cdf-color-border, #e5e7eb); overflow: hidden; }
.cdf-onb__prog > i { display: block; height: 100%; background: var(--cdf-color-primary, #7c4dff); transition: width .25s ease; }
.cdf-onb__h { font-size: 20px; margin: 4px 0 0; }
.cdf-onb__sub { color: var(--cdf-color-text-muted, #6b7280); margin: 0; }
```

- [ ] **Step 5: Wire the route + guard.** In `apps/student/src/app/app.routes.ts`:
  - Add the import: `import { onboardingGuard } from './onboarding/onboarding.guard';`
  - Add a top-level route (sibling of `welcome`, so it's outside the shell) — note it must still require auth, so guard it with `authGuard()`:

```ts
  {
    path: 'onboarding',
    canActivate: [authGuard()],
    loadComponent: () => import('./pages/onboarding.page').then((m) => m.OnboardingPage),
  },
```
  - On the shell route (`path: ''`), change `canActivate: [authGuard()]` to:

```ts
    canActivate: [authGuard(), onboardingGuard()],
```

- [ ] **Step 6: Run the page test + build:**

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test student --testFile=onboarding.page.spec.ts
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx build student
```
Expected: green. (Confirm the icon names in `SLIDES` exist in `ICON_NAMES`; swap if not.)

- [ ] **Step 7: Commit.**

```bash
git add apps/student/src/app/pages/onboarding.page.ts apps/student/src/app/pages/onboarding.page.scss apps/student/src/app/pages/onboarding.page.spec.ts apps/student/src/app/app.routes.ts
git commit -m "feat(student): onboarding flow page + route gate

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

## Task 13: Editable daily-goal row in Settings (Profile)

**Files:**
- Modify: `apps/student/src/app/pages/profile.page.ts`
- Test: `apps/student/src/app/pages/profile.page.spec.ts` (create if absent)

**Interfaces:**
- Consumes: `MeClient.update({ dailyXpGoal })` (Task 6 extended `UpdateMeBody`), `GOAL_TIERS` from ui-ionic.

- [ ] **Step 1: Write the failing test.** Create/extend `profile.page.spec.ts`:

```ts
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { provideI18n } from '@codify/i18n';
import { provideAuth } from '@codify/auth';
import { provideApiClient, MeClient } from '@codify/api-client';
import { ProfilePage } from './profile.page.js';

describe('ProfilePage daily goal', () => {
  it('persists the chosen goal via MeClient.update', async () => {
    const patches: unknown[] = [];
    const me = { me: async () => ({ dailyXpGoal: 20, interests: [] }), update: async (p: unknown) => (patches.push(p), {}) };
    TestBed.configureTestingModule({
      imports: [ProfilePage],
      providers: [
        provideRouter([]), provideHttpClient(), provideIonicAngular(), provideAuth(),
        provideApiClient({ baseUrl: 'http://x/api' }), provideI18n(),
        { provide: MeClient, useValue: me },
      ],
    });
    const fixture = TestBed.createComponent(ProfilePage);
    await fixture.whenStable();
    fixture.componentInstance.onDailyGoalChange(30);
    expect(patches.at(-1)).toMatchObject({ dailyXpGoal: 30 });
  });
});
```

- [ ] **Step 2: Run — expect FAIL:**

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test student --testFile=profile.page.spec.ts
```

- [ ] **Step 3: Add the goal control.** In `profile.page.ts`:
  - Import the tiers + select option type:

```ts
import { GOAL_TIERS } from '@codify/ui-ionic';
import type { AppSelectOption } from '@codify/ui-ionic';
```
  - Add a signal + options + handler (reuse the existing `persistToApi`/`flashSaved` machinery):

```ts
  protected readonly dailyGoalModel = signal<number>(20);
  protected readonly goalOptions: AppSelectOption<number>[] = GOAL_TIERS.map((t) => ({
    value: t.xp, label: `${t.label} — ${t.xp} XP/day`,
  }));

  onDailyGoalChange(value: number | null): void {
    if (value == null) return;
    this.dailyGoalModel.set(value);
    this.flashSaved('Daily goal updated');
    void this.persistToApi({ dailyXpGoal: value });
  }
```
  - Extend the existing `persistToApi` signature to accept `dailyXpGoal?: number` (it already forwards the patch to `meClient.update`).
  - In the page's initial `/me` load, seed the model: `this.dailyGoalModel.set(me.dailyXpGoal ?? 20);`
  - Add the row to the Account card template (next to the Language `cdf-form-field`):

```html
<cdf-form-field label="Daily goal" style="margin-top: 12px;">
  <cdf-app-select
    [options]="goalOptions"
    [ngModel]="dailyGoalModel()"
    (ngModelChange)="onDailyGoalChange($event)"
  />
</cdf-form-field>
```

- [ ] **Step 4: Run — expect PASS, then build:**

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx test student --testFile=profile.page.spec.ts
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx build student
```

- [ ] **Step 5: Commit.**

```bash
git add apps/student/src/app/pages/profile.page.ts apps/student/src/app/pages/profile.page.spec.ts
git commit -m "feat(student): editable daily-goal row in profile settings

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

## Task 14: Full-suite gate + manual E2E verification

**Files:** none (verification task)

- [ ] **Step 1: Run the full affected test suite:**

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx run-many -t test --projects=api,api-client,ui-ionic,student
```
Expected: all green.

- [ ] **Step 2: Run lint + typecheck on touched projects:**

```bash
NX_IGNORE_UNSUPPORTED_TS_SETUP=true pnpm exec nx run-many -t lint --projects=api,api-client,ui-ionic,student
```
Expected: clean.

- [ ] **Step 3: Manual E2E in the browser (Playwright MCP, 390px).** With `pnpm dev` running and the topic seed applied:
  1. Reset the dev student so onboarding re-fires. Run:
     ```bash
     DATABASE_URL=postgresql://codify:codify@localhost:55432/codify_dev?schema=public pnpm exec prisma db execute --schema=prisma/schema.prisma --stdin <<< "UPDATE \"User\" SET \"onboardedAt\" = NULL WHERE email = 'student@codify.local';"
     ```
  2. Navigate to `http://localhost:4201`, sign in as Student. **Expected:** redirected to `/onboarding`, not `/today`.
  3. Walk the flow: intro → pick 2 interests → pick a level → pick Serious (30 XP) → "Maybe later". **Expected:** lands on `/today`.
  4. Reload `/today`. **Expected:** stays on `/today` (no onboarding re-show).
  5. Open Profile → Account. **Expected:** "Daily goal" shows "Serious — 30 XP/day"; change it to Regular and confirm the "Daily goal updated" flash.
  6. Confirm persistence:
     ```bash
     curl -s -H "Authorization: Bearer dev-token-student" http://localhost:3000/api/me | python3 -c "import json,sys; d=json.load(sys.stdin); print('goal:', d['dailyXpGoal'], 'level:', d['startingLevel'], 'interests:', d['interests'])"
     ```
     Expected: `goal: 20 level: SOME interests: [...]` (reflecting the Profile edit + onboarding picks).

- [ ] **Step 4: Final commit (if any verification fixups were needed) + branch is ready for PR.**

```bash
git status   # should be clean if no fixups
```

---

## Self-review notes

- **Spec coverage:** §4.1 data model → Task 1; §4.2 taxonomy → Tasks 4–5; §4.3 gate → Task 11; §4.4 routes/API → Tasks 3,12; §4.5 components → Tasks 7–10,12; §5 flow → Task 12 (+ steps' copy); §6 mechanics (defaults, idempotency, web/native degrade, timezone) → Tasks 3,12; §6 editing-later → Task 13; §7 testing → every task + Task 14; §8 analytics → **deferred** (see below); §9 dependencies → Task 5 seed.
- **Analytics (§8) intentionally deferred:** the spec marks it "lightweight" and it's not on the critical activation path. It is NOT implemented in this plan to keep scope tight (YAGNI); add it as a fast follow-up if the funnel needs measuring before Phase B. Flagged here so the omission is deliberate, not missed.
- **Type consistency:** `MeResponse` extended identically in api (Task 2) and api-client (Task 6); `StartingLevel`/`startingLevel` values `NEW|SOME|EXPERIENCED` consistent across DTO, component, page; `GOAL_TIERS` single source in ui-ionic, consumed by Task 13.
- **Known soft spots to watch during execution:** (a) icon names in seeds/components must exist in `ICON_NAMES` — every relevant step says to verify; (b) `--cdf-*` token names use fallbacks — confirm against `libs/ui-tokens/src/scss/`; (c) the guard spec uses `runInInjectionContext` — if the harness fights it, simplify by testing the inner async fn with manual `inject` stubs.
