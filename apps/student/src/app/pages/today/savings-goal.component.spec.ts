import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { SavingsGoal } from '@codify/api-client';
import { provideI18n } from '@codify/i18n';
import { SavingsGoalCard } from './savings-goal.component';

const GOAL: SavingsGoal = {
  itemId: 'f',
  name: 'Forest',
  slot: 'BACKGROUND',
  spriteAssetId: 'habitat:forest',
  spriteUrl: null,
  costCoins: 250,
  availableUntil: null,
  returnsYearly: false,
};

function mount(inputs: Record<string, unknown>) {
  TestBed.configureTestingModule({
    imports: [SavingsGoalCard],
    providers: [provideRouter([]), provideI18n()],
  });
  const f = TestBed.createComponent(SavingsGoalCard);
  for (const [k, v] of Object.entries({ coins: 120, ...inputs }))
    f.componentRef.setInput(k, v);
  f.detectChanges();
  const el = f.nativeElement as HTMLElement;
  return { f, el, text: () => el.textContent?.replace(/\s+/g, ' ').trim() };
}

describe('SavingsGoalCard', () => {
  it('shows how far the coins go, then that it can be bought', () => {
    const { f, el, text } = mount({ goal: GOAL });
    expect(text()).toContain('Saving for Forest');
    expect(text()).toContain('120 of 250 coins');
    expect(el.querySelector('a')?.getAttribute('href')).toBe('/shop?item=f');
    f.componentRef.setInput('coins', 250);
    f.detectChanges();
    expect(text()).toContain('You can get it now');
  });

  it('a sale that ends shows its last day, and nothing once it is over', () => {
    const { f, text } = mount({
      goal: { ...GOAL, availableUntil: '2099-01-01T00:00:00.000Z' },
    });
    expect(text()).toContain('Available until Dec 31.');
    // An offline copy from before the sale ended.
    f.componentRef.setInput('goal', {
      ...GOAL,
      availableUntil: '2020-01-01T00:00:00.000Z',
    });
    f.detectChanges();
    expect(text()).toBe('');
  });

  it('a goal out of reach for good is only an offer to pick another', () => {
    const { f, el, text } = mount({ goal: null, gone: true });
    expect(text()).toBe('Pick something new to save for');
    const closed = jest.fn();
    f.componentInstance.dismiss.subscribe(closed);
    el.querySelector('button')?.click();
    expect(closed).toHaveBeenCalled();
  });

  it('is empty without a goal', () => {
    expect(mount({}).text()).toBe('');
  });
});
