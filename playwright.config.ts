import { defineConfig } from '@playwright/test';

const E2E_PORT = 3100;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${E2E_PORT}`,
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  },
  webServer: {
    command: `tsx tests/e2e/demoServer.ts`,
    url: `http://localhost:${E2E_PORT}/api/health`,
    env: { E2E_PORT: String(E2E_PORT), WIX_API_KEY: 'e2e-made-up-key-IST.must-never-appear' },
    reuseExistingServer: false,
  },
});
