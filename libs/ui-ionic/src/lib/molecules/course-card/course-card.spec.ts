import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideI18n } from '@codify/i18n';
import { CourseCard, courseTone } from './course-card.js';

function mount(inputs: Record<string, unknown>) {
  const f = TestBed.createComponent(CourseCard);
  f.componentRef.setInput('title', 'React Fundamentals');
  f.componentRef.setInput('lessonCount', 3);
  for (const [k, v] of Object.entries(inputs)) f.componentRef.setInput(k, v);
  f.detectChanges();
  return f.nativeElement as HTMLElement;
}

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [provideZonelessChangeDetection(), provideI18n()],
  });
});

describe('courseTone', () => {
  it('is stable per title and stays within the six tones', () => {
    expect(courseTone('React Fundamentals')).toBe(
      courseTone('React Fundamentals'),
    );
    for (const t of ['', 'A', 'Lógica de Programação', 'DevOps 101'])
      expect([0, 1, 2, 3, 4, 5]).toContain(courseTone(t));
  });
});

describe('CourseCard cover', () => {
  it('draws a cover with the title initial when none is uploaded', () => {
    const el = mount({});
    const art = el.querySelector('[data-testid="course-card-art"]');
    expect(art?.textContent?.trim()).toBe('R');
    expect(art?.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelector('[data-testid="course-card-cover"]')).toBeNull();
  });

  it('shows the uploaded cover instead when there is one', () => {
    const el = mount({ coverUrl: 'https://cdn.example/c.webp' });
    expect(
      el.querySelector('[data-testid="course-card-cover"]'),
    ).not.toBeNull();
    expect(el.querySelector('[data-testid="course-card-art"]')).toBeNull();
  });
});
