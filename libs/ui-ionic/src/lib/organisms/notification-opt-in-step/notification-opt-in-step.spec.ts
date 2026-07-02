import { TestBed } from '@angular/core/testing';
import { NotificationOptInStep } from './notification-opt-in-step.js';

describe('NotificationOptInStep', () => {
  it('emits enabled / dismissed', () => {
    TestBed.configureTestingModule({
      imports: [NotificationOptInStep],
    });

    const fixture = TestBed.createComponent(NotificationOptInStep);
    const c = fixture.componentInstance;

    const log: string[] = [];
    c.enabled.subscribe(() => log.push('enabled'));
    c.dismissed.subscribe(() => log.push('dismissed'));

    c.enabled.emit();
    c.dismissed.emit();

    expect(log).toEqual(['enabled', 'dismissed']);
  });
});
