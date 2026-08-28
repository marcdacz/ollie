import { expect, test } from 'playwright/test';

test('Ollie foundations preserve spacing and feedback hierarchy', async ({ page }) => {
  await page.goto('/iframe.html?id=foundations-ollie-system--controls-and-feedback&viewMode=story');
  await expect(page.getByRole('heading', { name: 'Quiet, deliberate building blocks' })).toBeVisible();
  await expect(page).toHaveScreenshot('foundations.png', { animations: 'disabled', fullPage: true });
});
