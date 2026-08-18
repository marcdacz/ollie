import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { PetSurface } from './PetSurface';
import { defaultPetPosition } from './pet';

const meta = {
  title: 'Pet Surface/Cat States',
  component: PetSurface,
  decorators: [
    (Story) => (
      <div className="storybook-stage">
        <Story />
      </div>
    ),
  ],
  args: {
    position: defaultPetPosition,
    state: 'idle',
  },
  parameters: {
    controls: { exclude: ['onPointerDown', 'onPointerMove', 'onPointerUp'] },
  },
} satisfies Meta<typeof PetSurface>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Hidden: Story = {
  args: { state: 'hidden' },
};

export const Arriving: Story = {
  args: { state: 'arriving' },
};

export const Idle: Story = {
  args: { state: 'idle' },
};

export const LiquidDetail: Story = {
  args: { state: 'idle' },
  parameters: {
    docs: {
      description: {
        story: 'The outer gel leads each motion; the tide, display, eyes, and crest glint follow in that order.',
      },
    },
  },
};

export const Held: Story = {
  args: { state: 'held' },
};

export const GentleDrop: Story = {
  args: { state: 'gentle-drop' },
};

export const Land: Story = {
  args: { state: 'land' },
};

export const Shake: Story = {
  args: { state: 'shake' },
};

export const Groom: Story = {
  args: { state: 'groom' },
};

export const Look: Story = {
  args: { state: 'look' },
};

export const Speaking: Story = {
  args: {
    message: 'Take a breath. You are doing well.',
    state: 'speaking',
  },
  play: async ({ canvasElement }) => {
    const bubble = canvasElement.querySelector('.speech-bubble');
    const pet = canvasElement.querySelector('[data-testid="pet-display"]');
    const bubbleBounds = bubble?.getBoundingClientRect();
    const petBounds = pet?.getBoundingClientRect();
    const faceLeft = petBounds?.left ?? 0;
    const faceRight = petBounds?.right ?? 0;
    const clearsFace =
      bubbleBounds != null &&
      (bubbleBounds.right <= faceLeft - 8 || bubbleBounds.left >= faceRight + 8);

    await expect(clearsFace).toBe(true);
  },
};

export const SpeakingAtRightEdge: Story = {
  args: {
    message: 'How are you, mate?',
    position: { x: 88, y: 88 },
    state: 'speaking',
  },
  play: async ({ canvasElement }) => {
    const bubble = canvasElement.querySelector('.speech-bubble');
    await expect(bubble).toHaveClass('speech-bubble--left');
  },
};

export const SpeakingAtTopEdge: Story = {
  args: {
    message: 'Time to stretch your shoulders.',
    position: { x: 13, y: 44 },
    state: 'speaking',
  },
  play: async ({ canvasElement }) => {
    const bubble = canvasElement.querySelector('.speech-bubble');
    await expect(bubble).toHaveClass('speech-bubble--right');
  },
};

export const SpeakingWithLongMessage: Story = {
  args: {
    message: 'Take a breath. You are doing well, and a short pause can help you reset.',
    position: { x: 44, y: 88 },
    state: 'speaking',
  },
  play: async ({ canvasElement }) => {
    const bubble = canvasElement.querySelector('.speech-bubble');
    const stageBounds = canvasElement.getBoundingClientRect();
    const bubbleBounds = bubble?.getBoundingClientRect();

    await expect(bubbleBounds?.left).toBeGreaterThanOrEqual(stageBounds.left + 16);
    await expect(bubbleBounds?.right).toBeLessThanOrEqual(stageBounds.right - 16);
  },
};

export const SpeakingAtTopRightWithLongMessage: Story = {
  args: {
    message: 'Take a breath. You are doing well, and a short pause can help you reset.',
    position: { x: 88, y: 44 },
    state: 'speaking',
  },
  play: async ({ canvasElement }) => {
    const bubble = canvasElement.querySelector('.speech-bubble');
    const stageBounds = canvasElement.getBoundingClientRect();
    const bubbleBounds = bubble?.getBoundingClientRect();

    await expect(bubbleBounds?.left).toBeGreaterThanOrEqual(stageBounds.left + 16);
    await expect(bubbleBounds?.right).toBeLessThanOrEqual(stageBounds.right - 16);
    await expect(bubbleBounds?.top).toBeGreaterThanOrEqual(stageBounds.top + 16);
    await expect(bubbleBounds?.bottom).toBeLessThanOrEqual(stageBounds.bottom - 16);
  },
};

export const JumpAway: Story = {
  args: { state: 'jump-away' },
};

export const ReducedMotion: Story = {
  args: {
    message: 'A calm hello, with less motion.',
    state: 'speaking',
  },
  parameters: {
    chromatic: { disableSnapshot: false },
  },
};
