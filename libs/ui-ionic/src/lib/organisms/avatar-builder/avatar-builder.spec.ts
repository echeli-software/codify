import { TestBed } from '@angular/core/testing';
import { I18nService, provideI18n } from '@codify/i18n';
import { SAMPLE_ITEMS } from '../shop-grid/sample-items.js';
import { AvatarBuilder } from './avatar-builder.js';

describe('AvatarBuilder', () => {
  it('builder has no pose picker and shows HELD/BACK tabs', async () => {
    TestBed.configureTestingModule({ providers: [provideI18n()] });
    await TestBed.inject(I18nService).setLocale('en-US');
    const fixture = TestBed.createComponent(AvatarBuilder);
    fixture.componentRef.setInput(
      'items',
      SAMPLE_ITEMS.map((i) => ({ ...i, owned: true })),
    );
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).not.toMatch(/pose/i);
    expect(el.querySelector('[data-testid="pose-picker"]')).toBeNull();

    const tab = (slot: string) =>
      el.querySelector<HTMLElement>(`[role="tab"][data-slot="${slot}"]`);
    expect(tab('HELD')?.textContent).toContain('In hand');
    expect(tab('BACK')?.textContent).toContain('Back');
  });
});
