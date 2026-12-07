import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActionSheetController } from '@ionic/angular/standalone';
import { ProblemDetailsError, UserReportsClient } from '@codify/api-client';
import { I18nService, provideI18n } from '@codify/i18n';
import { NetworkStatusService } from '../offline/network-status.service';
import {
  AppToastService,
  errorMessageKey,
} from '../platform/app-toast.service';
import { TelemetryService } from '../telemetry/telemetry.service';
import { ReportSheet } from './report-sheet';

function setup(
  opts: {
    online?: boolean;
    pick?: string | null;
    picks?: (string | null)[];
  } = {},
) {
  const online = signal(opts.online ?? true);
  const created: {
    header?: string;
    buttons: { data?: string; text?: string; disabled?: boolean }[];
  }[] = [];
  const picks = opts.picks ? [...opts.picks] : null;
  const sheets = {
    create: jest.fn(async (o: (typeof created)[number]) => {
      created.push(o);
      const pick = picks ? picks.shift() : opts.pick;
      return {
        present: jest.fn().mockResolvedValue(undefined),
        onDidDismiss: jest
          .fn()
          .mockResolvedValue(
            pick === null
              ? { role: 'cancel' }
              : { data: pick ?? 'PET_NICKNAME' },
          ),
      };
    }),
  };
  const reports = { report: jest.fn().mockResolvedValue({ ok: true }) };
  const toast = { show: jest.fn(), error: jest.fn() };
  const telemetry = { track: jest.fn() };
  TestBed.configureTestingModule({
    providers: [
      provideI18n(),
      { provide: ActionSheetController, useValue: sheets },
      { provide: UserReportsClient, useValue: reports },
      { provide: NetworkStatusService, useValue: { online } },
      { provide: AppToastService, useValue: toast },
      { provide: TelemetryService, useValue: telemetry },
    ],
  });
  return {
    svc: TestBed.inject(ReportSheet),
    sheets,
    created,
    reports,
    toast,
    telemetry,
    online,
  };
}

describe('ReportSheet', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('report sends reason only and shows the confirmation; disabled offline', async () => {
    const { svc, sheets, created, reports, toast, telemetry, online } = setup();
    expect(svc.enabled()).toBe(true);
    await expect(svc.openReportSheet('u2', 'Bia')).resolves.toBe(true);
    // Three fixed reasons, then cancel.
    expect(created[0]?.buttons.map((b) => b.data ?? null)).toEqual([
      'DISPLAY_NAME',
      'PET_NICKNAME',
      'OTHER',
      null,
    ]);
    expect(created[0]?.header).toContain('Bia');
    expect(reports.report).toHaveBeenCalledWith('u2', 'PET_NICKNAME');
    // Analytics: the reason, never the target.
    expect(telemetry.track).toHaveBeenCalledWith('user_report_sent', {
      reason: 'PET_NICKNAME',
    });
    expect(JSON.stringify(telemetry.track.mock.calls)).not.toContain('u2');
    expect(toast.show).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'student.report.sent' }),
    );

    online.set(false);
    expect(svc.enabled()).toBe(false);
    sheets.create.mockClear();
    reports.report.mockClear();
    await expect(svc.openReportSheet('u2', 'Bia')).resolves.toBe(false);
    expect(sheets.create).not.toHaveBeenCalled();
    expect(reports.report).not.toHaveBeenCalled();
  });

  it('row overflow menu: "Report" opens the reasons sheet; cancel sends nothing', async () => {
    const { svc, created, reports } = setup({
      picks: ['report', 'PET_NICKNAME'],
    });
    await expect(svc.openOverflow('u2', 'Bia')).resolves.toBe(true);
    expect(created[0]?.header).toBe('Bia');
    expect(created[0]?.buttons.map((b) => b.data ?? null)).toEqual([
      'report',
      null,
    ]);
    expect(created[0]?.buttons[0]).toMatchObject({
      text: TestBed.inject(I18nService).t('student.report.action'),
      disabled: false,
    });
    expect(reports.report).toHaveBeenCalledWith('u2', 'PET_NICKNAME');

    TestBed.resetTestingModule();
    const cancelled = setup({ picks: [null] });
    await expect(cancelled.svc.openOverflow('u2', 'Bia')).resolves.toBe(false);
    expect(cancelled.created).toHaveLength(1);
    expect(cancelled.reports.report).not.toHaveBeenCalled();
  });

  it('cancelling sends nothing', async () => {
    const { svc, reports, telemetry } = setup({ pick: null });
    await expect(svc.openReportSheet('u2', 'Bia')).resolves.toBe(false);
    expect(reports.report).not.toHaveBeenCalled();
    expect(telemetry.track).not.toHaveBeenCalled();
  });

  it('a failed report shows the error, no confirmation', async () => {
    const { svc, reports, toast } = setup();
    reports.report.mockRejectedValueOnce(new Error('boom'));
    await expect(svc.openReportSheet('u2', 'Bia')).resolves.toBe(false);
    expect(toast.error).toHaveBeenCalled();
    expect(toast.show).not.toHaveBeenCalled();
  });

  it('a 429 (daily report limit) shows its own copy, not the generic rate limit', async () => {
    const { svc, reports, toast } = setup();
    const err = new ProblemDetailsError({
      status: 429,
      code: 'reports.rate_limited',
    });
    reports.report.mockRejectedValueOnce(err);
    await expect(svc.openReportSheet('u2', 'Bia')).resolves.toBe(false);
    expect(toast.error).toHaveBeenCalledWith(err);
    expect(toast.show).not.toHaveBeenCalled();
    expect(errorMessageKey(err)).toBe(
      'studentPlatform.errors.reportsRateLimited',
    );
    expect(
      errorMessageKey(
        new ProblemDetailsError({ status: 400, code: 'reports.self' }),
      ),
    ).toBe('studentPlatform.errors.reportsSelf');
    const i18n = TestBed.inject(I18nService);
    for (const locale of ['en-US', 'pt-BR'] as const) {
      await i18n.setLocale(locale);
      for (const key of ['reportsRateLimited', 'reportsSelf']) {
        const text = i18n.t(`studentPlatform.errors.${key}`);
        expect(text).not.toContain('studentPlatform.errors');
        expect(text).not.toBe(i18n.t('studentPlatform.errors.rateLimited'));
      }
    }
  });
});
