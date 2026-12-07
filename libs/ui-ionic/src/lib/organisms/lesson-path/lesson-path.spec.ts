import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideI18n } from '@codify/i18n';
import {
  LessonPath,
  lessonPathOffset,
  type LessonPathNode,
} from './lesson-path.js';

const NODES: LessonPathNode[] = [
  {
    id: 'a',
    title: 'Values',
    type: 'reading',
    status: 'completed',
    isFree: true,
  },
  {
    id: 'b',
    title: 'Variables',
    type: 'quiz',
    status: 'current',
    isFree: true,
  },
  {
    id: 'c',
    title: 'Loops',
    type: 'exercise',
    status: 'available',
    badge: 'saved',
  },
  { id: 'd', title: 'Capstone', type: 'capstone', status: 'premium' },
];

function mount(inputs: Record<string, unknown> = {}) {
  const f = TestBed.createComponent(LessonPath);
  f.componentRef.setInput('nodes', NODES);
  for (const [k, v] of Object.entries(inputs)) f.componentRef.setInput(k, v);
  f.detectChanges();
  return f;
}

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [provideZonelessChangeDetection(), provideI18n()],
  });
});

describe('lessonPathOffset', () => {
  it('swings left and right around the centre line, repeating every 6', () => {
    const one = [0, 1, 2, 3, 4, 5].map(lessonPathOffset);
    expect(one[0]).toBe(0);
    expect(one[1]).toBeGreaterThan(0);
    expect(one[4]).toBeLessThan(0);
    expect(one[3]).toBe(0);
    expect([6, 7, 8, 9, 10, 11].map(lessonPathOffset)).toEqual(one);
  });
});

describe('LessonPath', () => {
  it('renders one row per lesson with its state attributes', () => {
    const el = mount().nativeElement as HTMLElement;
    const rows = Array.from(el.querySelectorAll('li'));
    expect(rows.map((r) => r.getAttribute('data-lesson-id'))).toEqual([
      'a',
      'b',
      'c',
      'd',
    ]);
    expect(rows.map((r) => r.getAttribute('data-status'))).toEqual([
      'completed',
      'current',
      'available',
      'premium',
    ]);
    expect(rows[0]!.getAttribute('data-lesson-completed')).toBe('true');
    expect(rows[0]!.getAttribute('data-lesson-free')).toBe('true');
    expect(rows[3]!.getAttribute('data-lesson-locked')).toBe('true');
    expect(rows[2]!.getAttribute('data-lesson-locked')).toBe('false');
  });

  it('marks the current step and the selected node', () => {
    const el = mount({ selectedId: 'c' }).nativeElement as HTMLElement;
    const btn = (id: string) =>
      el.querySelector(`[data-lesson-id="${id}"] button`)!;
    expect(btn('b').getAttribute('aria-current')).toBe('step');
    expect(btn('a').getAttribute('aria-current')).toBeNull();
    expect(btn('c').getAttribute('aria-pressed')).toBe('true');
    expect(btn('b').getAttribute('aria-pressed')).toBe('false');
  });

  it('colours a connector only up to the current lesson', () => {
    const el = mount().nativeElement as HTMLElement;
    const segs = Array.from(el.querySelectorAll('path'));
    expect(segs).toHaveLength(NODES.length - 1);
    expect(
      segs.map((s) => s.classList.contains('cdf-lesson-path__segment--done')),
    ).toEqual([true, false, false]);
  });

  it('shows a corner badge for saved lessons', () => {
    const el = mount().nativeElement as HTMLElement;
    expect(
      el.querySelector('[data-lesson-id="c"] .cdf-lesson-path__badge'),
    ).not.toBeNull();
    expect(
      el.querySelector('[data-lesson-id="a"] .cdf-lesson-path__badge'),
    ).toBeNull();
  });

  it('emits the picked lesson id', () => {
    const f = mount();
    const picked: string[] = [];
    f.componentInstance.picked.subscribe((id) => picked.push(id));
    (f.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('[data-lesson-id="d"] button')!
      .click();
    expect(picked).toEqual(['d']);
  });

  it('shows the pet only beside the current lesson', () => {
    const el = mount({
      mascot: {
        displayName: 'Maria',
        pet: null,
        frame: null,
        background: null,
        color: 'c08',
      },
    }).nativeElement as HTMLElement;
    const pets = el.querySelectorAll('cdf-pet-portrait');
    expect(pets).toHaveLength(1);
    expect(pets[0]!.closest('li')!.getAttribute('data-lesson-id')).toBe('b');
  });
});
