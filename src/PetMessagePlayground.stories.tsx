import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { PetMessagePlayground } from './PetMessagePlayground';

const meta = {
  title: 'Pet/Custom message',
  component: PetMessagePlayground,
} satisfies Meta<typeof PetMessagePlayground>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const message = canvas.getByLabelText('Test message');
    await userEvent.clear(message);
    await userEvent.type(message, 'Meeting in five minutes.');
    await userEvent.click(canvas.getByRole('button', { name: 'Show message' }));
    await expect(canvas.getByTestId('pet-speech-bubble')).toHaveTextContent('Meeting in five minutes.');

    await userEvent.click(canvas.getByRole('radio', { name: 'Bottom left' }));
    await expect(canvas.getByTestId('pet-speech-bubble')).toHaveClass('pet-speech-bubble--tail-bottom');
  },
};
