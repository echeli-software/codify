import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StreakChip } from './streak-chip.js';

import { I18nService, provideI18n } from '@codify/i18n';

describe('StreakChip pop', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), provideI18n()],
    });
    TestBed.inject(I18nService).setLocale('en-US');
  });

  it('adds cdf-pop for one animation when value changes, not on first render', () => {
    const f = TestBed.createComponent(StreakChip);
    f.componentRef.setInput('days', 3);
    f.detectChanges();
    const chip = () => f.nativeElement.querySelector('.cdf-streak') as HTMLElement;
    expect(chip().classList).not.toContain('cdf-pop');

    f.componentRef.setInput('days', 4);
    f.detectChanges();
    expect(chip().classList).toContain('cdf-pop');

    chip().dispatchEvent(new Event('animationend'));
    f.detectChanges();
    expect(chip().classList).not.toContain('cdf-pop');
  });
});
