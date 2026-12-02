import { TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
} from '@angular/router';
import { provideI18n } from '@codify/i18n';
import { ConfirmDialogService, ToastService } from '@codify/ui-bootstrap';
import { PET_CATALOG } from '@codify/domain';
import {
  AdminUserReportsClient,
  ProblemDetailsError,
  type AdminUserReportItem,
} from '@codify/api-client';
import { UserReportsPage, reportActions } from './user-reports.page';

const settle = () => new Promise((r) => setTimeout(r, 0));
const pet = PET_CATALOG[0];

const report = (
  over: Partial<AdminUserReportItem> = {},
  target: Partial<AdminUserReportItem['target']> = {},
): AdminUserReportItem => ({
  id: 'r1',
  reason: 'PET_NICKNAME',
  createdAt: '2026-12-01T10:00:00.000Z',
  status: 'OPEN',
  reporter: { id: 'u2', displayName: 'Bia' },
  target: {
    id: 'u1',
    displayName: 'Ana',
    identity: {
      displayName: 'Ana',
      pet: { art: pet.art, stage: 'adult', names: pet.names },
      frame: null,
      background: null,
      color: 'c12',
    },
    currentNickname: 'Rude Name',
    petKey: pet.key,
    rarity: pet.rarity,
    ...target,
  },
  snapshot: { displayName: 'Ana', nickname: 'Rude Name', petKey: pet.key },
  ...over,
});

async function mount(
  items: AdminUserReportItem[],
  opts: { confirm?: boolean; target?: string } = {},
) {
  const client = {
    list: jest
      .fn()
      .mockResolvedValueOnce({ items, nextCursor: null })
      .mockResolvedValue({ items: [], nextCursor: null }),
    resolve: jest
      .fn()
      .mockResolvedValue({ ok: true, resolved: 1, applied: 'clear_nickname' }),
  };
  const confirm = { open: jest.fn().mockResolvedValue(opts.confirm ?? true) };
  const toast = { success: jest.fn(), error: jest.fn(), info: jest.fn() };
  await TestBed.configureTestingModule({
    imports: [UserReportsPage],
    providers: [
      provideRouter([]),
      provideI18n(),
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: {
            queryParamMap: convertToParamMap(
              opts.target ? { target: opts.target } : {},
            ),
          },
        },
      },
      { provide: AdminUserReportsClient, useValue: client },
      { provide: ConfirmDialogService, useValue: confirm },
      { provide: ToastService, useValue: toast },
    ],
  }).compileComponents();
  const fixture = TestBed.createComponent(UserReportsPage);
  fixture.detectChanges();
  await settle();
  fixture.detectChanges();
  const el: HTMLElement = fixture.nativeElement;
  const click = async (sel: string) => {
    (el.querySelector(sel) as HTMLElement).click();
    fixture.detectChanges();
    await settle();
    await settle();
    fixture.detectChanges();
  };
  return { fixture, el, client, confirm, toast, click };
}

describe('UserReportsPage', () => {
  it('queue lists open reports and resolves with the chosen action', async () => {
    const { el, client, confirm, toast, click } = await mount([report()]);
    expect(client.list).toHaveBeenCalledWith({ status: 'OPEN' });
    const row = el.querySelector('[data-report-id="r1"]') as HTMLElement;
    expect(row.textContent).toContain('Pet nickname');
    expect(row.textContent).toContain('Ana');
    expect(row.textContent).toContain('Bia');
    expect(
      row.querySelector('[data-testid="report-snapshot"]')?.textContent,
    ).toContain('Rude Name');
    expect(row.querySelector('cdf-pet-portrait')).not.toBeNull();
    // The action that matches the reason comes first.
    const actions = Array.from(row.querySelectorAll('[data-action]')).map((b) =>
      b.getAttribute('data-action'),
    );
    expect(actions).toEqual([
      'clear_nickname',
      'reset_display_name',
      'dismiss',
    ]);

    await click('[data-action="clear_nickname"] button');
    expect(confirm.open).toHaveBeenCalled();
    expect(client.resolve).toHaveBeenCalledWith('r1', 'clear_nickname', {
      petKey: pet.key,
    });
    expect(toast.success).toHaveBeenCalled();
    // The list is reloaded: the resolved report is gone.
    expect(client.list).toHaveBeenCalledTimes(2);
    expect(el.querySelector('[data-report-id="r1"]')).toBeNull();
  });

  it('offers Clear nickname only when a pet is set, reset first for display names', () => {
    const noPet = report(
      {
        reason: 'DISPLAY_NAME',
        snapshot: { displayName: 'Ana', nickname: null, petKey: null },
      },
      { petKey: null, rarity: null },
    );
    expect(reportActions(noPet)).toEqual(['reset_display_name', 'dismiss']);
    expect(reportActions({ ...report(), reason: 'DISPLAY_NAME' })).toEqual([
      'reset_display_name',
      'clear_nickname',
      'dismiss',
    ]);
    expect(reportActions({ ...report(), reason: 'OTHER' })).toEqual([
      'clear_nickname',
      'reset_display_name',
      'dismiss',
    ]);
  });

  it('a declined confirmation resolves nothing', async () => {
    const { client, click } = await mount([report()], { confirm: false });
    await click('[data-action="dismiss"] button');
    expect(client.resolve).not.toHaveBeenCalled();
  });

  it('?target= asks the API for that user only and shows its page', async () => {
    const { el, client } = await mount([report({ id: 'r2' }, { id: 'u9' })], {
      target: 'u9',
    });
    expect(client.list).toHaveBeenCalledWith({
      status: 'OPEN',
      targetId: 'u9',
    });
    expect(el.querySelector('[data-report-id="r2"]')).not.toBeNull();
    expect(
      el.querySelector('[data-testid="report-target-filter"]'),
    ).not.toBeNull();
  });

  it('a 409 (already closed) says so and reloads the queue', async () => {
    const { el, client, toast, click } = await mount([report()]);
    client.resolve.mockRejectedValueOnce(
      new ProblemDetailsError({
        status: 409,
        title: 'Conflict',
        code: 'reports.closed',
      } as never),
    );
    await click('[data-action="dismiss"] button');
    expect(toast.info).toHaveBeenCalledWith(
      'This report was already closed by someone else.',
    );
    expect(toast.error).not.toHaveBeenCalled();
    expect(client.list).toHaveBeenCalledTimes(2);
    expect(el.querySelector('[data-report-id="r1"]')).toBeNull();
  });
});
