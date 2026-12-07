import { provideZonelessChangeDetection, signal } from '@angular/core';
import { DEFAULT_SCENE_PET } from '@codify/avatar-art';
import { TestBed } from '@angular/core/testing';
import { I18nService, provideI18n } from '@codify/i18n';
import { EmptyState } from '../empty-state/empty-state.js';
import { ErrorState } from '../error-state/error-state.js';
import { OfflineState } from '../offline-state/offline-state.js';
import { SPOT_SCENES, type SpotScene } from './scenes.js';
import { SPOT_SCENE_PET, SpotIllustration } from './spot-illustration.js';

describe('SpotIllustration', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), provideI18n()],
    });
    TestBed.inject(I18nService).setLocale('en-US');
  });

  it('renders the pet svg plus the scene prop group for each SpotScene', () => {
    expect(SPOT_SCENES).toHaveLength(11);
    for (const scene of SPOT_SCENES) {
      const f = TestBed.createComponent(SpotIllustration);
      f.componentRef.setInput('scene', scene);
      f.detectChanges();
      const host = f.nativeElement as HTMLElement;
      expect(host.getAttribute('aria-hidden')).toBe('true');
      const root = host.querySelector('svg.cdf-spot__svg');
      expect(root).not.toBeNull();
      expect(root!.querySelector('svg.cdf-pet-art')).not.toBeNull();
      expect(root!.querySelector(`g[data-prop="${scene}"]`)).not.toBeNull();
    }
  });

  it('spot illustration uses SPOT_SCENE_PET when provided', () => {
    const scenePet = signal({ ...DEFAULT_SCENE_PET, c1: '#abcdef' });
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideI18n(),
        { provide: SPOT_SCENE_PET, useValue: scenePet },
      ],
    });
    const f = TestBed.createComponent(SpotIllustration);
    f.componentRef.setInput('scene', 'allDone' satisfies SpotScene);
    f.detectChanges();
    const html = () =>
      (f.nativeElement as HTMLElement).querySelector('svg.cdf-pet-art')
        ?.outerHTML;
    expect(html()).toContain('#abcdef');
    // Follows the active pet as it changes.
    scenePet.set({ ...DEFAULT_SCENE_PET, c1: '#fedcba' });
    f.detectChanges();
    expect(html()).toContain('#fedcba');
    // An explicit [pet] still wins.
    f.componentRef.setInput('pet', { ...DEFAULT_SCENE_PET, c1: '#0a0b0c' });
    f.detectChanges();
    expect(html()).toContain('#0a0b0c');
  });

  it('without SPOT_SCENE_PET the scene draws the default capybara', () => {
    const f = TestBed.createComponent(SpotIllustration);
    f.componentRef.setInput('scene', 'allDone' satisfies SpotScene);
    f.detectChanges();
    expect(
      (f.nativeElement as HTMLElement).querySelector('svg.cdf-pet-art')
        ?.outerHTML,
    ).toContain(DEFAULT_SCENE_PET.c1);
  });

  it('draws the empty scene with the sleepy pet', () => {
    const f = TestBed.createComponent(SpotIllustration);
    f.componentRef.setInput('scene', 'empty' satisfies SpotScene);
    f.detectChanges();
    // Sleepy eyes replace the blinking open eyes.
    expect(f.nativeElement.querySelector('svg.cdf-pet-art .blink')).toBeNull();
  });

  it('empty-state with scene renders the illustration and no cdf-icon', () => {
    const f = TestBed.createComponent(EmptyState);
    f.componentRef.setInput('icon', 'school');
    f.componentRef.setInput('scene', 'empty');
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(
      el.querySelector('cdf-spot-illustration[data-scene="empty"]'),
    ).not.toBeNull();
    expect(el.querySelector('cdf-icon')).toBeNull();
  });

  it('empty-state without scene keeps the icon', () => {
    const f = TestBed.createComponent(EmptyState);
    f.componentRef.setInput('icon', 'school');
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('cdf-icon')).not.toBeNull();
    expect(el.querySelector('cdf-spot-illustration')).toBeNull();
  });

  it('error-state and offline-state with scene swap the icon for the illustration', () => {
    const e = TestBed.createComponent(ErrorState);
    e.componentRef.setInput('scene', 'error');
    e.detectChanges();
    const o = TestBed.createComponent(OfflineState);
    o.componentRef.setInput('scene', 'offline');
    o.detectChanges();
    for (const [el, scene] of [
      [e.nativeElement as HTMLElement, 'error'],
      [o.nativeElement as HTMLElement, 'offline'],
    ] as const) {
      expect(
        el.querySelector(`cdf-spot-illustration[data-scene="${scene}"]`),
      ).not.toBeNull();
      // Only the retry button's small icon remains; the xl state icon is gone.
      expect(el.querySelector('.cdf-state__icon')).toBeNull();
    }
  });
});
