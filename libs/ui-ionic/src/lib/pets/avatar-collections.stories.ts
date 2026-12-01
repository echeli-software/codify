import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
} from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import type { Meta, StoryObj } from '@storybook/angular';
import { AVATAR_PART_ART, renderAvatarSvg } from '@codify/avatar-art';
import { DEFAULT_AVATAR_CONFIG, type AvatarConfig } from '@codify/ui-core';

/**
 * Contact sheet of every registered avatar part (`part:<key>`), each on
 * four bases: short, long, big curly and very long hair (falling over the
 * shoulders), so hats, glasses, tops and straps can be checked for
 * alignment at a glance. A key's prefix names its slot
 * (`hat.cap` → HAT), as in `AVATAR_PARTS`.
 */
const CONFIGS: AvatarConfig[] = [
  { ...DEFAULT_AVATAR_CONFIG },
  {
    ...DEFAULT_AVATAR_CONFIG,
    seed: 'long',
    hair: 'long05',
    hairColor: '#e2c178',
    skinColor: '#f3d0b5',
    shirtColor: '#14b8a6',
    eyes: 'variant10',
  },
  {
    ...DEFAULT_AVATAR_CONFIG,
    seed: 'curly',
    hair: 'long22',
    hairColor: '#1f1a17',
    skinColor: '#6b4128',
    shirtColor: '#ef4444',
    eyes: 'variant24',
    mouth: 'variant20',
  },
  {
    ...DEFAULT_AVATAR_CONFIG,
    seed: 'very-long',
    hair: 'long06',
    hairColor: '#b8432f',
    skinColor: '#fbe4d5',
    shirtColor: '#22c55e',
    eyes: 'variant05',
  },
];

interface Row {
  key: string;
  cells: SafeHtml[];
}

@Component({
  selector: 'sb-avatar-collections',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      style="display:flex; flex-direction:column; gap:8px; font:12px sans-serif"
    >
      @for (row of rows(); track row.key) {
        <div style="display:flex; align-items:center; gap:8px">
          <div style="width:140px">
            <b>{{ row.key }}</b>
          </div>
          @for (svg of row.cells; track $index) {
            <div
              [innerHTML]="svg"
              [style.width.px]="size()"
              [style.height.px]="size()"
              style="background:#fff"
            ></div>
          }
        </div>
      }
    </div>
  `,
})
class AvatarCollections {
  readonly size = input(192);
  private readonly sanitizer = inject(DomSanitizer);

  protected rows(): Row[] {
    return Object.keys(AVATAR_PART_ART).map((key) => {
      const slot = key.split('.')[0].toUpperCase();
      return {
        key,
        cells: CONFIGS.map((c, i) => {
          const svg = renderAvatarSvg(
            c,
            { [slot]: { spriteAssetId: `part:${key}` } },
            { idPrefix: `col-${key.replace(/\W/g, '-')}-${i}-` },
          ).replace('<svg ', '<svg width="100%" height="100%" ');
          // Our own generated markup (no user input), trusted for the story.
          return this.sanitizer.bypassSecurityTrustHtml(svg);
        }),
      };
    });
  }
}

const meta: Meta<AvatarCollections> = {
  title: 'Avatar/Collections',
  component: AvatarCollections,
  argTypes: { size: { control: 'number' } },
  render: (args) => ({
    props: args,
    template: `<sb-avatar-collections [size]="size" />`,
  }),
};
export default meta;
type Story = StoryObj<AvatarCollections>;

export const ContactSheet: Story = { args: { size: 192 } };
