import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button, IconButton, StatusMessage } from './components';

const meta = {
  title: 'Foundations/Ollie system',
  component: Button,
  decorators: [(Story) => <main className="foundations-story"><Story /></main>],
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ControlsAndFeedback: Story = {
  render: () => (
    <div className="foundations-story__stack">
      <header><p className="eyebrow">Foundation contract</p><h1>Quiet, deliberate building blocks</h1><p>4px rhythm, semantic colour, and visible feedback across Ollie’s settings and pet controls.</p></header>
      <div className="foundations-story__row"><Button>Primary action</Button><Button variant="secondary">Secondary action</Button><Button variant="ghost">Ghost action</Button><Button size="compact">Compact</Button><IconButton aria-label="More actions">•••</IconButton><Button disabled>Disabled</Button><Button loading>Saving</Button></div>
      <StatusMessage tone="success">Preferences saved. Ollie will use this spot next time.</StatusMessage>
      <StatusMessage tone="warning">This reminder needs a valid schedule before it can run.</StatusMessage>
      <StatusMessage tone="danger">Ollie could not save that preference. Try again.</StatusMessage>
    </div>
  ),
};
