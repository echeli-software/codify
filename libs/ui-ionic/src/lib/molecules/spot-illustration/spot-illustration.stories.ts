import type { Meta, StoryObj } from '@storybook/angular';
import { SPOT_SCENES } from './scenes.js';
import { SpotIllustration } from './spot-illustration.js';

const meta: Meta<SpotIllustration> = {
  title: 'Molecules/SpotIllustration',
  component: SpotIllustration,
  argTypes: {
    scene: { control: 'select', options: [...SPOT_SCENES] },
  },
};
export default meta;
type Story = StoryObj<SpotIllustration>;

export const Single: Story = {
  args: { scene: 'empty' },
};

const gallery: Story = {
  render: () => ({
    props: { scenes: SPOT_SCENES },
    template: `
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:16px;padding:16px;background:var(--cdf-color-bg);color:var(--cdf-color-text)">
        @for (s of scenes; track s) {
          <figure style="margin:0;display:flex;flex-direction:column;align-items:center;gap:4px">
            <cdf-spot-illustration [scene]="s" />
            <figcaption style="font-size:12px">{{ s }}</figcaption>
          </figure>
        }
      </div>
    `,
  }),
};

export const AllScenesLight: Story = { ...gallery, globals: { theme: 'light' } };
export const AllScenesDark: Story = { ...gallery, globals: { theme: 'dark' } };
