import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { WorkflowPanel } from './WorkflowPanel';
import { createWorkflow, type Workflow } from './workflow';

const workflow: Workflow = {
  ...createWorkflow(),
  id: 'stretch-reminder',
  last_run: { status: 'completed', started_at: '2026-08-24T08:00:00+10:00', finished_at: '2026-08-24T08:00:08+10:00' },
  name: 'Weekday stretch',
  next_run: '2026-08-25T15:00:00+10:00',
  when: { cron: { expression: '0 15 * * 1-5', timezone: 'Australia/Melbourne' } },
};

const meta = {
  title: 'Settings/Workflow',
  component: WorkflowPanel,
  decorators: [(Story) => <div className="settings-story"><Story /></div>],
  args: { onRunNow: async () => [workflow], onSave: async (saved) => saved, workflows: [workflow] },
} satisfies Meta<typeof WorkflowPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Empty: Story = { args: { workflows: [] } };

export const AwaitingAcknowledgement: Story = {
  args: {
    workflows: [{
      ...workflow,
      steps: [{ ollie_ask: { text: 'Did you take a stretch?', acknowledgement_label: 'Got it', expires_in: '30m' } }],
      last_run: { status: 'awaiting_acknowledgement', started_at: '2026-08-24T15:00:00+10:00' },
    }],
  },
};

export const AddsAcknowledgement: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: '+ Ask for acknowledgement' }));
    await expect(canvas.getAllByRole('option', { name: 'Ask for acknowledgement' }).at(-1)).toBeTruthy();
    await userEvent.click(canvas.getByRole('button', { name: 'Preview YAML' }));
    await expect(canvas.getByLabelText('Workflow YAML')).toHaveTextContent('ollie_ask:');
  },
};
