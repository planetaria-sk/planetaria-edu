import { defineConfig } from '@playwright/test';

export const ROOT_PORT = 4173; // repository root served at /
export const SUBPATH_PORT = 4174; // repository root served only under /sub/path/
const capture = process.env.CAPTURE === '1';

export default defineConfig({
  testDir: 'tests/browser',
  // Screenshot captures run on demand only: CAPTURE=1 npx playwright test
  testMatch: capture ? /capture\.spec\.js$/ : /(?<!capture)\.spec\.js$/,
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: `http://127.0.0.1:${ROOT_PORT}` },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  webServer: [
    {
      command: `node tests/server/serve.js ${ROOT_PORT}`,
      url: `http://127.0.0.1:${ROOT_PORT}/healthz`,
      reuseExistingServer: false,
    },
    {
      command: `node tests/server/serve.js ${SUBPATH_PORT} /sub/path/`,
      url: `http://127.0.0.1:${SUBPATH_PORT}/healthz`,
      reuseExistingServer: false,
    },
  ],
});
