import type { Meta, StoryObj } from '@storybook/angular';
import { LessonPath, type LessonPathNode } from './lesson-path.js';

const TYPES = ['reading', 'quiz', 'exercise', 'ai-prompt', 'scenario'] as const;

function nodes(done: number, total = 9, premiumFrom = 7): LessonPathNode[] {
  return Array.from({ length: total }, (_, i) => ({
    id: `l${i}`,
    title: `Lesson ${i + 1}: a title that can wrap`,
    subtitle: `${5 + (i % 3)} min`,
    type: i === total - 1 ? 'capstone' : TYPES[i % TYPES.length]!,
    status:
      i < done
        ? 'completed'
        : i === done
          ? 'current'
          : i >= premiumFrom
            ? 'premium'
            : 'available',
    isFree: i < 3,
    badge: i === 1 ? 'saved' : i === 2 ? 'pending' : null,
  }));
}

const meta: Meta<LessonPath> = {
  title: 'Organisms/LessonPath',
  component: LessonPath,
  render: (args) => ({
    props: args,
    template: `
      <div style="max-width: 390px; margin: 0 auto;">
        <cdf-lesson-path [nodes]="nodes" [selectedId]="selectedId" [phase]="phase" />
      </div>
    `,
  }),
};
export default meta;
type Story = StoryObj<LessonPath>;

export const JustStarted: Story = {
  args: { nodes: nodes(0), selectedId: 'l0', phase: 0 },
};

export const Midway: Story = {
  args: { nodes: nodes(4), selectedId: 'l4', phase: 0 },
};

export const AllDone: Story = {
  args: { nodes: nodes(9, 9, 99), selectedId: null, phase: 0 },
};
