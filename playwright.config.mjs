import { defineConfig, devices } from '@playwright/test';

// BASE_URL points the smoke test at a deployed copy, such as https://rcia.app after a deploy; without it the test
// serves this folder itself.
const live = process.env.BASE_URL;

export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.mjs',
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: live || 'http://127.0.0.1:4173', ...devices['Pixel 7'] },
  webServer: live ? undefined : {
    command: 'node tests/serve.mjs 4173',
    url: 'http://127.0.0.1:4173/index.html',
    reuseExistingServer: false
  }
});
