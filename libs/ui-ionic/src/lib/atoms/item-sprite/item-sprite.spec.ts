import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ItemSprite } from './item-sprite.js';
import { SPRITE_URL_RESOLVER } from './sprite-url-resolver.js';

function mount(inputs: { token: string; url?: string | null; size?: number }) {
  const fixture = TestBed.createComponent(ItemSprite);
  fixture.componentRef.setInput('token', inputs.token);
  if (inputs.url !== undefined)
    fixture.componentRef.setInput('url', inputs.url);
  if (inputs.size !== undefined)
    fixture.componentRef.setInput('size', inputs.size);
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

describe('ItemSprite', () => {
  it('renders the uploaded image when a spriteUrl is resolved', () => {
    const { el } = mount({
      token: '01960000-0000-7000-8000-000000000001',
      url: 'https://cdn.test/crown.png',
      size: 48,
    });
    const img = el.querySelector('img');
    expect(img?.getAttribute('src')).toBe('https://cdn.test/crown.png');
    expect(img?.getAttribute('width')).toBe('48');
    expect(img?.getAttribute('alt')).toBe('');
    expect(el.getAttribute('aria-hidden')).toBe('true');
  });

  it('renders a color token as a swatch and a retired emoji token as the neutral tint', () => {
    const emoji = mount({ token: 'emoji:🎩', size: 24 }).el;
    expect(emoji.querySelector('img')).toBeNull();
    expect(emoji.textContent?.trim()).toBe('');
    expect(
      emoji.querySelector<HTMLElement>('.cdf-item-sprite__swatch')?.style
        .background,
    ).toContain('rgba(0, 0, 0, 0.1)');
    const color = mount({ token: 'color:#ffd700', size: 30 }).el;
    const swatch = color.querySelector<HTMLElement>('.cdf-item-sprite__swatch');
    expect(swatch?.style.background).toContain('rgb(255, 215, 0)');
    expect(swatch?.style.width).toBe('30px');
  });

  it('falls back to the token when the image fails, and retries a new URL', () => {
    const { fixture, el } = mount({
      token: 'color:#00ff00',
      url: 'https://cdn.test/broken.png',
    });
    el.querySelector('img')?.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(el.querySelector('img')).toBeNull();
    expect(
      el.querySelector<HTMLElement>('.cdf-item-sprite__swatch')?.style
        .background,
    ).toContain('rgb(0, 255, 0)');
    fixture.componentRef.setInput('url', 'https://cdn.test/ok.png');
    fixture.detectChanges();
    expect(el.querySelector('img')?.getAttribute('src')).toBe(
      'https://cdn.test/ok.png',
    );
  });

  it('renders through SPRITE_URL_RESOLVER when provided (reactively)', () => {
    const local = signal<string | null>(null);
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SPRITE_URL_RESOLVER,
          useValue: {
            resolve: (url: string) =>
              url === 'https://cdn.test/crown.png' ? local() : null,
          },
        },
      ],
    });
    const { fixture, el } = mount({
      token: 'emoji:👑',
      url: 'https://cdn.test/crown.png',
    });
    // Not stored yet → the original URL.
    expect(el.querySelector('img')?.getAttribute('src')).toBe(
      'https://cdn.test/crown.png',
    );
    local.set('capacitor://localhost/_capacitor_file_/sprites/crown.png');
    fixture.detectChanges();
    expect(el.querySelector('img')?.getAttribute('src')).toBe(
      'capacitor://localhost/_capacitor_file_/sprites/crown.png',
    );
  });
});

describe('ItemSprite removed part: tokens', () => {
  it('keeps the placeholder for a legacy part: token (no app art)', () => {
    const { el } = mount({ token: 'part:held.mug', size: 72 });
    expect(el.querySelector('svg')).toBeNull();
    expect(el.querySelector('.cdf-item-sprite__art')).toBeNull();
    expect(el.querySelector('.cdf-item-sprite__swatch')).not.toBeNull();
  });
});

describe('ItemSprite petacc: art', () => {
  it('item-sprite renders petacc thumbnail', () => {
    const { el } = mount({ token: 'petacc:laco', size: 64 });
    const box = el.querySelector<HTMLElement>('.cdf-item-sprite__art');
    expect(box?.style.width).toBe('64px');
    expect(box?.querySelector('svg')).not.toBeNull();
    expect(el.querySelector('.cdf-item-sprite__swatch')).toBeNull();
  });

  it('keeps the placeholder for an unknown pet accessory', () => {
    const { el } = mount({ token: 'petacc:bruxa' });
    expect(el.querySelector('svg')).toBeNull();
    expect(el.querySelector('.cdf-item-sprite__swatch')).not.toBeNull();
  });
});

describe('ItemSprite cosmetic art', () => {
  it('item-sprite renders habitat/frame/trick/petacc thumbnails', () => {
    for (const [token, kind] of [
      ['habitat:jungle', 'habitat'],
      ['frame:laurel', 'frame'],
      ['trick:flip', 'trick'],
      ['petacc:chapeu', 'petacc'],
    ] as const) {
      const { el } = mount({ token, size: 56 });
      const box = el.querySelector<HTMLElement>('.cdf-item-sprite__art');
      expect(box?.style.width).toBe('56px');
      expect(box?.querySelector('svg')).not.toBeNull();
      expect(el.querySelector('.cdf-item-sprite__swatch')).toBeNull();
      if (kind !== 'petacc')
        expect(box?.querySelector(`.cdf-cosmetic-art--${kind}`)).not.toBeNull();
    }
  });
});
