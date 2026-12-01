import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
} from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { I18nService, provideI18n } from '@codify/i18n';
import { ItemsClient, type AvatarResponse } from '@codify/api-client';
import { MotionAndSoundService } from '@codify/gamification-engine';
import { DEFAULT_AVATAR_CONFIG } from '@codify/ui-core';
import { DownloadService } from '../offline/download.service';
import { NetworkStatusService } from '../offline/network-status.service';
import { OfflineSyncService } from '../offline/offline-sync.service';
import { AppToastService } from '../platform/app-toast.service';
import { TelemetryService } from '../telemetry/telemetry.service';
import { ActivePetService } from '../pets/active-pet.service';
import { AvatarPage } from './avatar.page';

const avatar = (over: Partial<AvatarResponse> = {}): AvatarResponse => ({
  config: { ...DEFAULT_AVATAR_CONFIG, seed: 'u1' },
  equipped: {},
  ...over,
});

async function mount(online = true, current: AvatarResponse = avatar()) {
  const items = {
    avatar: jest.fn().mockResolvedValue(current),
    inventory: jest.fn().mockResolvedValue([]),
    saveConfig: jest
      .fn()
      .mockImplementation(async (patch: Record<string, unknown>) =>
        avatar({ config: { ...DEFAULT_AVATAR_CONFIG, seed: 'u1', ...patch } }),
      ),
    randomize: jest.fn().mockResolvedValue(
      avatar({
        config: { ...DEFAULT_AVATAR_CONFIG, seed: 'u1', mouth: 'variant29' },
      }),
    ),
  };
  const offline = { queueAvatarConfig: jest.fn().mockResolvedValue(undefined) };
  await TestBed.configureTestingModule({
    imports: [AvatarPage],
    providers: [
      provideRouter([]),
      provideIonicAngular(),
      provideI18n(),
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { queryParamMap: convertToParamMap({}) } },
      },
      { provide: ItemsClient, useValue: items },
      {
        provide: ActivePetService,
        useValue: { pet: signal(null), refresh: jest.fn() },
      },
      { provide: OfflineSyncService, useValue: offline },
      {
        provide: DownloadService,
        useValue: {
          prefetchAssets: jest.fn().mockResolvedValue(undefined),
          getCachedAssets: jest.fn().mockResolvedValue(null),
        },
      },
      { provide: NetworkStatusService, useValue: { online: signal(online) } },
      {
        provide: AppToastService,
        useValue: { show: jest.fn(), error: jest.fn() },
      },
      { provide: TelemetryService, useValue: { track: jest.fn() } },
      {
        provide: MotionAndSoundService,
        useValue: { reducedMotion: signal(true) },
      },
    ],
  }).compileComponents();
  const fixture = TestBed.createComponent(AvatarPage);
  fixture.detectChanges();
  // load(): avatar + inventory, then the try-on lookup.
  for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 0));
  fixture.detectChanges();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const page = fixture.componentInstance as any;
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, page, el, items, offline };
}

describe('AvatarPage dressing room', () => {
  afterEach(() => jest.useRealTimers());

  it('never offers pet accessories (pets wear them, not the avatar)', async () => {
    const { page } = await mount();
    const item = (id: string, slot: string, spriteAssetId: string) => ({
      item: { id, name: id, slot, rarity: 'COMMON', spriteAssetId },
      equipped: false,
      acquiredAt: '2026-11-01T00:00:00.000Z',
    });
    page.inventory.set([
      item('bow', 'PET_ACCESSORY', 'petacc:laco'),
      item('hat', 'HAT', 'part:hat.wizard'),
    ]);
    expect(page.owned().map((i: { id: string }) => i.id)).toEqual(['hat']);
  });

  it('?tryOn ignores a pet accessory', async () => {
    const { page, items } = await mount();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (items as any).shop = jest
      .fn()
      .mockResolvedValue([
        { id: 'bow', slot: 'PET_ACCESSORY', spriteAssetId: 'petacc:laco' },
      ]);
    const route = TestBed.inject(ActivatedRoute) as unknown as {
      snapshot: { queryParamMap: unknown };
    };
    route.snapshot.queryParamMap = convertToParamMap({ tryOn: 'bow' });
    await page.loadTryOn();
    expect(page.tryOn()).toBeNull();
  });

  it('shows the look sections in order', async () => {
    const { el, fixture } = await mount();
    const fields = Array.from(
      el.querySelectorAll('[data-testid="look-editor"] cdf-avatar-option-grid'),
    ).map((g) => g.getAttribute('data-field'));
    expect(fields).toEqual([
      'skinColor',
      'hair',
      'hairColor',
      'eyes',
      'eyebrows',
      'mouth',
      'glasses',
      'earrings',
      'features',
      'shirtColor',
    ]);
    const label = (field: string, value: string) =>
      el
        .querySelector(
          `cdf-avatar-option-grid[data-field="${field}"] [data-value="${value}"]`,
        )
        ?.getAttribute('aria-label');
    // Numbered styles, "None", named colours and details.
    expect(label('hair', 'short03')).toBe('Hair 3');
    expect(label('glasses', 'none')).toBe('None');
    expect(label('glasses', 'variant01')).toBe('Glasses 1');
    expect(label('features', 'freckles')).toBe('Freckles');
    expect(label('shirtColor', '#6a2bff')).toBe('Purple');
    // Labels follow the locale.
    await TestBed.inject(I18nService).setLocale('pt-BR');
    fixture.detectChanges();
    expect(label('hair', 'short03')).toBe('Cabelo 3');
    expect(label('glasses', 'none')).toBe('Nenhum');
  });

  it('hints that a shop HAIR / GLASSES item hides the base option', async () => {
    const hint = (el: HTMLElement, field: string) =>
      el
        .querySelector(`[data-testid="look-hidden-${field}"]`)
        ?.textContent?.trim() ?? null;
    const plain = await mount();
    expect(hint(plain.el, 'hair')).toBeNull();
    expect(hint(plain.el, 'glasses')).toBeNull();

    TestBed.resetTestingModule();
    const ref = (slot: string, key: string) => ({
      itemId: `i-${slot}`,
      slug: key,
      name: key,
      slot,
      rarity: 'RARE',
      spriteAssetId: `part:${key}`,
      spriteUrl: null,
    });
    const { el, fixture } = await mount(
      true,
      avatar({
        equipped: {
          HAIR: ref('HAIR', 'hair.neon'),
          GLASSES: ref('GLASSES', 'glasses.visor'),
        } as AvatarResponse['equipped'],
      }),
    );
    await TestBed.inject(I18nService).setLocale('en-US');
    fixture.detectChanges();
    expect(hint(el, 'hair')).toBe('Unequip your hair item to see this');
    expect(hint(el, 'glasses')).toBe('Unequip your glasses item to see this');
    expect(hint(el, 'eyes')).toBeNull();
    // Above its grid.
    const hair = el.querySelector('[data-testid="look-hidden-hair"]');
    const grid = el.querySelector(
      'cdf-avatar-option-grid[data-field="hair"]',
    ) as Element;
    expect(hair?.compareDocumentPosition(grid)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    await TestBed.inject(I18nService).setLocale('pt-BR');
    fixture.detectChanges();
    expect(hint(el, 'hair')).toBe('Desequipe o item de cabelo para ver');
    expect(hint(el, 'glasses')).toBe('Desequipe o item de óculos para ver');
  });

  it('avatar page setLook debounces then PUTs v2 patch', async () => {
    const { page, items } = await mount();
    jest.useFakeTimers();
    page.setLook({ mouth: 'variant05' });
    jest.advanceTimersByTime(2000);
    page.setLook({ hair: 'long03', features: ['freckles'] });
    jest.advanceTimersByTime(2999);
    expect(items.saveConfig).not.toHaveBeenCalled();
    // Preview applies immediately.
    expect(page.look()).toMatchObject({
      v: 2,
      mouth: 'variant05',
      hair: 'long03',
    });
    jest.advanceTimersByTime(1);
    expect(items.saveConfig).toHaveBeenCalledTimes(1);
    expect(items.saveConfig).toHaveBeenCalledWith({
      mouth: 'variant05',
      hair: 'long03',
      features: ['freckles'],
    });
    jest.useRealTimers();
    await Promise.resolve();
    await Promise.resolve();
    expect(page.lookDirty()).toBe(false);
    expect(page.look().hair).toBe('long03');
  });

  it('offline: the debounced patch is queued and applied locally', async () => {
    const { page, items, offline } = await mount(false);
    jest.useFakeTimers();
    page.setLook({ eyes: 'variant09' });
    jest.advanceTimersByTime(3000);
    expect(items.saveConfig).not.toHaveBeenCalled();
    expect(offline.queueAvatarConfig).toHaveBeenCalledWith({
      eyes: 'variant09',
    });
  });

  it('"Shuffle look" posts /avatar/random look-only and drops pending edits', async () => {
    const { page, items, el, fixture } = await mount();
    page.setLook({ mouth: 'variant05' });
    const btn = el.querySelector<HTMLElement>('[data-testid="look-shuffle"]');
    expect(btn).not.toBeNull();
    await page.shuffleLook();
    fixture.detectChanges();
    expect(items.randomize).toHaveBeenCalledWith({
      look: true,
      lookOnly: true,
    });
    // Equipment is untouched, so the inventory isn't re-fetched.
    expect(items.inventory).toHaveBeenCalledTimes(1);
    expect(page.lookDirty()).toBe(false);
    expect(page.look().mouth).toBe('variant29');
    // The dropped draft never gets saved.
    await new Promise((r) => setTimeout(r, 0));
    expect(items.saveConfig).not.toHaveBeenCalled();
  });
});
