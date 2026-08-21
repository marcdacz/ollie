import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';
import { defaultCatPreferences } from './cat';
import { PetPreferencesPanel } from './PetPreferencesPanel';

const meta = {
  title: 'Settings/Pet preferences',
  component: PetPreferencesPanel,
  decorators: [
    (Story) => <div className="settings-story"><Story /></div>,
  ],
  args: { onChange: () => undefined, preferences: defaultCatPreferences },
} satisfies Meta<typeof PetPreferencesPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

function InteractivePreferences() {
  const [preferences, setPreferences] = useState(defaultCatPreferences);
  return <PetPreferencesPanel onChange={setPreferences} preferences={preferences} />;
}

export const Default: Story = { render: () => <InteractivePreferences /> };

export const BottomLeftAndMidnight: Story = {
  render: () => <InteractivePreferences />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('radio', { name: 'Bottom left' }));
    await userEvent.click(canvas.getByRole('radio', { name: 'Midnight' }));
    await expect(canvas.getByRole('radio', { name: 'Bottom left' })).toBeChecked();
    await expect(canvas.getByRole('radio', { name: 'Midnight' })).toBeChecked();
  },
};

export const Disabled: Story = { args: { disabled: true } };
