import { TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
} from '@angular/router';
import { of } from 'rxjs';
import { provideI18n } from '@codify/i18n';
import { AuthService } from '@codify/auth';
import { ConfirmDialogService, ToastService } from '@codify/ui-bootstrap';
import { PET_CATALOG } from '@codify/domain';
import {
  AdminOpsClient,
  AdminPetsClient,
  BillingClient,
  CoursesClient,
  EnrollmentsClient,
  ItemsClient,
  PlansClient,
  StaffToolsClient,
  UsersClient,
  type AuditEntry,
} from '@codify/api-client';
import { UserDetailPage } from './user-detail.page';
import { userAuditQuery } from './user-audit-tab.component';
import { petGrantError } from './user-pets-tab.component';

const settle = () => new Promise((r) => setTimeout(r, 0));

const user = (role = 'STUDENT') => ({
  id: 'u1',
  email: 'ana@x.y',
  displayName: 'Ana',
  role,
  locale: 'pt-BR',
  timezone: 'America/Sao_Paulo',
  totalXp: 10,
  coins: 5,
  createdAt: '2026-01-01T00:00:00.000Z',
  lastSeenAt: null,
  onboardedAt: null,
  marketingEmailOptIn: false,
});

const subscription = {
  id: 's1',
  planId: 'p1',
  planName: 'Pro',
  status: 'ACTIVE',
  source: 'ADMIN_GRANT',
  renews: false,
  cancelAtPeriodEnd: false,
  currentPeriodStart: '2026-11-01T00:00:00.000Z',
  currentPeriodEnd: '2026-12-01T00:00:00.000Z',
};

const enrollment = {
  id: 'e1',
  userId: 'u1',
  courseId: 'c1',
  source: 'PROMO',
  accessUntil: null,
  createdAt: '2026-11-01T00:00:00.000Z',
};

const entry = (over: Partial<AuditEntry> = {}): AuditEntry => ({
  id: 'a1',
  createdAt: '2026-11-08T10:00:00.000Z',
  actorId: 'admin1',
  actorName: 'Boss',
  actorEmail: 'boss@x.y',
  actorRole: 'ADMIN',
  action: 'user.role_changed',
  entity: 'User',
  entityId: 'u1',
  diff: { before: { role: 'STUDENT' }, after: { role: 'TEACHER' } },
  ip: '1.2.3.4',
  userAgent: 'jest',
  ...over,
});

async function mount(
  opts: { role?: string; confirm?: boolean; viewer?: string } = {},
) {
  const billing = {
    adminUserSubscriptions: jest
      .fn()
      .mockResolvedValue({ subscriptions: [subscription] }),
    adminCancel: jest
      .fn()
      .mockResolvedValue({ ...subscription, status: 'CANCELED' }),
  };
  const enrollments = {
    forUser: jest.fn().mockResolvedValue([enrollment]),
    revoke: jest.fn().mockResolvedValue(undefined),
  };
  const ops = {
    audit: jest
      .fn()
      .mockResolvedValue({ items: [entry()], nextCursor: 'next-1' }),
  };
  const pets = {
    userPets: jest.fn().mockResolvedValue(petsOverview()),
    clearPetName: jest.fn().mockResolvedValue({ ok: true, cleared: true }),
    grantWallet: jest.fn().mockResolvedValue({
      requested: { invites: 1, treats: 0 },
      granted: { invites: 1, treats: 0 },
      replayed: false,
      wallet: { invites: 3, treats: 1, maxInvites: 3, maxTreats: 3 },
    }),
  };
  const confirm = { open: jest.fn().mockResolvedValue(opts.confirm ?? true) };
  const toast = {
    success: jest.fn(),
    error: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
  };
  await TestBed.configureTestingModule({
    imports: [UserDetailPage],
    providers: [
      provideRouter([]),
      provideI18n(),
      {
        provide: ActivatedRoute,
        useValue: { paramMap: of(convertToParamMap({ id: 'u1' })) },
      },
      {
        provide: UsersClient,
        useValue: {
          detail: jest.fn().mockResolvedValue(user(opts.role)),
        },
      },
      { provide: BillingClient, useValue: billing },
      { provide: EnrollmentsClient, useValue: enrollments },
      {
        provide: PlansClient,
        useValue: { list: jest.fn().mockResolvedValue({ items: [] }) },
      },
      {
        provide: CoursesClient,
        useValue: {
          list: jest.fn().mockResolvedValue({
            items: [{ id: 'c1', title: 'JS', slug: 'js' }],
          }),
        },
      },
      { provide: AdminOpsClient, useValue: ops },
      { provide: AdminPetsClient, useValue: pets },
      { provide: ItemsClient, useValue: { listItems: jest.fn() } },
      { provide: StaffToolsClient, useValue: {} },
      {
        provide: AuthService,
        useValue: {
          role: () => opts.viewer ?? 'ADMIN',
          user: () => ({ id: 'admin1', email: 'boss@x.y' }),
          whenReady: () => Promise.resolve(),
        },
      },
      { provide: ConfirmDialogService, useValue: confirm },
      { provide: ToastService, useValue: toast },
    ],
  }).compileComponents();
  const fixture = TestBed.createComponent(UserDetailPage);
  fixture.detectChanges();
  await settle();
  await settle();
  fixture.detectChanges();
  const el: HTMLElement = fixture.nativeElement;
  const openTab = async (t: string) => {
    (el.querySelector(`#utab-${t}`) as HTMLElement).click();
    fixture.detectChanges();
    await settle();
    fixture.detectChanges();
  };
  const click = async (sel: string) => {
    (el.querySelector(sel) as HTMLElement).click();
    fixture.detectChanges();
    await settle();
    await settle();
    fixture.detectChanges();
  };
  return {
    fixture,
    el,
    billing,
    enrollments,
    ops,
    pets,
    toast,
    confirm,
    openTab,
    click,
  };
}

const [pet0, pet1, pet2] = PET_CATALOG;
const petView = (e: (typeof PET_CATALOG)[number]) => ({
  key: e.key,
  nickname: e === pet0 ? 'Bolt' : null,
  source: 'NEST' as const,
  adoptedAt: '2026-11-20T00:00:00.000Z',
  stage: 'baby' as const,
  xp: 0,
  art: e.art,
  rarity: e.rarity,
  family: e.family,
  names: e.names,
  accessoryItemId: null,
});
const oddsOf = { COMMON: 0.65, UNCOMMON: 0.28, RARE: 0.07, LEGENDARY: 0 };

function petsOverview() {
  return {
    active: petView(pet0),
    owned: [petView(pet0)],
    wallet: { invites: 2, treats: 1, maxInvites: 3, maxTreats: 3 },
    codex: { total: 200, owned: 1, families: [] },
    starter: { eligible: false, used: true },
    openNest: {
      id: 'n1',
      kind: 'invite' as const,
      candidates: [pet1, pet2].map((e) => ({
        key: e.key,
        rarity: e.rarity,
        names: e.names,
        art: e.art,
      })),
      rerollUsed: false,
      odds: oddsOf,
      pity: { count: 2, threshold: 8 },
    },
    mood: 'happy' as const,
    stageXp: { teen: 500, adult: 2000 },
    odds: { invite: oddsOf, treat: oddsOf },
    pityThreshold: 8,
  };
}

describe('UserDetailPage — typed confirmation (SEC-8)', () => {
  it('cancelling a subscription asks for the email typed back', async () => {
    const { openTab, click, confirm, billing } = await mount();
    await openTab('subscriptions');
    await click('[data-subscription="s1"] cdf-button button');
    await click('[data-subscription="s1"] .row-actions cdf-button button');
    expect(confirm.open).toHaveBeenCalledWith(
      expect.objectContaining({
        typeToConfirm: 'ana@x.y',
        confirmKind: 'danger',
      }),
    );
    expect(billing.adminCancel).toHaveBeenCalledWith('s1', {
      mode: 'immediate',
      reason: undefined,
    });
  });

  it('a dismissed confirmation cancels nothing', async () => {
    const { openTab, click, billing } = await mount({ confirm: false });
    await openTab('subscriptions');
    await click('[data-subscription="s1"] cdf-button button');
    await click('[data-subscription="s1"] .row-actions cdf-button button');
    expect(billing.adminCancel).not.toHaveBeenCalled();
  });

  it('revoking an enrollment asks for the email typed back', async () => {
    const { openTab, click, confirm, enrollments, el } = await mount();
    await openTab('enrollments');
    await click('[data-enrollment="e1"] cdf-button button');
    expect(confirm.open).toHaveBeenCalledWith(
      expect.objectContaining({ typeToConfirm: 'ana@x.y' }),
    );
    expect(enrollments.revoke).toHaveBeenCalledWith('e1');
    expect(el.querySelector('[data-enrollment="e1"]')).toBeNull();
  });
});

describe('UserDetailPage — Audit tab (STF-8)', () => {
  it('builds the query for each scope', () => {
    expect(userAuditQuery('u1', 'about')).toEqual({
      entityType: 'User',
      entityId: 'u1',
    });
    expect(userAuditQuery('u1', 'actions')).toEqual({ actorId: 'u1' });
  });

  it('lists entries about a student, with the diff viewer', async () => {
    const { openTab, click, ops, el } = await mount();
    await openTab('audit');
    expect(ops.audit).toHaveBeenCalledWith({
      entityType: 'User',
      entityId: 'u1',
      limit: 25,
    });
    // Students have no "actions by" scope.
    expect(el.querySelector('[data-audit-scope]')).toBeNull();
    expect(
      el.querySelector('[data-testid="user-audit-table"]')?.textContent,
    ).toContain('user.role_changed');
    await click('[data-audit="a1"] cdf-button button');
    const diff = el.querySelector('#udiff-a1')?.textContent ?? '';
    expect(diff).toContain('STUDENT');
    expect(diff).toContain('TEACHER');
  });

  it('staff users also list the actions they made, paged', async () => {
    const { openTab, click, ops, el } = await mount({ role: 'SUPPORT' });
    await openTab('audit');
    ops.audit.mockResolvedValueOnce({
      items: [entry({ id: 'a2', actorId: 'u1', action: 'user.suspended' })],
      nextCursor: null,
    });
    await click('[data-audit-scope="actions"]');
    expect(ops.audit).toHaveBeenLastCalledWith({ actorId: 'u1', limit: 25 });
    expect(
      el.querySelector('[data-testid="user-audit-table"]')?.textContent,
    ).toContain('user.suspended');
  });

  it('a failed load shows an inline error with retry', async () => {
    const { openTab, click, ops, el } = await mount();
    ops.audit.mockRejectedValueOnce(new Error('boom'));
    await openTab('audit');
    expect(el.querySelector('[data-testid="load-error"]')).not.toBeNull();
    await click('[data-testid="load-error"] cdf-button button');
    expect(ops.audit).toHaveBeenCalledTimes(2);
    expect(el.querySelector('[data-testid="user-audit-table"]')).not.toBeNull();
  });
});

describe('UserDetailPage — Pets tab', () => {
  it('validates the grant amounts', () => {
    expect(petGrantError(1, 0)).toBeNull();
    expect(petGrantError('', '2')).toBeNull();
    expect(petGrantError(0, 0)).toBe('admin.pets.user.grantEmpty');
    expect(petGrantError(4, 0)).toBe('admin.pets.user.grantEmpty');
    expect(petGrantError(1.5, 0)).toBe('admin.pets.user.grantEmpty');
  });

  it('is shown to ADMIN only', async () => {
    const admin = await mount();
    expect(admin.el.querySelector('#utab-pets')).not.toBeNull();
    TestBed.resetTestingModule();
    const support = await mount({ viewer: 'SUPPORT' });
    expect(support.el.querySelector('#utab-pets')).toBeNull();
    // Selecting it anyway (openTab) falls back to the profile tab.
    const page = support.fixture.componentInstance as unknown as {
      openTab(t: string): void;
      tab(): string;
    };
    page.openTab('pets');
    support.fixture.detectChanges();
    expect(page.tab()).toBe('profile');
    expect(support.el.querySelector('#upanel-pets')).toBeNull();
    expect(support.pets.userPets).not.toHaveBeenCalled();
  });

  it('shows owned pets, the wallet and the open nest read-only', async () => {
    const { openTab, pets, el } = await mount();
    await openTab('pets');
    await new Promise((r) => setTimeout(r, 0));
    expect(pets.userPets).toHaveBeenCalledWith('u1');
    const owned = el.querySelector('[data-testid="pet-owned"]');
    expect(owned?.querySelectorAll('cdf-pet svg')).toHaveLength(1);
    expect(owned?.textContent).toContain('Bolt');
    expect(owned?.textContent).toContain('Active');
    expect(
      el.querySelector('[data-testid="pet-wallet"]')?.textContent,
    ).toContain('2 of 3');
    const nest = el.querySelector('[data-testid="pet-open-nest"]');
    expect(nest?.querySelectorAll('cdf-pet svg')).toHaveLength(2);
    expect(nest?.textContent).toContain('2 of 8');
  });

  it('"grant invite/treat" confirms, calls the API and updates the wallet', async () => {
    const { openTab, click, pets, confirm, toast, el } = await mount();
    await openTab('pets');
    await click('[data-testid="pet-grant"] button');
    expect(confirm.open).toHaveBeenCalled();
    expect(pets.grantWallet).toHaveBeenCalledWith('u1', {
      invites: 1,
      treats: 0,
    });
    expect(toast.success).toHaveBeenCalledWith(
      'Granted: 1 invite and 0 treats.',
    );
    expect(
      el.querySelector('[data-testid="pet-wallet"]')?.textContent,
    ).toContain('3 of 3');
  });

  it('a capped grant says nothing was granted', async () => {
    const { openTab, click, pets, toast } = await mount();
    pets.grantWallet.mockResolvedValueOnce({
      requested: { invites: 1, treats: 0 },
      granted: { invites: 0, treats: 0 },
      replayed: false,
      wallet: { invites: 3, treats: 3, maxInvites: 3, maxTreats: 3 },
    });
    await openTab('pets');
    await click('[data-testid="pet-grant"] button');
    expect(toast.warn).toHaveBeenCalledWith(
      'The wallet is full: nothing was granted.',
    );
  });
});

describe('UserDetailPage — Pets tab grant warnings', () => {
  it('warns when the cap let through less than asked', async () => {
    const { openTab, click, pets, toast, el } = await mount();
    await openTab('pets');
    (el.querySelector('#pet-grant-treats') as HTMLInputElement).value = '2';
    (el.querySelector('#pet-grant-treats') as HTMLInputElement).dispatchEvent(
      new Event('input'),
    );
    pets.grantWallet.mockResolvedValueOnce({
      requested: { invites: 1, treats: 2 },
      granted: { invites: 1, treats: 1 },
      replayed: false,
      wallet: { invites: 3, treats: 3, maxInvites: 3, maxTreats: 3 },
    });
    await click('[data-testid="pet-grant"] button');
    expect(pets.grantWallet).toHaveBeenCalledWith('u1', {
      invites: 1,
      treats: 2,
    });
    expect(toast.warn).toHaveBeenCalledWith(
      'Wallet cap applied: only 1 invite and 1 treat were granted.',
    );
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('clear nickname on the Pets tab calls DELETE and refreshes', async () => {
    const { openTab, click, pets, confirm, toast, el } = await mount();
    await openTab('pets');
    await new Promise((r) => setTimeout(r, 0));
    // Only the named pet (Bolt) has the button.
    expect(
      el.querySelectorAll('[data-testid="pet-clear-nickname"]'),
    ).toHaveLength(1);
    expect(
      el
        .querySelector('[data-testid="pet-reports-link"]')
        ?.getAttribute('href'),
    ).toBe('/user-reports?target=u1');
    expect(pets.userPets).toHaveBeenCalledTimes(1);
    await click('[data-testid="pet-clear-nickname"] button');
    expect(confirm.open).toHaveBeenCalled();
    expect(pets.clearPetName).toHaveBeenCalledWith('u1', pet0.key);
    expect(pets.userPets).toHaveBeenCalledTimes(2);
    expect(toast.success).toHaveBeenCalled();
  });

  it('a declined confirmation clears no nickname', async () => {
    const { openTab, click, pets } = await mount({ confirm: false });
    await openTab('pets');
    await new Promise((r) => setTimeout(r, 0));
    await click('[data-testid="pet-clear-nickname"] button');
    expect(pets.clearPetName).not.toHaveBeenCalled();
  });

  it('resets the amounts after a grant, but keeps them on a replay', async () => {
    const { openTab, click, pets, fixture, el } = await mount();
    await openTab('pets');
    const treats = () =>
      el.querySelector('#pet-grant-treats') as HTMLInputElement;
    const setTreats = async (v: string) => {
      treats().value = v;
      treats().dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await fixture.whenStable();
    };
    await setTreats('2');
    await click('[data-testid="pet-grant"] button');
    expect(pets.grantWallet).toHaveBeenLastCalledWith('u1', {
      invites: 1,
      treats: 2,
    });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(treats().value).toBe('0');

    await setTreats('2');
    pets.grantWallet.mockResolvedValueOnce({
      requested: { invites: 1, treats: 2 },
      granted: { invites: 0, treats: 0 },
      replayed: true,
      wallet: { invites: 1, treats: 2, maxInvites: 3, maxTreats: 3 },
    });
    await click('[data-testid="pet-grant"] button');
    await fixture.whenStable();
    fixture.detectChanges();
    expect(treats().value).toBe('2');
  });

  it('a replayed request says nothing was granted again', async () => {
    const { openTab, click, pets, toast } = await mount();
    pets.grantWallet.mockResolvedValueOnce({
      requested: { invites: 1, treats: 0 },
      granted: { invites: 0, treats: 0 },
      replayed: true,
      wallet: { invites: 1, treats: 0, maxInvites: 3, maxTreats: 3 },
    });
    await openTab('pets');
    await click('[data-testid="pet-grant"] button');
    expect(toast.info).toHaveBeenCalledWith(
      'This request was already granted; nothing was granted again.',
    );
  });
});
