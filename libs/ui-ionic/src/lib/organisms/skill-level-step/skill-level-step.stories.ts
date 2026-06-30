import type { Meta, StoryObj } from '@storybook/angular';
import { SkillLevelStep } from './skill-level-step.js';

const meta: Meta<SkillLevelStep> = {
  title: 'Organisms/SkillLevelStep',
  component: SkillLevelStep,
  render: (args) => ({ props: args, template: `<cdf-skill-level-step [value]="value" />` }),
};
export default meta;
type Story = StoryObj<SkillLevelStep>;

export const Unset: Story = { args: { value: null } };
export const SomeSelected: Story = { args: { value: 'SOME' } };
