import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AppSkeleton } from './app-skeleton.js';

@Component({
  imports: [AppSkeleton],
  template: `@if (loading()) {
    <cdf-app-skeleton />
  } @else {
    <p>content</p>
  }`,
})
class Host {
  readonly loading = signal(true);
}

describe('AppSkeleton', () => {
  it('leaves the DOM immediately when content replaces it (no lingering leave animation holding layout)', () => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    expect(f.nativeElement.querySelector('cdf-app-skeleton')).not.toBeNull();
    f.componentInstance.loading.set(false);
    f.detectChanges();
    expect(f.nativeElement.querySelector('cdf-app-skeleton')).toBeNull();
    expect(f.nativeElement.querySelector('p')).not.toBeNull();
  });
});
