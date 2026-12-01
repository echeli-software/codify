import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Stagger } from './stagger.directive.js';

@Component({
  imports: [Stagger],
  template: `<ul cdfStagger>
    @for (n of items(); track n) {
      <li>{{ n }}</li>
    }
  </ul>`,
})
class Host {
  readonly items = signal<number[]>([]);
}

describe('Stagger', () => {
  function setup(n: number) {
    const f = TestBed.createComponent(Host);
    f.componentInstance.items.set(Array.from({ length: n }, (_, i) => i));
    f.detectChanges();
    const ul = f.nativeElement.querySelector('ul') as HTMLElement;
    return { f, ul };
  }
  const idx = (ul: HTMLElement) =>
    Array.from(ul.children).map((c) => (c as HTMLElement).style.getPropertyValue('--cdf-i'));

  it('sets --cdf-i 0..7 and caps at 7 for later children', () => {
    const { ul } = setup(10);
    expect(idx(ul)).toEqual(['0', '1', '2', '3', '4', '5', '6', '7', '7', '7']);
    expect(ul.classList).toContain('cdf-stagger');
  });

  it('does not re-stagger when the list re-renders', () => {
    const { f, ul } = setup(3);
    ul.classList.remove('cdf-stagger'); // as after animationend
    f.componentInstance.items.set([0, 1, 2, 3, 4]);
    f.detectChanges();
    expect(ul.classList).not.toContain('cdf-stagger');
    expect((ul.children[4] as HTMLElement).style.getPropertyValue('--cdf-i')).toBe('');
  });

  it('waits for the first non-empty render', () => {
    const { f, ul } = setup(0);
    expect(ul.classList).not.toContain('cdf-stagger');
    f.componentInstance.items.set([0, 1]);
    f.detectChanges();
    expect(idx(ul)).toEqual(['0', '1']);
  });
});
