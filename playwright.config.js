import { defineConfig } from '@playwright/test';

const PORT = 4173;
const capture = process.env.CAPTURE === '1';

export default defineConfig({
  testDir: 'tests/browser',
  // Screenshot captures run on demand only: CAPTURE=1 npx playwright test capture
  testMatch: capture ? /capture\.spec\.js/ : /(?<!capture)\.spec\.js$/,
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: `http://127.0.0.1:${PORT}` },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  webServer: {
    command: `node tests/server/serve.js ${PORT}`,
    url: `http://127.0.0.1:${PORT}/healthz`,
    reuseExistingServer: false,
  },
});
