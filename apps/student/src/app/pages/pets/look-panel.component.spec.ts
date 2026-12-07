import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { petEntry } from '@codify/domain';
import { provideI18n } from '@codify/i18n';
import type { PortraitIdentity } from '@codify/ui-ionic';
import {
  LookPanel,
  type LookEquip,
  type LookOwned,
} from './look-panel.component';

const capi = petEntry('capivara.base');
if (!capi) throw new Error('catalog');

const OWNED: LookOwned[] = [
  {
    slot: 'FRAME',
    items: [
      { id: 'f1', name: 'Stars', token: 'frame:stars' },
      { id: 'f2', name: 'Waves', token: 'frame:waves' },
    ],
  },
  {
    slot: 'BACKGROUND',
    items: [{ id: 'b1', name: 'Sky', token: 'habitat:sky' }],
  },
  { slot: 'EMOTE', items: [{ id: 't1', name: 'Dance', token: 'trick:dance' }] },
];

const identity = (over: Partial<PortraitIdentity> = {}): PortraitIdentity => ({
  displayName: 'Ana',
  pet: { art: capi.art, stage: 'baby', nickname: null, names: capi.names },
  frame: null,
  background: null,
  color: 'c03',
  ...over,
});

@Component({
  imports: [LookPanel],
  template: `<cdf-look-panel
    [identity]="id()"
    [owned]="owned"
    [offline]="offline()"
    (equip)="events.push($event)"
    (color)="colors.push($event)"
  />`,
})
class Host {
  id = signal(identity());
  offline = signal(false);
  owned = OWNED;
  events: LookEquip[] = [];
  colors: string[] = [];
}

async function mount() {
  await TestBed.configureTestingModule({
    imports: [Host],
    providers: [provideRouter([]), provideI18n()],
  }).compileComponents();
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  await fixture.whenStable();
  return {
    fixture,
    host: fixture.componentInstance,
    el: fixture.nativeElement as HTMLElement,
  };
}

const group = (el: HTMLElement, slot: string) =>
  el.querySelector(`[data-slot="${slot}"]`) as HTMLElement;
const opts = (g: HTMLElement) =>
  Array.from(g.querySelectorAll<HTMLElement>('[data-option]')).map(
    (b) => b.dataset['option'],
  );

describe('LookPanel', () => {
  it('says the habitat covers the colour, only while one is worn', async () => {
    const { fixture, host, el } = await mount();
    const hint = () => el.querySelector('[data-testid="look-color-covered"]');
    expect(hint()).toBeNull();
    host.id.set(
      identity({
        background: {
          itemId: 'b1',
          slug: 'sky',
          name: 'Sky',
          slot: 'BACKGROUND',
          rarity: 'COMMON',
          spriteAssetId: 'habitat:sky',
          spriteUrl: null,
        } as PortraitIdentity['background'],
      }),
    );
    fixture.detectChanges();
    await fixture.whenStable();
    expect(hint()).not.toBeNull();
  });

  it('lists owned frames/habitats/tricks with None first', async () => {
    const { el } = await mount();
    expect(opts(group(el, 'FRAME'))).toEqual(['none', 'f1', 'f2']);
    expect(opts(group(el, 'BACKGROUND'))).toEqual(['none', 'b1']);
    expect(opts(group(el, 'EMOTE'))).toEqual(['none', 't1']);
    expect(el.querySelector('cdf-pet-portrait')).not.toBeNull();
    const shop = group(el, 'FRAME').querySelector('a.look__shop');
    expect(shop?.getAttribute('href')).toBe('/shop?slot=FRAME');
  });

  it('picking emits equip and previews immediately', async () => {
    const { fixture, host, el } = await mount();
    const btn = group(el, 'FRAME').querySelector<HTMLButtonElement>(
      '[data-option="f2"]',
    );
    btn?.click();
    fixture.detectChanges();
    expect(host.events).toEqual([{ slot: 'FRAME', itemId: 'f2' }]);
    expect(btn?.getAttribute('aria-pressed')).toBe('true');
    expect(
      group(el, 'FRAME')
        .querySelector('[data-option="none"]')
        ?.getAttribute('aria-pressed'),
    ).toBe('false');
    // None is also a pick.
    group(el, 'FRAME')
      .querySelector<HTMLButtonElement>('[data-option="none"]')
      ?.click();
    expect(host.events.at(-1)).toEqual({ slot: 'FRAME', itemId: null });
  });

  it('shows what the identity already wears as selected', async () => {
    const { fixture, host, el } = await mount();
    host.id.set(identity({ frame: { spriteAssetId: 'frame:stars' } }));
    fixture.detectChanges();
    expect(
      group(el, 'FRAME')
        .querySelector('[data-option="f1"]')
        ?.getAttribute('aria-pressed'),
    ).toBe('true');
  });

  it('offline still emits (queued equip)', async () => {
    const { fixture, host, el } = await mount();
    host.offline.set(true);
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="look-offline"]')).not.toBeNull();
    group(el, 'EMOTE')
      .querySelector<HTMLButtonElement>('[data-option="t1"]')
      ?.click();
    expect(host.events).toEqual([{ slot: 'EMOTE', itemId: 't1' }]);
  });

  it('offers the 12 identity colours, the current one pressed', async () => {
    const { el } = await mount();
    const swatches = Array.from(
      group(el, 'COLOR').querySelectorAll<HTMLButtonElement>('[data-color]'),
    );
    expect(swatches.map((b) => b.dataset['color'])).toEqual([
      'c01',
      'c02',
      'c03',
      'c04',
      'c05',
      'c06',
      'c07',
      'c08',
      'c09',
      'c10',
      'c11',
      'c12',
    ]);
    expect(swatches.every((b) => !!b.getAttribute('aria-label'))).toBe(true);
    const pressed = swatches.filter(
      (b) => b.getAttribute('aria-pressed') === 'true',
    );
    expect(pressed.map((b) => b.dataset['color'])).toEqual(['c03']);
  });

  it('picking a colour emits it and previews at once', async () => {
    const { fixture, host, el } = await mount();
    const c07 = group(el, 'COLOR').querySelector<HTMLButtonElement>(
      '[data-color="c07"]',
    );
    c07?.click();
    fixture.detectChanges();
    expect(host.colors).toEqual(['c07']);
    expect(c07?.getAttribute('aria-pressed')).toBe('true');
    // Picking the current colour again is not a write.
    c07?.click();
    expect(host.colors).toEqual(['c07']);
  });

  it('the colour picker is online-only: disabled offline', async () => {
    const { fixture, host, el } = await mount();
    host.offline.set(true);
    fixture.detectChanges();
    const swatches = Array.from(
      group(el, 'COLOR').querySelectorAll<HTMLButtonElement>('[data-color]'),
    );
    expect(swatches.every((b) => b.disabled)).toBe(true);
    swatches[0]?.click();
    expect(host.colors).toEqual([]);
  });
});
