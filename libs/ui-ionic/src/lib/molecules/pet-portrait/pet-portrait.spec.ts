import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { I18nService, provideI18n } from '@codify/i18n';
import { By } from '@angular/platform-browser';
import { PetComponent, headCropViewBox, type PetArt } from '@codify/avatar-art';
import { HABITAT_SWATCH, IDENTITY_COLORS } from '@codify/domain';
import {
  PET_CHEER_REPLAY_MS,
  PET_VOICE,
  PetReactionService,
} from './pet-reaction.service.js';
import { SPRITE_URL_RESOLVER } from '../../atoms/item-sprite/sprite-url-resolver.js';
import {
  PetPortrait,
  type PortraitIdentity,
  type PetPortraitVariant,
} from './pet-portrait.js';

const ART: PetArt = {
  kind: 'species',
  species: 'gato',
  c1: '#ffb347',
  c2: '#e07b1a',
  material: 'none',
  rarePart: 'none',
  accessory: 'none',
};

function identity(over: Partial<PortraitIdentity> = {}): PortraitIdentity {
  return {
    displayName: 'Maria Souza',
    pet: { art: ART, stage: 'adult' },
    frame: null,
    background: null,
    color: 'c08',
    ...over,
  };
}

function mount(
  id: PortraitIdentity,
  inputs: {
    variant?: PetPortraitVariant;
    decorative?: boolean;
    own?: boolean;
    size?: number;
  } = {},
) {
  const f = TestBed.createComponent(PetPortrait);
  f.componentRef.setInput('identity', id);
  for (const [k, v] of Object.entries(inputs)) f.componentRef.setInput(k, v);
  f.detectChanges();
  return f.nativeElement as HTMLElement;
}

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [provideZonelessChangeDetection(), provideI18n()],
  });
});

describe('PetPortrait', () => {
  let warn: jest.SpyInstance;
  beforeEach(() => {
    warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => warn.mockRestore());

  it('badge draws the head crop on the habitat swatch with the frame ring and no animation class', () => {
    const el = mount(
      identity({
        background: { spriteAssetId: 'habitat:jungle' },
        frame: { spriteAssetId: 'frame:leaves' },
      }),
      { variant: 'badge', own: true },
    );
    const svg = el.querySelector('.cdf-pet-portrait__pet svg');
    expect(svg?.getAttribute('viewBox')).toBe(headCropViewBox(ART, 'adult'));
    const disc = el.querySelector<HTMLElement>('.cdf-pet-portrait__disc')!;
    expect(disc.style.background).toBe('rgb(63, 158, 77)');
    expect(HABITAT_SWATCH.jungle).toBe('#3f9e4d');
    expect(el.querySelector('.cdf-pet-portrait__ring')).not.toBeNull();
    expect(el.querySelector('cdf-pet')).toBeNull();
    expect(el.dataset['variant']).toBe('badge');
    expect(el.style.width).toBe('32px');
  });

  it('badge disc uses the color: value, else the identity colour', () => {
    const c = mount(
      identity({ background: { spriteAssetId: 'color:#112233' } }),
      {
        variant: 'badge',
      },
    );
    expect(
      c.querySelector<HTMLElement>('.cdf-pet-portrait__disc')!.style.background,
    ).toBe('rgb(17, 34, 51)');
    const d = mount(identity(), { variant: 'badge' });
    expect(
      d.querySelector<HTMLElement>('.cdf-pet-portrait__disc')!.style.background,
    ).toBe('rgb(74, 112, 236)');
    expect(IDENTITY_COLORS.c08).toBe('#4a70ec');
  });

  it('card draws the full pet over the habitat and frame; own gates the idle animation', () => {
    const id = identity({
      background: { spriteAssetId: 'habitat:sky' },
      frame: { spriteAssetId: 'frame:stars' },
    });
    const el = mount(id, { variant: 'card', own: true });
    expect(el.style.width).toBe('80px');
    expect(el.querySelector('.cdf-pet-portrait__bg svg')).not.toBeNull();
    expect(el.querySelector('.cdf-pet-portrait__frame svg')).not.toBeNull();
    expect(el.querySelector('cdf-pet')).not.toBeNull();
    expect(el.querySelector('cdf-pet.cdf-pet--still')).toBeNull();
    const other = mount(id, { variant: 'card' });
    expect(other.querySelector('cdf-pet.cdf-pet--still')).not.toBeNull();
    expect(mount(id, { variant: 'scene' }).style.width).toBe('160px');
  });

  it('no pet → initials on the identity colour inside the frame', () => {
    const el = mount(
      identity({
        pet: null,
        frame: { spriteAssetId: 'frame:waves' },
        background: { spriteAssetId: 'habitat:jungle' },
      }),
      { variant: 'card' },
    );
    expect(el.querySelector('cdf-pet')).toBeNull();
    expect(el.querySelector('ion-avatar')).toBeNull();
    expect(
      el.querySelector('.cdf-pet-portrait__initials')?.textContent?.trim(),
    ).toBe('MS');
    expect(
      el.querySelector<HTMLElement>('.cdf-pet-portrait__disc')!.style
        .background,
    ).toBe('rgb(74, 112, 236)');
    expect(el.querySelector('.cdf-pet-portrait__frame svg')).not.toBeNull();
    expect(el.querySelector('.cdf-pet-portrait__bg')).toBeNull();
  });

  it('a name that has not loaded yet draws "?" instead of throwing', () => {
    const el = mount(
      identity({
        pet: null,
        displayName: undefined as unknown as string,
      }),
    );
    expect(
      el.querySelector('.cdf-pet-portrait__initials')?.textContent?.trim(),
    ).toBe('?');
  });

  it('a pet the client cannot render falls back to initials', () => {
    const el = mount(
      identity({
        pet: { art: { ...ART, c1: 'not-a-colour' }, stage: 'adult' },
      }),
      { variant: 'badge' },
    );
    expect(el.querySelector('.cdf-pet-portrait__initials')).not.toBeNull();
    expect(el.querySelector('svg')).toBeNull();
  });

  it('unknown frame/habitat tokens fall back to ring/colour', () => {
    const el = mount(
      identity({
        background: { spriteAssetId: 'habitat:atlantis' },
        frame: { spriteAssetId: 'frame:nope' },
      }),
      { variant: 'card' },
    );
    expect(el.querySelector('.cdf-pet-portrait__bg')).toBeNull();
    expect(el.querySelector('.cdf-pet-portrait__frame')).toBeNull();
    expect(el.querySelector('.cdf-pet-portrait__ring')).not.toBeNull();
    expect(
      el.querySelector<HTMLElement>('.cdf-pet-portrait__disc')!.style
        .background,
    ).toBe('rgb(74, 112, 236)');
    const none = mount(identity({ frame: null }), { variant: 'card' });
    expect(none.querySelector('.cdf-pet-portrait__ring')).not.toBeNull();
  });

  it('uploaded habitat/frame are images in card, colour/ring at badge; unsafe URLs are dropped', () => {
    const id = identity({
      background: {
        spriteAssetId: 'asset-1',
        spriteUrl: 'https://cdn.test/bg.png',
      },
      frame: { spriteAssetId: 'asset-2', spriteUrl: 'https://cdn.test/fr.png' },
    });
    const card = mount(id, { variant: 'card' });
    expect(
      card.querySelector('img.cdf-pet-portrait__bg')?.getAttribute('src'),
    ).toBe('https://cdn.test/bg.png');
    expect(
      card.querySelector('img.cdf-pet-portrait__frame')?.getAttribute('src'),
    ).toBe('https://cdn.test/fr.png');
    const badge = mount(id, { variant: 'badge' });
    expect(badge.querySelector('img')).toBeNull();
    expect(badge.querySelector('.cdf-pet-portrait__ring')).not.toBeNull();
    const bad = mount(
      identity({
        background: {
          spriteAssetId: 'asset-1',
          spriteUrl: 'javascript:alert(1)',
        },
      }),
      { variant: 'card' },
    );
    expect(bad.querySelector('img')).toBeNull();
  });

  it('uploads go through SPRITE_URL_RESOLVER', () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SPRITE_URL_RESOLVER,
          useValue: { resolve: () => 'capacitor://localhost/x.png' },
        },
      ],
    });
    const el = mount(
      identity({
        frame: {
          spriteAssetId: 'asset-2',
          spriteUrl: 'https://cdn.test/fr.png',
        },
      }),
      { variant: 'card' },
    );
    expect(
      el.querySelector('img.cdf-pet-portrait__frame')?.getAttribute('src'),
    ).toBe('capacitor://localhost/x.png');
  });

  it('decorative=false labels "{name}, with {nickname}" and falls back to the species name', async () => {
    await TestBed.inject(I18nService).setLocale('en-US');
    const named = mount(
      identity({ pet: { art: ART, stage: 'adult', nickname: 'Bolinha' } }),
      { decorative: false },
    );
    expect(named.getAttribute('aria-label')).toBe('Maria Souza, with Bolinha');
    expect(named.getAttribute('role')).toBe('img');
    expect(named.getAttribute('aria-hidden')).toBeNull();
    // The bare species noun, even when the names carry the full entry name.
    const species = mount(
      identity({
        pet: {
          art: ART,
          stage: 'adult',
          names: { 'en-US': 'Legendary Cat', 'pt-BR': 'Gato Lendário' },
        },
      }),
      { decorative: false },
    );
    expect(species.getAttribute('aria-label')).toBe('Maria Souza, with Cat');
    const deco = mount(identity());
    expect(deco.getAttribute('aria-hidden')).toBe('true');
    expect(deco.getAttribute('aria-label')).toBeNull();
  });

  it('the label is translated and follows the current locale', async () => {
    const i18n = TestBed.inject(I18nService);
    await i18n.setLocale('pt-BR');
    const f = TestBed.createComponent(PetPortrait);
    f.componentRef.setInput('identity', identity());
    f.componentRef.setInput('decorative', false);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.getAttribute('aria-label')).toBe('Maria Souza, com Gato');
    await i18n.setLocale('en-US');
    f.detectChanges();
    expect(el.getAttribute('aria-label')).toBe('Maria Souza, with Cat');
  });

  it('a monster is named by its public name, else a translated fallback', async () => {
    await TestBed.inject(I18nService).setLocale('en-US');
    const MONSTER: PetArt = {
      kind: 'monstro',
      c1: '#ffb347',
      c2: '#e07b1a',
      material: 'none',
      rarePart: 'none',
      accessory: 'none',
      body: 'round',
      eyes: 'two',
      mouth: 'smile',
      top: 'none',
      pattern: 'none',
    };
    const named = mount(
      identity({
        pet: {
          art: MONSTER,
          stage: 'adult',
          names: { 'en-US': 'Zapo', 'pt-BR': 'Zapo' },
        },
      }),
      { decorative: false },
    );
    expect(named.getAttribute('aria-label')).toBe('Maria Souza, with Zapo');
    const bare = mount(identity({ pet: { art: MONSTER, stage: 'adult' } }), {
      decorative: false,
    });
    expect(bare.getAttribute('aria-label')).toBe(
      'Maria Souza, with Little monster',
    );
  });

  const BAD_PETS: [string, PetArt][] = [
    [
      'retired/unknown species key',
      { ...ART, species: 'unicornio' as never } as PetArt,
    ],
    [
      'bogus monstro body',
      {
        kind: 'monstro',
        body: 'cube' as never,
        eyes: 'two',
        mouth: 'smile',
        top: 'none',
        pattern: 'none',
        c1: '#8bd448',
        c2: '#3ddbb0',
        material: 'none',
        rarePart: 'none',
        accessory: 'none',
      },
    ],
  ];
  for (const [label, art] of BAD_PETS)
    for (const variant of ['badge', 'card'] as const)
      it(`${label} at ${variant} falls back to initials without throwing`, () => {
        let el!: HTMLElement;
        expect(() => {
          el = mount(identity({ pet: { art, stage: 'adult' } }), { variant });
        }).not.toThrow();
        expect(
          el.querySelector('.cdf-pet-portrait__initials')?.textContent?.trim(),
        ).toBe('MS');
        expect(el.querySelector('svg')).toBeNull();
      });

  it('an upload with no URL (soft-deleted item) is a ring on the identity colour', () => {
    const el = mount(
      identity({
        frame: { spriteAssetId: 'asset-9', spriteUrl: null },
        background: { spriteAssetId: 'asset-9', spriteUrl: null },
      }),
      { variant: 'card' },
    );
    expect(el.querySelector('img')).toBeNull();
    expect(el.querySelector('.cdf-pet-portrait__bg')).toBeNull();
    expect(el.querySelector('.cdf-pet-portrait__frame')).toBeNull();
    expect(el.querySelector('.cdf-pet-portrait__ring')).not.toBeNull();
    expect(
      el.querySelector<HTMLElement>('.cdf-pet-portrait__disc')!.style
        .background,
    ).toBe('rgb(74, 112, 236)');
  });
});

describe('PetPortrait reactions', () => {
  function mountF(
    over: Partial<PortraitIdentity> = {},
    inputs: Record<string, unknown> = { own: true },
  ) {
    const f = TestBed.createComponent(PetPortrait);
    f.componentRef.setInput('identity', identity(over));
    for (const [k, v] of Object.entries(inputs)) f.componentRef.setInput(k, v);
    f.detectChanges();
    return f;
  }
  const reactionOf = (f: ReturnType<typeof mountF>) =>
    f.debugElement
      .query(By.directive(PetComponent))
      .componentInstance.reaction() as string;

  beforeEach(() => {
    jest.useFakeTimers();
    document.documentElement.classList.remove('cdf-reduced-motion');
  });
  afterEach(() => {
    jest.useRealTimers();
    document.documentElement.classList.remove('cdf-reduced-motion');
  });

  it('lesson cheer hops own portraits only', async () => {
    const own = mountF();
    const other = mountF({}, { own: false });
    TestBed.inject(PetReactionService).cheer('lesson');
    own.detectChanges();
    other.detectChanges();
    await Promise.resolve();
    own.detectChanges();
    expect(reactionOf(own)).toBe('hop');
    expect(reactionOf(other)).toBe('none');
  });

  it('a hold keeps the cheer back; a bigger one replaces it', async () => {
    const service = TestBed.inject(PetReactionService);
    const f = mountF();
    const settle = async () => {
      f.detectChanges();
      await Promise.resolve();
      f.detectChanges();
    };
    service.hold(true);
    service.cheer('lesson');
    await settle();
    expect(reactionOf(f)).toBe('none');
    jest.advanceTimersByTime(2000);
    service.hold(false);
    await settle();
    expect(reactionOf(f)).toBe('hop');
    jest.advanceTimersByTime(2000);

    service.hold(true);
    service.cheer('lesson');
    await settle();
    service.cheer('levelUp');
    service.hold(false);
    await settle();
    expect(reactionOf(f)).toBe('spin');
    jest.advanceTimersByTime(5000);
    await settle();
    expect(reactionOf(f)).toBe('none');
  });

  it('level-up plays the equipped trick, spin by default', async () => {
    const dance = mountF({ trick: 'dance' });
    const plain = mountF();
    TestBed.inject(PetReactionService).cheer('levelUp');
    dance.detectChanges();
    plain.detectChanges();
    await Promise.resolve();
    dance.detectChanges();
    plain.detectChanges();
    expect(reactionOf(dance)).toBe('dance');
    expect(reactionOf(plain)).toBe('spin');
  });

  it('tapping an own card plays the trick, a badge does not', () => {
    const card = mountF({ trick: 'flip' }, { own: true, variant: 'card' });
    (card.nativeElement as HTMLElement).click();
    card.detectChanges();
    expect(reactionOf(card)).toBe('flip');
    const notOwn = mountF({}, { own: false, variant: 'card' });
    (notOwn.nativeElement as HTMLElement).click();
    notOwn.detectChanges();
    expect(reactionOf(notOwn)).toBe('none');
  });

  it('tapping an own card lets the pet speak, also under reduced motion', () => {
    const speak = jest.fn();
    TestBed.overrideProvider(PET_VOICE, { useValue: { speak } });
    const card = mountF({}, { own: true, variant: 'card' });
    (card.nativeElement as HTMLElement).click();
    expect(speak).toHaveBeenCalledWith(ART, 'adult');
    document.documentElement.classList.add('cdf-reduced-motion');
    (card.nativeElement as HTMLElement).click();
    expect(speak).toHaveBeenCalledTimes(2);
  });

  it('badges, other learners and pet-less portraits stay silent', () => {
    const speak = jest.fn();
    TestBed.overrideProvider(PET_VOICE, { useValue: { speak } });
    for (const f of [
      mountF({}, { own: true, variant: 'badge' }),
      mountF({}, { own: false, variant: 'card' }),
      mountF({ pet: null }, { own: true, variant: 'card' }),
    ])
      (f.nativeElement as HTMLElement).click();
    expect(speak).not.toHaveBeenCalled();
  });

  it('replays a cheer within the replay window of mount, not after', async () => {
    jest.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    const svc = TestBed.inject(PetReactionService);
    svc.cheer('lesson');
    jest.setSystemTime(Date.now() + 3000);
    const fresh = mountF();
    await fresh.whenStable();
    fresh.detectChanges();
    expect(reactionOf(fresh)).toBe('hop');

    jest.setSystemTime(Date.now() + PET_CHEER_REPLAY_MS);
    const late = mountF();
    await late.whenStable();
    late.detectChanges();
    expect(reactionOf(late)).toBe('none');
  });

  it('nothing under reduced motion', async () => {
    document.documentElement.classList.add('cdf-reduced-motion');
    const f = mountF();
    TestBed.inject(PetReactionService).cheer('levelUp');
    f.detectChanges();
    await Promise.resolve();
    f.detectChanges();
    (f.nativeElement as HTMLElement).click();
    f.detectChanges();
    expect(reactionOf(f)).toBe('none');
  });

  it('nothing under OS-level reduced motion (no class)', async () => {
    const orig = window.matchMedia;
    window.matchMedia = ((q: string) => ({
      matches: true,
      media: q,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
      onchange: null,
    })) as unknown as typeof window.matchMedia;
    try {
      expect(
        document.documentElement.classList.contains('cdf-reduced-motion'),
      ).toBe(false);
      const f = mountF();
      TestBed.inject(PetReactionService).cheer('lesson');
      f.detectChanges();
      await Promise.resolve();
      f.detectChanges();
      (f.nativeElement as HTMLElement).click();
      f.detectChanges();
      expect(reactionOf(f)).toBe('none');
    } finally {
      window.matchMedia = orig;
    }
  });

  it('replays for a portrait whose own flips to true after mount', async () => {
    const f = mountF({}, { own: false });
    await f.whenStable();
    TestBed.inject(PetReactionService).cheer('lesson');
    f.componentRef.setInput('own', true);
    f.detectChanges();
    await Promise.resolve();
    f.detectChanges();
    expect(reactionOf(f)).toBe('hop');
  });
});
