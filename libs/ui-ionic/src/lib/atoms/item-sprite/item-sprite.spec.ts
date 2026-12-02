import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideI18n } from '@codify/i18n';
import { AvatarRenderer } from '../../molecules/avatar-renderer/avatar-renderer.js';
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

  it('renders emoji and color tokens without an image', () => {
    const emoji = mount({ token: 'emoji:🎩' }).el;
    expect(emoji.querySelector('img')).toBeNull();
    expect(emoji.textContent).toContain('🎩');
    const color = mount({ token: 'color:#ffd700', size: 30 }).el;
    const swatch = color.querySelector<HTMLElement>('.cdf-item-sprite__swatch');
    expect(swatch?.style.background).toContain('rgb(255, 215, 0)');
    expect(swatch?.style.width).toBe('30px');
  });

  it('falls back to the token when the image fails, and retries a new URL', () => {
    const { fixture, el } = mount({
      token: 'emoji:🧢',
      url: 'https://cdn.test/broken.png',
    });
    el.querySelector('img')?.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(el.querySelector('img')).toBeNull();
    expect(el.textContent).toContain('🧢');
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

describe('ItemSprite part: art', () => {
  it('draws a part: token as app art inside the sprite box', () => {
    const { el } = mount({ token: 'part:held.mug', size: 72 });
    const box = el.querySelector<HTMLElement>('.cdf-item-sprite__art');
    expect(box?.style.width).toBe('72px');
    expect(box?.querySelector('svg.cdf-avatar-art')).not.toBeNull();
    expect(el.querySelector('img')).toBeNull();
  });

  it('keeps the placeholder for an unknown part', () => {
    const { el } = mount({ token: 'part:nope' });
    expect(el.querySelector('svg')).toBeNull();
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

describe('AvatarRenderer + SPRITE_URL_RESOLVER', () => {
  it('renders equipped sprite images from the resolved URL', () => {
    TestBed.configureTestingModule({
      providers: [
        provideI18n(),
        {
          provide: SPRITE_URL_RESOLVER,
          useValue: {
            resolve: (url: string) => url.replace('cdn.test', 'local.test'),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(AvatarRenderer);
    fixture.componentRef.setInput('equipped', {
      HAT: {
        spriteAssetId: '01960000-0000-7000-8000-000000000001',
        spriteUrl: 'https://cdn.test/hat.png',
      },
      HELD: { spriteAssetId: 'emoji:☕' }, // emoji: is EMOTE only → skipped
    });
    fixture.detectChanges();
    const imgs = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('svg image'),
    ).map((i) => i.getAttribute('href'));
    expect(imgs).toEqual(['https://local.test/hat.png']);
  });
});

describe('AvatarRenderer SVG composite (Avatar 2.0)', () => {
  function render(inputs: Record<string, unknown>) {
    TestBed.configureTestingModule({ providers: [provideI18n()] });
    const fixture = TestBed.createComponent(AvatarRenderer);
    for (const [k, v] of Object.entries(inputs))
      fixture.componentRef.setInput(k, v);
    fixture.detectChanges();
    return fixture;
  }

  it('draws the Adventurer head from the config (skin, hair colour)', () => {
    const f = render({
      config: {
        v: 2,
        skinColor: '#4a2c1c',
        hair: 'short03',
        hairColor: '#b8432f',
      },
    });
    const html = (f.nativeElement as HTMLElement).innerHTML.toLowerCase();
    expect(html).toContain('viewbox="0 0 762 762"');
    expect(html).toContain('#4a2c1c');
    expect(html).toContain('#b8432f');
  });

  it('draws part items and glows rare ones', () => {
    const f = render({
      equipped: {
        HAT: {
          spriteAssetId: 'part:hat.baseball-cap',
          name: 'Cap',
          rarity: 'LEGENDARY',
        },
      },
    });
    const el = f.nativeElement as HTMLElement;
    const glow = el.querySelectorAll('svg filter');
    expect(glow).toHaveLength(1);
    expect(glow[0].id).toMatch(/^cdf-avr\d+-glow-LEGENDARY$/);
    expect(el.querySelector(`[filter="url(#${glow[0].id})"]`)).not.toBeNull();
  });

  it('two renderers on one page never share ids', () => {
    TestBed.configureTestingModule({ providers: [provideI18n()] });
    const a = TestBed.createComponent(AvatarRenderer);
    const b = TestBed.createComponent(AvatarRenderer);
    a.detectChanges();
    b.detectChanges();
    const ids = (f: typeof a) =>
      Array.from((f.nativeElement as HTMLElement).querySelectorAll('[id]')).map(
        (e) => e.id,
      );
    const shared = ids(a).filter((id) => ids(b).includes(id));
    expect(ids(a).length).toBeGreaterThan(0);
    expect(shared).toEqual([]);
  });

  it('is a plain image when not interactive', () => {
    const f = render({});
    const root = (f.nativeElement as HTMLElement).querySelector('.avatar')!;
    expect(root.getAttribute('role')).toBe('img');
    let clicks = 0;
    f.componentInstance.avatarClick.subscribe(() => clicks++);
    (root as HTMLElement).click();
    expect(clicks).toBe(0);
  });
});
