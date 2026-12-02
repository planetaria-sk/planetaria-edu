import { test, expect } from '@playwright/test';
import { SUBPATH_BASE, watch, tid } from './helpers.js';
import { openSim, waitForPhase } from './sim001-helpers.js';

test('SIM-001 works from a subpath: every request stays under the prefix', async ({ page }) => {
  const problems = watch(page);
  const urls = [];
  page.on('request', (r) => urls.push(r.url()));
  await openSim(page, { base: SUBPATH_BASE });
  await tid(page, 'send').click();
  await waitForPhase(page, 'received');
  expect(problems).toEqual([]);
  expect(urls.length).toBeGreaterThan(8);
  for (const url of urls) expect(url.startsWith(SUBPATH_BASE), url).toBe(true);
});
