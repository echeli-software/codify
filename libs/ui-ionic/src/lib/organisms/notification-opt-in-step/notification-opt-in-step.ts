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
