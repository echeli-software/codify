import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { I18nService } from '@codify/i18n';
import { MoneyInput } from './money-input.js';

describe('MoneyInput', () => {
  async function setup() {
    await TestBed.configureTestingModule({
      imports: [MoneyInput],
      providers: [
        {
          provide: I18nService,
          useValue: { currentLocale: signal('en-US') },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(MoneyInput);
    const changes: (number | null)[] = [];
    fixture.componentInstance.registerOnChange((v) => changes.push(v));
    fixture.detectChanges();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const input = el.querySelector('input') as HTMLInputElement;
    const sync = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    return { fixture, input, changes, sync };
  }

  it('keeps the text as typed, key by key, and formats on blur', async () => {
    const { input, changes, sync } = await setup();
    input.dispatchEvent(new Event('focusin', { bubbles: true }));
    for (const text of ['4', '4.', '4.9', '4.99']) {
      input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await sync();
      // Not re-formatted under the caret ("4" must not become "4.00").
      expect(input.value).toBe(text);
    }
    expect(changes.at(-1)).toBe(499);
    input.dispatchEvent(new Event('focusout', { bubbles: true }));
    await sync();
    expect(input.value).toBe('4.99');
  });

  it('shows a written value formatted and reads "39,90" as 3990 cents', async () => {
    const { fixture, input, changes, sync } = await setup();
    fixture.componentInstance.writeValue(2500);
    await sync();
    expect(input.value).toBe('25.00');
    input.dispatchEvent(new Event('focusin', { bubbles: true }));
    input.value = '39,90';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await sync();
    expect(changes.at(-1)).toBe(3990);
    input.dispatchEvent(new Event('focusout', { bubbles: true }));
    await sync();
    expect(input.value).toBe('39.90');
  });
});
