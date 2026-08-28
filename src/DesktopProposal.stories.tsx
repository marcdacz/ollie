import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { DesktopProposal } from './DesktopProposal';

const meta = {
  title: 'Desktop proposal/App shell',
  component: DesktopProposal,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof DesktopProposal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Dashboard: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('heading', { name: 'Upcoming' })).toBeVisible();
    await expect(canvas.getByRole('heading', { name: 'Recent activity' })).toBeVisible();
    await expect(canvas.queryByText('Ideas for Ollie')).not.toBeInTheDocument();
    await expect(canvas.queryByText('Awaiting acknowledgement')).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Create workflow' }));
    await expect(canvas.getByRole('heading', { name: 'Workflows' })).toBeVisible();
  },
};
export const Workflows: Story = { args: { initialScreen: 'workflows' } };
export const WorkflowAuthoring: Story = {
  args: { initialScreen: 'workflows' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'New workflow' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Add step' }));
    await userEvent.type(canvas.getByPlaceholderText('Search commands'), 'condition');
    await userEvent.click(within(canvas.getByLabelText('Add a step')).getByRole('button', { name: /If condition/ }));
    await expect(canvas.getAllByText('If condition')).toHaveLength(2);
    await userEvent.click(canvas.getAllByRole('button', { name: 'Edit Say something' })[0]);
    await expect(canvas.getByRole('complementary', { name: 'Edit step' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Update step' }));
    await expect(canvas.getByRole('button', { name: 'Step updated' })).toBeVisible();
  },
};
export const WorkflowDetailsKeyboardEditing: Story = {
  args: { initialScreen: 'workflows' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Edit Weekday stretch' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Edit workflow details' }));
    const name = canvas.getByRole('textbox', { name: 'Workflow name' });
    await userEvent.clear(name);
    await userEvent.type(name, 'Morning stretch');
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByRole('heading', { name: 'Morning stretch' })).toBeVisible();

    await userEvent.click(canvas.getByRole('button', { name: 'Edit workflow details' }));
    await userEvent.clear(canvas.getByRole('textbox', { name: 'Workflow name' }));
    await userEvent.type(canvas.getByRole('textbox', { name: 'Workflow name' }), 'Discarded change');
    await userEvent.keyboard('{Escape}');
    await expect(canvas.getByRole('heading', { name: 'Morning stretch' })).toBeVisible();
  },
};
export const General: Story = {
  args: { initialScreen: 'settings' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('tab', { name: 'General' })).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Use light theme' }));
    await expect(canvas.getByRole('checkbox', { name: 'Use light theme' })).toBeChecked();
    await userEvent.click(canvas.getByRole('radio', { name: 'Midnight' }));
    await expect(canvas.getByRole('radio', { name: 'Midnight' })).toBeChecked();
    await userEvent.click(canvas.getByRole('button', { name: 'Show Ollie' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Ollie is saying hello.');
  },
};

export const LightTheme: Story = {
  args: { initialScreen: 'settings', initialTheme: 'light' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('checkbox', { name: 'Use light theme' })).toBeChecked();
    await userEvent.click(canvas.getByRole('tab', { name: 'Integrations' }));
    await expect(canvas.getByText('Connected')).toBeVisible();
  },
};

export const Integrations: Story = {
  args: { initialScreen: 'settings' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('tab', { name: 'Integrations' }));
    await expect(canvas.getByRole('heading', { name: 'Integrations' })).toBeVisible();
    await expect(canvas.getByText('GPT-5.2 · API key stored on this Mac')).toBeVisible();
  },
};
export const NavigationAndSave: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Workflows' }));
    await expect(canvas.getByRole('heading', { name: 'Workflows' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Edit Weekday stretch' }));
    await userEvent.click(canvas.getByRole('tab', { name: 'YAML' }));
    await expect(canvas.getByText(/name: Weekday stretch/)).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Settings' }));
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Start Ollie at login' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }));
    await expect(canvas.getAllByRole('button', { name: 'Saved' }).at(-1)).toBeVisible();
  },
};
