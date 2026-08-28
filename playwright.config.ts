import { defineConfig } from 'playwright/test';

export default defineConfig({
  testDir: './tests/visual',
  snapshotPathTemplate: '{testDir}/{testFilePath}-snapshots/{arg}{ext}',
  use: {
    baseURL: 'http://127.0.0.1:6006',
    viewport: { width: 960, height: 720 },
  },
  webServer: {
    command: 'npm run storybook -- --ci',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    url: 'http://127.0.0.1:6006',
  },
});
