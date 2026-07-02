import type { Meta, StoryObj } from '@storybook/angular';
import { DailyGoalStep } from './daily-goal-step.js';

const meta: Meta<DailyGoalStep> = {
  title: 'Organisms/DailyGoalStep',
  component: DailyGoalStep,
  render: (args) => ({ props: args, template: `<cdf-daily-goal-step [value]="value" />` }),
};
export default meta;
type Story = StoryObj<DailyGoalStep>;

export const DefaultRegular: Story = { args: { value: 20 } };
export const Intense: Story = { args: { value: 50 } };
