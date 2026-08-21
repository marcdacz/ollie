import type { Meta, StoryObj } from '@storybook/react-vite';
import { PeekingCat } from './PeekingCat';

const meta = {
  title: 'Pet/Peeking Cat',
  component: PeekingCat,
  decorators: [
    (Story) => (
      <div className="cat-preview cat-preview--bottom-right">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PeekingCat>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FullRoutine: Story = {
  args: { theme: 'apricot' },
  parameters: {
    docs: { description: { story: 'Hidden → peek → two left-to-right eye rolls → look straight → blink → two eye rolls → hide.' } },
  },
};
export const Hidden: Story = { args: { motion: 'hidden', theme: 'apricot' } };
export const Peeking: Story = { args: { motion: 'peeking', theme: 'apricot' } };
export const Rolling: Story = { args: { motion: 'rolling', theme: 'apricot' } };
export const LookingStraight: Story = { args: { motion: 'looking-straight', theme: 'apricot' } };
export const Blinking: Story = { args: { motion: 'blinking', theme: 'apricot' } };
export const Midnight: Story = { args: { motion: 'looking-straight', theme: 'midnight' } };
export const Sage: Story = { args: { motion: 'looking-straight', theme: 'sage' } };
export const ReducedMotion: Story = {
  args: { motion: 'looking-straight', theme: 'apricot' },
  parameters: { chromatic: { disableSnapshot: false } },
};
