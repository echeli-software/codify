import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DEFAULT_SCENE_PET, type PetStage } from '@codify/avatar-art';
import { provideI18n } from '@codify/i18n';
import { PetGrowthOverlay } from './pet-growth-overlay.js';

@Component({
  imports: [PetGrowthOverlay],
  template: `<cdf-pet-growth-overlay
    [art]="art"
    from="baby"
    [stage]="stage()"
    name="Bolt"
    [reducedMotion]="reduced()"
    (grew)="grew = grew + 1"
    (dismissed)="closed = closed + 1"
  />`,
})
class Host {
  art = DEFAULT_SCENE_PET;
  stage = signal<PetStage>('teen');
  reduced = signal(false);
  closed = 0;
  grew = 0;
}

describe('PetGrowthOverlay', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  function setup(reduced = false) {
    TestBed.configureTestingModule({ providers: [provideI18n()] });
    const f = TestBed.createComponent(Host);
    f.componentInstance.reduced.set(reduced);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const dialog = el.querySelector<HTMLElement>('[role=dialog]')!;
    return {
      f,
      el,
      dialog,
      phase: () => dialog.dataset['phase'],
      scale: () => el.querySelector('.pet-stage')?.getAttribute('transform'),
      tick: (ms: number) => {
        jest.advanceTimersByTime(ms);
        f.detectChanges();
      },
    };
  }

  it('reads the new stage out when it shows', () => {
    const s = setup();
    const live = s.el.querySelector('[aria-live="polite"]');
    expect(live?.textContent?.trim()).toBe('');
    s.tick(1000);
    expect(s.el.querySelector('[aria-live="polite"]')).toBe(live);
    expect(live?.textContent).toContain('Bolt is a teen now!');
  });

  it('shows the old stage, then the new one, then the button, within 3 s', () => {
    const s = setup();
    expect(s.phase()).toBe('before');
    expect(s.scale()).toContain('scale(0.82)');
    s.tick(1000);
    expect(s.phase()).toBe('after');
    expect(s.scale()).toContain('scale(0.91)');
    expect(s.el.querySelector('.grow__flash')).not.toBeNull();
    s.tick(1999);
    expect(s.phase()).toBe('done');
    expect(s.dialog.textContent).toContain('Bolt is a teen now!');
  });

  it('a tap goes straight to the end; Escape closes at any time', () => {
    const s = setup();
    s.dialog.click();
    s.f.detectChanges();
    expect(s.phase()).toBe('done');
    expect(s.f.componentInstance.closed).toBe(0);
    s.dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(s.f.componentInstance.closed).toBe(1);
  });

  it('Enter skips to the end, then closes', () => {
    const s = setup();
    const enter = () =>
      s.dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    enter();
    s.f.detectChanges();
    expect(s.phase()).toBe('done');
    expect(s.f.componentInstance.closed).toBe(0);
    enter();
    expect(s.f.componentInstance.closed).toBe(1);
  });

  it('says when the new stage shows, once, and never if closed before', () => {
    const s = setup();
    s.tick(999);
    expect(s.f.componentInstance.grew).toBe(0);
    s.tick(1);
    s.tick(3000);
    expect(s.f.componentInstance.grew).toBe(1);
  });

  it('ignores a key held down, and keeps Tab inside until the button shows', () => {
    const s = setup();
    const key = (init: KeyboardEventInit) => {
      const ev = new KeyboardEvent('keydown', { ...init, cancelable: true });
      s.dialog.dispatchEvent(ev);
      s.f.detectChanges();
      return ev;
    };
    key({ key: 'Enter', repeat: true });
    expect(s.phase()).toBe('before');
    expect(key({ key: 'Tab' }).defaultPrevented).toBe(true);
    key({ key: 'Enter' });
    expect(key({ key: 'Tab' }).defaultPrevented).toBe(false);
  });

  it('reduced motion: the new stage at once, no flash', () => {
    const s = setup(true);
    expect(s.phase()).toBe('done');
    expect(s.scale()).toContain('scale(0.91)');
    expect(s.el.querySelector('.grow__flash')).toBeNull();
    s.tick(3000);
    expect(s.el.querySelector('.grow__flash')).toBeNull();
  });
});
