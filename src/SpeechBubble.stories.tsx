import type { Meta, StoryObj } from '@storybook/react-vite';
import { SpeechBubble } from './SpeechBubble';

const meta = {
  title: 'Pet Surface/Speech Bubble',
  component: SpeechBubble,
  decorators: [
    (Story) => (
      <div className="speech-bubble-story">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SpeechBubble>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ShortMessage: Story = {
  args: {
    message: 'Water break?',
  },
};

export const LongMessageAtScreenEdge: Story = {
  args: {
    message:
      'You have been focused for a while. Stand up, stretch your shoulders, and give your eyes a small reset.',
  },
};

export const LeftOfPet: Story = {
  args: {
    message: 'I make room when Ollie is near the right edge.',
    side: 'left',
  },
};

export const BesideMouth: Story = {
  args: {
    message: 'I line up beside Ollie when there is something to say.',
  },
};

export const ReducedMotion: Story = {
  args: {
    message: 'This message fades in and out without travel or scale.',
  },
};
