import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { TestMessagePanel } from './TestMessagePanel';

const meta = {
  title: 'Settings/Test Message',
  component: TestMessagePanel,
  decorators: [
    (Story) => (
      <div className="settings-story">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TestMessagePanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {
  args: {
    onSend: () => undefined,
  },
};

export const ValidationError: Story = {
  args: {
    onSend: () => undefined,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('textbox', { name: 'What should Ollie say?' });
    await userEvent.clear(input);
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    await expect(canvas.getByRole('alert')).toHaveTextContent('Write a message for Ollie first.');
  },
};

export const Sending: Story = {
  args: {
    onSend: () => new Promise(() => undefined),
  },
};

export const Success: Story = {
  args: {
    onSend: () => Promise.resolve(),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    await expect(canvas.getByText('Message queued')).toBeVisible();
  },
};

export const SendError: Story = {
  args: {
    onSend: () => Promise.reject(new Error('Native bridge unavailable')),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    await expect(canvas.getByRole('alert')).toHaveTextContent(
      'Ollie could not send that message. Please try again.',
    );
  },
};
