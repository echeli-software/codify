import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
} from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import type { Meta, StoryObj } from '@storybook/angular';
import { AVATAR_ANCHORS as A, renderAvatarSvg } from '@codify/avatar-art';
import { DEFAULT_AVATAR_CONFIG, randomAvatarConfig } from '@codify/ui-core';

/**
 * Calibration sheet for `AVATAR_ANCHORS`: the composite with the head box
 * (magenta), eye line (blue) and anchor dots (red) drawn on top. Every
 * other config holds a placeholder HELD item so the hand shows.
 */
const dot = (p: readonly number[]) =>
  `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="#ff1744"/>`;
const OVERLAY =
  `<rect x="${A.headBox.x}" y="${A.headBox.y}" width="${A.headBox.w}" height="${A.headBox.h}" fill="none" stroke="#ff00ff" stroke-dasharray="4 3"/>` +
  `<line x1="0" x2="256" y1="${A.eyeLine}" y2="${A.eyeLine}" stroke="#00aaff" stroke-dasharray="2 2"/>` +
  [A.headTop, A.chin, A.shoulderL, A.shoulderR, A.chest, A.hand]
    .map(dot)
    .join('');

const STICK =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="28" y="0" width="8" height="64" fill="#8a5a3c"/></svg>',
  );

/** Deterministic rng so the sheet is stable between builds. */
function lcg(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

@Component({
  selector: 'sb-avatar-anchors',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="display:flex; flex-wrap:wrap; gap:8px">
      @for (svg of cells(); track $index) {
        <div
          [innerHTML]="svg"
          [style.width.px]="size()"
          [style.height.px]="size()"
          style="background:#fff"
        ></div>
      }
    </div>
  `,
})
class AvatarAnchors {
  readonly size = input(256);
  readonly seed = input(7);
  private readonly sanitizer = inject(DomSanitizer);

  protected cells(): SafeHtml[] {
    const rng = lcg(this.seed());
    const configs = [
      DEFAULT_AVATAR_CONFIG,
      ...Array.from({ length: 5 }, () => randomAvatarConfig(rng)),
    ];
    return configs.map((c, i) => {
      const held =
        i % 2 ? { HELD: { spriteAssetId: 'stick', imageUrl: STICK } } : {};
      const svg = renderAvatarSvg(c, held, { idPrefix: `anchors-${i}` })
        .replace('<svg ', '<svg width="100%" height="100%" ')
        .replace(/<\/svg>$/, `${OVERLAY}</svg>`);
      // Our own generated markup (no user input), trusted for the story.
      return this.sanitizer.bypassSecurityTrustHtml(svg);
    });
  }
}

const meta: Meta<AvatarAnchors> = {
  title: 'Avatar/Anchors',
  component: AvatarAnchors,
  argTypes: { size: { control: 'number' }, seed: { control: 'number' } },
  render: (args) => ({
    props: args,
    template: `<sb-avatar-anchors [size]="size" [seed]="seed" />`,
  }),
};
export default meta;
type Story = StoryObj<AvatarAnchors>;

export const Anchors: Story = { args: { size: 256, seed: 7 } };
