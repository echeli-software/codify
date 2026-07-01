import type { Meta, StoryObj } from '@storybook/angular';
import { NotificationOptInStep } from './notification-opt-in-step.js';

const meta: Meta<NotificationOptInStep> = {
  title: 'Organisms/NotificationOptInStep',
  component: NotificationOptInStep,
  render: () => ({ template: `<cdf-notification-opt-in-step />` }),
};
export default meta;
type Story = StoryObj<NotificationOptInStep>;
export const Default: Story = {};
