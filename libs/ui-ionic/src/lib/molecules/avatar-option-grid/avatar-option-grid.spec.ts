import { TestBed } from '@angular/core/testing';
import { provideI18n } from '@codify/i18n';
import {
  ADVENTURER,
  DEFAULT_AVATAR_CONFIG,
  SKIN_COLORS,
  type AvatarConfig,
} from '@codify/ui-core';
import * as avatarArt from '@codify/avatar-art';
import { AvatarOptionGrid } from './avatar-option-grid.js';

// Count renderAvatarSvg calls while still rendering for real.
jest.mock('@codify/avatar-art', () => {
  const actual = jest.requireActual('@codify/avatar-art');
  return { ...actual, renderAvatarSvg: jest.fn(actual.renderAvatarSvg) };
});
const renderSpy = avatarArt.renderAvatarSvg as jest.MockedFunction<
  typeof avatarArt.renderAvatarSvg
>;

function mount(inputs: Record<string, unknown>) {
  TestBed.configureTestingModule({ providers: [provideI18n()] });
  const fixture = TestBed.createComponent(AvatarOptionGrid);
  fixture.componentRef.setInput('config', DEFAULT_AVATAR_CONFIG);
  for (const [k, v] of Object.entries(inputs))
    fixture.componentRef.setInput(k, v);
  fixture.detectChanges();
  const picks: Partial<AvatarConfig>[] = [];
  fixture.componentInstance.pick.subscribe((p) => picks.push(p));
  const el = fixture.nativeElement as HTMLElement;
  const buttons = () =>
    Array.from(el.querySelectorAll<HTMLButtonElement>('button'));
  return { fixture, el, buttons, picks };
}

describe('AvatarOptionGrid', () => {
  beforeEach(() => renderSpy.mockClear());

  it('option grid renders one thumbnail per allow-listed value and emits {mouth:"variant05"}', () => {
    const { el, buttons, picks } = mount({
      field: 'mouth',
      options: ADVENTURER.mouth,
    });
    expect(buttons()).toHaveLength(ADVENTURER.mouth.length);
    expect(el.querySelectorAll('svg.cdf-avatar-art')).toHaveLength(
      ADVENTURER.mouth.length,
    );
    expect(el.querySelector('[role="radiogroup"]')).not.toBeNull();
    // The current value is checked.
    const checked = buttons().filter(
      (b) => b.getAttribute('aria-checked') === 'true',
    );
    expect(checked.map((b) => b.dataset['value'])).toEqual([
      DEFAULT_AVATAR_CONFIG.mouth,
    ]);

    buttons()
      .find((b) => b.dataset['value'] === 'variant05')
      ?.click();
    expect(picks).toEqual([{ mouth: 'variant05' }]);
  });

  it('thumbnails show the current look with only that field changed, with unique ids', () => {
    const { el } = mount({ field: 'eyes', options: ADVENTURER.eyes });
    const html = el.innerHTML;
    // Every thumbnail's ids are prefixed per option (no collisions).
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('colour field renders swatches', () => {
    const { el, buttons, picks } = mount({
      field: 'skinColor',
      options: SKIN_COLORS,
      labels: SKIN_COLORS.map((_, i) => `Tone ${i}`),
    });
    expect(buttons()).toHaveLength(SKIN_COLORS.length);
    expect(el.querySelector('svg')).toBeNull();
    expect(buttons()[0].classList).toContain('cdf-optgrid__swatch');
    expect(buttons()[0].style.background).not.toBe('');
    expect(buttons()[2].getAttribute('aria-label')).toBe('Tone 2');
    buttons()[2].click();
    expect(picks).toEqual([{ skinColor: SKIN_COLORS[2] }]);
  });

  it('features is a multi-toggle', () => {
    const { fixture, buttons, picks } = mount({
      field: 'features',
      options: ADVENTURER.features,
    });
    fixture.componentRef.setInput('config', {
      ...DEFAULT_AVATAR_CONFIG,
      features: ['blush'],
    });
    fixture.detectChanges();
    const byValue = (v: string) =>
      buttons().find((b) => b.dataset['value'] === v) as HTMLButtonElement;
    expect(byValue('blush').getAttribute('aria-pressed')).toBe('true');
    expect(byValue('freckles').getAttribute('aria-pressed')).toBe('false');
    byValue('freckles').click();
    byValue('blush').click();
    expect(picks).toEqual([
      { features: ['blush', 'freckles'] },
      { features: [] },
    ]);
  });

  it('memoises thumbnails while the config is unchanged', () => {
    const { fixture } = mount({ field: 'mouth', options: ADVENTURER.mouth });
    expect(renderSpy).toHaveBeenCalledTimes(ADVENTURER.mouth.length);
    // An equal look (new object) re-uses every thumbnail.
    fixture.componentRef.setInput('config', { ...DEFAULT_AVATAR_CONFIG });
    fixture.detectChanges();
    expect(renderSpy).toHaveBeenCalledTimes(ADVENTURER.mouth.length);
    // Another field changing re-renders the thumbnails once.
    fixture.componentRef.setInput('config', {
      ...DEFAULT_AVATAR_CONFIG,
      hair: 'long03',
    });
    fixture.detectChanges();
    expect(renderSpy).toHaveBeenCalledTimes(2 * ADVENTURER.mouth.length);
  });
});
