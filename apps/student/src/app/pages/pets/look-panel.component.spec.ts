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
  />`,
})
class Host {
  id = signal(identity());
  offline = signal(false);
  owned = OWNED;
  events: LookEquip[] = [];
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
  [...g.querySelectorAll<HTMLElement>('[data-option]')].map(
    (b) => b.dataset['option'],
  );

describe('LookPanel', () => {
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
});
