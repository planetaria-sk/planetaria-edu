import { defineConfig } from '@playwright/test';

import {
  TEST_ROOT_PORT as ROOT_PORT,
  TEST_SUBPATH_PORT as SUBPATH_PORT,
} from './tests/browser/ports.js';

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
