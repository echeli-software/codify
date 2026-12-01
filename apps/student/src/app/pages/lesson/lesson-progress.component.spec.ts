import { TestBed } from '@angular/core/testing';
import { provideI18n } from '@codify/i18n';
import { LessonProgress } from './lesson-progress.component';

describe('LessonProgress', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LessonProgress],
      providers: [provideI18n()],
    }).compileComponents();
  });

  function render(value: number) {
    const fixture = TestBed.createComponent(LessonProgress);
    fixture.componentRef.setInput('value', value);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    return {
      fixture,
      bar: el.querySelector('[role=progressbar]') as HTMLElement,
      fill: el.querySelector(
        '[data-testid=lesson-progress-fill]',
      ) as HTMLElement,
    };
  }

  it('renders width = value*100%', () => {
    const { fixture, bar, fill } = render(0.25);
    expect(fill.style.width).toBe('25%');
    expect(bar.getAttribute('aria-valuenow')).toBe('25');
    fixture.componentRef.setInput('value', 2 / 3);
    fixture.detectChanges();
    expect(parseFloat(fill.style.width)).toBeCloseTo(66.667, 2);
    expect(bar.getAttribute('aria-valuenow')).toBe('67');
  });

  it('clamps the value to 0..1', () => {
    expect(render(-1).fill.style.width).toBe('0%');
    expect(render(3).fill.style.width).toBe('100%');
  });

  it('replays the pulse when `pulse` is bumped', () => {
    const { fixture, fill } = render(0.5);
    const animate = jest.fn();
    (fill as unknown as { animate: jest.Mock }).animate = animate;
    fixture.componentRef.setInput('pulse', 1);
    fixture.detectChanges();
    expect(animate).toHaveBeenCalledTimes(1);
    fixture.componentRef.setInput('pulse', 2);
    fixture.detectChanges();
    expect(animate).toHaveBeenCalledTimes(2);
  });
});
