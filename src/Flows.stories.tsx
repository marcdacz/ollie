import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import type { OllieDesktopApi } from './desktop';
import App from './App';

const meta = {
  title: 'Flows',
  component: App,
} satisfies Meta<typeof App>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ManualTestMessage: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('textbox', { name: 'What should Ollie say?' });
    await userEvent.clear(input);
    await userEvent.type(input, 'Time to stretch your shoulders.');
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));

    await waitFor(
      () => expect(canvas.getByRole('status')).toHaveTextContent('Time to stretch your shoulders.'),
      { timeout: 1000 },
    );
  },
};

export const DragDropDeparture: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const pet = canvas.getByRole('button', { name: 'Move Ollie' });

    await userEvent.pointer([
      { keys: '[MouseLeft>]', target: pet },
      { coords: { x: 220, y: 260 } },
      { keys: '[/MouseLeft]' },
    ]);

    await waitFor(() => expect(canvas.queryByRole('button', { name: 'Move Ollie' })).toBeNull(), {
      timeout: 2500,
    });
  },
};

const placementCalls: Array<{ x: number; y: number }> = [];

const rememberedPlacementApi: OllieDesktopApi = {
  getPetPlacement: async () => ({ x: 28, y: 84 }),
  hidePet: async () => undefined,
  presentPetMessage: async () => undefined,
  startPetDrag: async () => undefined,
  savePetPlacement: async (position) => {
    placementCalls.push(position);
  },
};

export const NativePlacementRecovery: Story = {
  args: { desktop: rememberedPlacementApi },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const pet = await canvas.findByRole('button', { name: 'Move Ollie' });

    await waitFor(() =>
      expect(pet.closest('[data-testid="pet-anchor"]')).toHaveAttribute(
        'style',
        expect.stringContaining('left: 28%'),
      ),
    );

    await userEvent.pointer([
      { keys: '[MouseLeft>]', target: pet },
      { coords: { x: 300, y: 500 } },
      { keys: '[/MouseLeft]' },
    ]);

    await waitFor(() => expect(placementCalls.length).toBeGreaterThan(0));
  },
};
