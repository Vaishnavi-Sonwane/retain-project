import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

// Use the managed app workflow through the shared proxy, never a duplicate server.
// Supply E2E_BASE_URL for another running environment (including a path prefix).
const systemChromium = '/repl/tools/bin/chromium';
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 2,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  outputDir: '../../generated-artifacts/retention-e2e/results',
  reporter: [
    ['list'],
    ['html', { outputFolder: '../../generated-artifacts/retention-e2e/report', open: 'never' }],
  ],
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:80/',
    viewport: { width: 1440, height: 1000 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
        (existsSync(systemChromium) ? systemChromium : undefined),
      args: ['--no-sandbox'],
    },
  },
});
