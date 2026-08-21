import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';
import { TestMessagePanel } from './TestMessagePanel';

const meta = {
  title: 'Settings/Test message',
  component: TestMessagePanel,
  decorators: [
    (Story) => <div className="settings-story"><Story /></div>,
  ],
  args: { onSend: () => undefined },
} satisfies Meta<typeof TestMessagePanel>;

export default meta;
type Story = StoryObj<typeof meta>;

function InteractiveTestMessage() {
  const [sent, setSent] = useState<{ message: string; requiresAcknowledgement: boolean } | null>(null);

  return (
    <>
      <TestMessagePanel onSend={(message, requiresAcknowledgement) => setSent({ message, requiresAcknowledgement })} />
      {sent ? <p role="status">{sent.requiresAcknowledgement ? 'Acknowledgement requested.' : 'Message sent.'}</p> : null}
    </>
  );
}

export const Default: Story = { render: () => <InteractiveTestMessage /> };

export const RequiresAcknowledgement: Story = {
  render: () => <InteractiveTestMessage />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText('What should Ollie say?'), 'Please confirm this reminder.');
    await userEvent.click(canvas.getByLabelText('Require acknowledgement'));
    await userEvent.click(canvas.getByRole('button', { name: 'Show' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Acknowledgement requested.');
  },
};
