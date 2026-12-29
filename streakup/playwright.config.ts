import { defineConfig } from '@playwright/test';

// Runs against the exported web build: npm run build:web && npm run e2e
export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: 'http://localhost:4173', viewport: { width: 390, height: 844 } },
  webServer: { command: 'node scripts/serve.mjs', url: 'http://localhost:4173', reuseExistingServer: true },
  reporter: 'line',
});
