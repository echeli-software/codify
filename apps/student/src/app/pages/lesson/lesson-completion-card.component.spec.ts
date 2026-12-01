import { TestBed } from '@angular/core/testing';
import { provideI18n } from '@codify/i18n';
import { LessonCompletionCard } from './lesson-completion-card.component';

describe('LessonCompletionCard', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LessonCompletionCard],
      providers: [provideI18n()],
    }).compileComponents();
  });

  function render(inputs: Record<string, unknown>) {
    const fixture = TestBed.createComponent(LessonCompletionCard);
    for (const [k, v] of Object.entries(inputs)) {
      fixture.componentRef.setInput(k, v);
    }
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('completion card shows allDone illustration and score ring at scorePct', () => {
    const el = render({ xp: 20, coins: 5, scorePct: 80 });
    expect(
      el.querySelector('cdf-spot-illustration')?.getAttribute('data-scene'),
    ).toBe('allDone');
    const arc = el.querySelector('[data-testid=score-ring]') as SVGElement;
    const c = Number(arc.getAttribute('stroke-dasharray'));
    expect(Number(arc.getAttribute('stroke-dashoffset'))).toBeCloseTo(
      c * 0.2,
      5,
    );
    expect(el.querySelector('.lcc__pct')?.textContent?.trim()).toBe('80%');
  });

  it('has no ring for reading lessons', () => {
    const el = render({ xp: 10, coins: 0 });
    expect(el.querySelector('[data-testid=score-ring]')).toBeNull();
  });
});
