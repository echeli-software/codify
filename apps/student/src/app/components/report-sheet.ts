import { Injectable, computed, inject } from '@angular/core';
import { ActionSheetController } from '@ionic/angular/standalone';
import { UserReportsClient, type UserReportReason } from '@codify/api-client';
import { I18nService } from '@codify/i18n';
import { NetworkStatusService } from '../offline/network-status.service.js';
import { AppToastService } from '../platform/app-toast.service.js';
import { TelemetryService } from '../telemetry/telemetry.service.js';

/** The fixed reasons (spec §8): no free text, nothing extra from minors. */
export const REPORT_REASONS: readonly UserReportReason[] = [
  'DISPLAY_NAME',
  'PET_NICKNAME',
  'OTHER',
];

/**
 * "Report" on another learner (public profile overflow, league, friends and
 * request rows; spec §8): an overflow menu (`openOverflow`), then an action
 * sheet with the three reasons, then `POST /users/:id/report` and a neutral
 * confirmation. Online-only: the overflow triggers bind
 * `[disabled]="!reportSheet.enabled()"`.
 */
@Injectable({ providedIn: 'root' })
export class ReportSheet {
  private readonly sheets = inject(ActionSheetController);
  private readonly reports = inject(UserReportsClient);
  private readonly network = inject(NetworkStatusService);
  private readonly toast = inject(AppToastService);
  private readonly telemetry = inject(TelemetryService);
  private readonly i18n = inject(I18nService);

  /** Reporting is possible (online). */
  readonly enabled = computed(() => this.network.online());

  /**
   * The overflow (ellipsis) menu of a public profile or another learner's
   * league, friends or request row: "Report" (disabled offline) and Cancel.
   * "Report" opens the reasons sheet. True when a report was sent.
   */
  async openOverflow(targetId: string, displayName: string): Promise<boolean> {
    const sheet = await this.sheets.create({
      header: displayName,
      buttons: [
        {
          text: this.i18n.t('student.report.action'),
          data: 'report',
          disabled: !this.enabled(),
        },
        { text: this.i18n.t('student.report.cancel'), role: 'cancel' },
      ],
    });
    await sheet.present();
    const { data } = await sheet.onDidDismiss<string>();
    return data === 'report'
      ? this.openReportSheet(targetId, displayName)
      : false;
  }

  /** True when a report was sent. */
  async openReportSheet(
    targetId: string,
    displayName: string,
  ): Promise<boolean> {
    if (!this.enabled()) {
      this.toast.show({ message: 'student.report.offline', kind: 'warning' });
      return false;
    }
    const t = (k: string, p?: Record<string, unknown>) =>
      this.i18n.t(`student.report.${k}`, p);
    const sheet = await this.sheets.create({
      header: t('title', { name: displayName }),
      subHeader: t('subtitle'),
      buttons: [
        ...REPORT_REASONS.map((r) => ({
          text: t(`reasons.${r}`),
          data: r,
        })),
        { text: t('cancel'), role: 'cancel' },
      ],
    });
    await sheet.present();
    const { data, role } = await sheet.onDidDismiss<UserReportReason>();
    if (role === 'cancel' || !data || !REPORT_REASONS.includes(data))
      return false;
    try {
      await this.reports.report(targetId, data);
    } catch (err) {
      this.toast.error(err);
      return false;
    }
    // The reason only: who was reported stays out of analytics.
    this.telemetry.track('user_report_sent', { reason: data });
    this.toast.show({ message: 'student.report.sent', kind: 'success' });
    return true;
  }
}
