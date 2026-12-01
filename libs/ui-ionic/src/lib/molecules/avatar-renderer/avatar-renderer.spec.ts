import { TestBed } from '@angular/core/testing';
import { provideI18n } from '@codify/i18n';
import * as avatarArt from '@codify/avatar-art';
import { AvatarRenderer } from './avatar-renderer.js';
import { AvatarReactionService } from './avatar-reaction.service.js';
import { SPRITE_URL_RESOLVER } from '../../atoms/item-sprite/sprite-url-resolver.js';

// Count renderAvatarSvg calls while still rendering for real.
jest.mock('@codify/avatar-art', () => {
  const actual = jest.requireActual('@codify/avatar-art');
  return { ...actual, renderAvatarSvg: jest.fn(actual.renderAvatarSvg) };
});
const renderSpy = avatarArt.renderAvatarSvg as jest.MockedFunction<
  typeof avatarArt.renderAvatarSvg
>;

const ASSET = '01960000-0000-7000-8000-000000000001';

function mount(
  inputs: Record<string, unknown> = {},
  providers: unknown[] = [],
) {
  TestBed.configureTestingModule({
    providers: [provideI18n(), ...(providers as never[])],
  });
  const fixture = TestBed.createComponent(AvatarRenderer);
  for (const [k, v] of Object.entries(inputs))
    fixture.componentRef.setInput(k, v);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const root = el.querySelector('.avatar') as HTMLElement;
  return { fixture, el, root };
}

describe('AvatarRenderer (Avatar 2.0)', () => {
  beforeEach(() => renderSpy.mockClear());
  afterEach(() => {
    jest.useRealTimers();
    document.documentElement.classList.remove('cdf-reduced-motion');
  });

  it('renders renderAvatarSvg output at the requested size', () => {
    const { el, root } = mount({ size: 72 });
    expect(root.style.width).toBe('72px');
    expect(root.style.height).toBe('72px');
    const svg = el.querySelector('svg.cdf-avatar-art');
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute('viewBox')).toBe('0 0 256 256');
    // The DiceBear head is nested inside the composite.
    expect(svg?.querySelector('svg[viewBox="0 0 762 762"]')).not.toBeNull();
    expect(renderSpy).toHaveBeenCalledTimes(1);
  });

  it('garbage config still renders', () => {
    for (const config of [
      null,
      42,
      'x',
      [],
      { v: 1, hair: 9, skinColor: {} },
    ]) {
      TestBed.resetTestingModule();
      const { el } = mount({ config });
      expect(el.querySelector('svg.cdf-avatar-art')).not.toBeNull();
    }
  });

  it('does not recompute svg when inputs are unchanged across change detections', () => {
    const config = { v: 2, hair: 'short03', skinColor: '#4a2c1c' };
    const equipped = { HAT: { spriteAssetId: 'part:hat.baseball-cap' } };
    const { fixture } = mount({ config, equipped });
    for (let i = 0; i < 5; i++) {
      // New but equal objects (what a template literal / mapper produces).
      fixture.componentRef.setInput('config', { ...config });
      fixture.componentRef.setInput('equipped', { ...equipped });
      fixture.detectChanges();
    }
    expect(renderSpy).toHaveBeenCalledTimes(1);
    fixture.componentRef.setInput('config', { ...config, hair: 'long05' });
    fixture.detectChanges();
    expect(renderSpy).toHaveBeenCalledTimes(2);
  });

  it('reaction cheer adds and removes cdf-avatar--cheer; none under reduced motion', () => {
    jest.useFakeTimers();
    const { fixture, root } = mount();
    fixture.componentRef.setInput('reaction', 'cheer');
    fixture.detectChanges();
    expect(root.classList).toContain('cdf-avatar--cheer');
    jest.advanceTimersByTime(400);
    fixture.detectChanges();
    expect(root.classList).not.toContain('cdf-avatar--cheer');

    // wave works too
    fixture.componentRef.setInput('reaction', 'wave');
    fixture.detectChanges();
    expect(root.classList).toContain('cdf-avatar--wave');
    jest.advanceTimersByTime(600);
    fixture.detectChanges();
    expect(root.classList).not.toContain('cdf-avatar--wave');

    // Reduced motion: no reaction class at all.
    document.documentElement.classList.add('cdf-reduced-motion');
    fixture.componentRef.setInput('reaction', 'none');
    fixture.detectChanges();
    fixture.componentRef.setInput('reaction', 'cheer');
    fixture.detectChanges();
    expect(root.classList).not.toContain('cdf-avatar--cheer');
  });

  it('AvatarReactionService.cheer() triggers reaction on mounted renderers', () => {
    jest.useFakeTimers();
    TestBed.configureTestingModule({ providers: [provideI18n()] });
    const a = TestBed.createComponent(AvatarRenderer);
    const b = TestBed.createComponent(AvatarRenderer);
    a.detectChanges();
    b.detectChanges();
    const svc = TestBed.inject(AvatarReactionService);
    svc.cheer();
    expect(svc.reaction()).toBe('cheer');
    a.detectChanges();
    b.detectChanges();
    for (const f of [a, b])
      expect(
        (f.nativeElement as HTMLElement).querySelector('.avatar')?.classList,
      ).toContain('cdf-avatar--cheer');
    jest.advanceTimersByTime(400);
    expect(svc.reaction()).toBe('none');
    a.detectChanges();
    expect(
      (a.nativeElement as HTMLElement).querySelector('.avatar')?.classList,
    ).not.toContain('cdf-avatar--cheer');
    svc.wave();
    expect(svc.reaction()).toBe('wave');
    jest.advanceTimersByTime(600);
    expect(svc.reaction()).toBe('none');
  });

  it('replays a recent cheer once on mount (back on Today after a lesson)', () => {
    jest.useFakeTimers();
    TestBed.configureTestingModule({ providers: [provideI18n()] });
    const svc = TestBed.inject(AvatarReactionService);
    svc.cheer();
    jest.advanceTimersByTime(1500); // the lesson flow had no renderer
    expect(svc.reaction()).toBe('none');
    expect(svc.isCheerRecent()).toBe(true);
    const f = TestBed.createComponent(AvatarRenderer);
    f.detectChanges();
    const root = (f.nativeElement as HTMLElement).querySelector(
      '.avatar',
    ) as HTMLElement;
    expect(root.classList).toContain('cdf-avatar--cheer');
    jest.advanceTimersByTime(400);
    f.detectChanges();
    expect(root.classList).not.toContain('cdf-avatar--cheer');
    // Once: more change detection does not replay it.
    f.detectChanges();
    expect(root.classList).not.toContain('cdf-avatar--cheer');

    // Too late (> 4s after the cheer): nothing.
    jest.advanceTimersByTime(3000);
    const late = TestBed.createComponent(AvatarRenderer);
    late.detectChanges();
    expect(
      (late.nativeElement as HTMLElement).querySelector('.avatar')?.classList,
    ).not.toContain('cdf-avatar--cheer');
  });

  it('does not replay a recent cheer under reduced motion', () => {
    jest.useFakeTimers();
    TestBed.configureTestingModule({ providers: [provideI18n()] });
    TestBed.inject(AvatarReactionService).cheer();
    jest.advanceTimersByTime(1000);
    document.documentElement.classList.add('cdf-reduced-motion');
    const f = TestBed.createComponent(AvatarRenderer);
    f.detectChanges();
    expect(
      (f.nativeElement as HTMLElement).querySelector('.avatar')?.classList,
    ).not.toContain('cdf-avatar--cheer');
  });

  it('a hidden renderer (cached Ionic page) plays the cheer when it comes back into view', () => {
    jest.useFakeTimers();
    const observers: ((e: { isIntersecting: boolean }[]) => void)[] = [];
    const g = globalThis as { IntersectionObserver?: unknown };
    const original = g.IntersectionObserver;
    g.IntersectionObserver = class {
      constructor(cb: (e: { isIntersecting: boolean }[]) => void) {
        observers.push(cb);
      }
      observe(): void {
        /* driven by the test */
      }
      disconnect(): void {
        /* nothing to release */
      }
    };
    try {
      TestBed.configureTestingModule({ providers: [provideI18n()] });
      const f = TestBed.createComponent(AvatarRenderer);
      f.detectChanges();
      const root = (f.nativeElement as HTMLElement).querySelector(
        '.avatar',
      ) as HTMLElement;
      const show = (isIntersecting: boolean) => {
        for (const cb of observers) cb([{ isIntersecting }]);
        f.detectChanges();
      };
      show(true);
      show(false); // the lesson page is pushed over Today
      const svc = TestBed.inject(AvatarReactionService);
      svc.cheer();
      f.detectChanges();
      expect(root.classList).not.toContain('cdf-avatar--cheer');
      jest.advanceTimersByTime(1500);
      show(true); // back on Today
      expect(root.classList).toContain('cdf-avatar--cheer');
      jest.advanceTimersByTime(400);
      f.detectChanges();
      show(false);
      show(true);
      expect(root.classList).not.toContain('cdf-avatar--cheer');
    } finally {
      g.IntersectionObserver = original;
    }
  });

  it('renderer draws cdf-pet with the given art and no emoji', () => {
    const art = { ...avatarArt.DEFAULT_SCENE_PET, c1: '#123456' };
    const { fixture, el } = mount({ size: 100 });
    expect(el.querySelector('cdf-pet')).toBeNull();
    fixture.componentRef.setInput('pet', {
      art,
      stage: 'baby',
      mood: 'sleepy',
    });
    fixture.detectChanges();
    const pet = el.querySelector('.avatar cdf-pet') as HTMLElement;
    expect(pet).not.toBeNull();
    expect(pet.style.width).toBe('30px'); // size * 0.3
    expect(pet.querySelector('svg.cdf-pet-art')?.outerHTML).toContain(
      '#123456',
    );
    // No emoji glyph and no legacy PET slot span.
    expect(el.querySelector('[data-slot="PET"]')).toBeNull();
    expect(el.textContent).not.toMatch(/\p{Extended_Pictographic}/u);
    // Bottom-left, away from the HELD item (lower right of the bust).
    const wrap = el.querySelector('.avatar__pet') as HTMLElement;
    expect(wrap).not.toBeNull();
    expect(wrap.getAttribute('aria-hidden')).toBe('true');

    // Small avatars (Today, 72px) keep a readable pet: 28px.
    fixture.componentRef.setInput('size', 72);
    fixture.detectChanges();
    expect((el.querySelector('cdf-pet') as HTMLElement).style.width).toBe(
      '28px',
    );
    // ... but never more than 40% of a tiny avatar.
    fixture.componentRef.setInput('size', 40);
    fixture.detectChanges();
    expect((el.querySelector('cdf-pet') as HTMLElement).style.width).toBe(
      '16px',
    );
  });

  it('pet hops on cheer and not under reduced motion', () => {
    jest.useFakeTimers();
    const { fixture, el } = mount({
      pet: { art: avatarArt.DEFAULT_SCENE_PET },
    });
    const pet = () => el.querySelector('cdf-pet') as HTMLElement;
    const svc = TestBed.inject(AvatarReactionService);
    svc.cheer();
    fixture.detectChanges();
    expect(pet().classList).toContain('cdf-pet--hop');
    jest.advanceTimersByTime(400);
    fixture.detectChanges();
    expect(pet().classList).not.toContain('cdf-pet--hop');
    // The next cheer retriggers the hop.
    svc.cheer();
    fixture.detectChanges();
    expect(pet().classList).toContain('cdf-pet--hop');
    jest.advanceTimersByTime(400);
    fixture.detectChanges();

    document.documentElement.classList.add('cdf-reduced-motion');
    svc.cheer();
    fixture.detectChanges();
    expect(pet().classList).not.toContain('cdf-pet--hop');
  });

  it('pet hops with the recent-cheer replay on mount', () => {
    jest.useFakeTimers();
    TestBed.configureTestingModule({ providers: [provideI18n()] });
    TestBed.inject(AvatarReactionService).cheer();
    jest.advanceTimersByTime(1500);
    const f = TestBed.createComponent(AvatarRenderer);
    f.componentRef.setInput('pet', { art: avatarArt.DEFAULT_SCENE_PET });
    f.detectChanges();
    f.detectChanges();
    expect(
      (f.nativeElement as HTMLElement).querySelector('cdf-pet')?.classList,
    ).toContain('cdf-pet--hop');
  });

  it('seed is passed to renderAvatarSvg as seedFallback', () => {
    mount({ seed: 'user-42' });
    expect(renderSpy).toHaveBeenLastCalledWith(
      null,
      expect.anything(),
      expect.objectContaining({ seedFallback: 'user-42' }),
    );
  });

  it('animate adds the idle bob class', () => {
    const { root } = mount({ animate: true });
    expect(root.classList).toContain('avatar--animate');
  });

  it('aria-label: wearing {items}, customize when interactive; click output', () => {
    const { fixture, root } = mount({
      equipped: {
        HAT: { spriteAssetId: 'part:hat.baseball-cap', name: 'Cap' },
      },
    });
    expect(root.getAttribute('aria-label')).toBe('Avatar wearing Cap');
    expect(root.getAttribute('role')).toBe('img');
    fixture.componentRef.setInput('interactive', true);
    fixture.detectChanges();
    expect(root.getAttribute('aria-label')).toBe('Customize avatar');
    expect(root.getAttribute('role')).toBe('button');
    let clicks = 0;
    fixture.componentInstance.avatarClick.subscribe(() => clicks++);
    root.click();
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(clicks).toBe(2);
  });

  it('level badge + ring; a color: FRAME tints the ring', () => {
    const { el, root } = mount({
      showLevelRing: true,
      level: 7,
      equipped: { FRAME: { spriteAssetId: 'color:#ffd700' } },
    });
    expect(el.querySelector('.avatar__level')?.textContent?.trim()).toBe('7');
    expect(root.classList).toContain('avatar--ring');
    expect(root.style.getPropertyValue('--ring-color')).toBe('#ffd700');
    // The ring represents the colour frame: no second frame in the art.
    expect(el.querySelector('svg.cdf-avatar-art circle[r="124"]')).toBeNull();
    expect(renderSpy.mock.calls[0][1]['FRAME']).toBeUndefined();
  });

  it('an image FRAME is still drawn inside the art', () => {
    const { el } = mount({
      equipped: {
        FRAME: { spriteAssetId: ASSET, spriteUrl: 'https://cdn.test/f.png' },
      },
    });
    expect(
      el.querySelector('svg.cdf-avatar-art image')?.getAttribute('href'),
    ).toBe('https://cdn.test/f.png');
  });

  it('draws uploaded images from the resolver URL; a failed image re-renders without it', () => {
    const { fixture, el } = mount(
      {
        equipped: {
          HAT: { spriteAssetId: ASSET, spriteUrl: 'https://cdn.test/hat.png' },
        },
      },
      [
        {
          provide: SPRITE_URL_RESOLVER,
          useValue: {
            resolve: (u: string) => u.replace('cdn.test', 'local.test'),
          },
        },
      ],
    );
    const img = el.querySelector('svg image');
    expect(img?.getAttribute('href')).toBe('https://local.test/hat.png');
    // SVG <image> error events don't bubble; the host listens in capture.
    img?.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(el.querySelector('svg image')).toBeNull();
    expect(renderSpy).toHaveBeenCalledTimes(2);
    expect(renderSpy.mock.calls[1][1]['HAT']?.imageUrl).toBeNull();
  });
});
