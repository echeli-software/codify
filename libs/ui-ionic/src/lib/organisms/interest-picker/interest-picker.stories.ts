import type { Meta, StoryObj } from '@storybook/angular';
import { InterestPicker, type InterestTopic } from './interest-picker.js';

const TOPICS: InterestTopic[] = [
  { slug: 'frontend', name: 'Frontend', iconName: 'apps' },
  { slug: 'ai-llms', name: 'AI & LLMs', iconName: 'sparkles' },
  { slug: 'mobile', name: 'Mobile', iconName: 'apps-outline' },
];

const meta: Meta<InterestPicker> = {
  title: 'Organisms/InterestPicker',
  component: InterestPicker,
  render: (args) => ({ props: args, template: `<cdf-interest-picker [topics]="topics" [selected]="selected" />` }),
};
export default meta;
type Story = StoryObj<InterestPicker>;

export const Default: Story = { args: { topics: TOPICS, selected: [] } };
export const WithSelection: Story = { args: { topics: TOPICS, selected: ['frontend'] } };
