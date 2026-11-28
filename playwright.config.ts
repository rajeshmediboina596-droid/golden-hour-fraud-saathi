import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT ?? 4173);

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'], browserName: 'chromium' } },
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } }, testMatch: /responsive/ },
  ],
  webServer: {
    command: 'node dist-server/index.js',
    url: `http://localhost:${PORT}/api/health`,
    env: { PORT: String(PORT), ANTHROPIC_API_KEY: '', SARVAM_API_KEY: '' },
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
