import {
  afterEveryRender,
  Directive,
  ElementRef,
  inject,
} from '@angular/core';

/**
 * Staggered list entry. Put on a list container that is created together
 * with its items (inside the `@else` branch that renders them): once the
 * host has element children, each gets `--cdf-i` = min(index, 7) and the host
 * gets `cdf-stagger` (global rule in the app stylesheet applies the
 * `cdf-fade-up` recipe). Runs once; later re-renders never re-stagger.
 */
@Directive({ selector: '[cdfStagger]' })
export class Stagger {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private done = false;

  constructor() {
    afterEveryRender(() => {
      if (this.done) return;
      const kids = Array.from(this.host.children) as HTMLElement[];
      if (kids.length === 0) return;
      this.done = true;
      kids.forEach((el, i) => el.style.setProperty('--cdf-i', String(Math.min(i, 7))));
      this.host.classList.add('cdf-stagger');
      // Drop the class once the last animation finishes so it can't replay
      // when the node is moved/reattached.
      const clear = () => this.host.classList.remove('cdf-stagger');
      this.host.addEventListener('animationend', function onEnd(e) {
        if (e.target === (kids[Math.min(kids.length, 8) - 1] ?? null)) {
          clear();
          (e.currentTarget as HTMLElement).removeEventListener('animationend', onEnd);
        }
      });
    });
  }
}
