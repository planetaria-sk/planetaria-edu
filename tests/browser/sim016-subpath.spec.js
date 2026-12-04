import { test, expect } from '@playwright/test';
import { SUBPATH_BASE, watch } from './helpers.js';
import { openSim, holdAt } from './sim016-helpers.js';

test('SIM-016 works from a subpath: every request stays under the prefix', async ({ page }) => {
  const problems = watch(page);
  const urls = [];
  page.on('request', (r) => urls.push(r.url()));
  await openSim(page, { base: SUBPATH_BASE });
  await holdAt(page, 150);
  expect(problems).toEqual([]);
  expect(urls.some((url) => url.endsWith('nasa-tess-first-light-crop.png'))).toBe(true);
  for (const url of urls) {
    expect(url.startsWith(SUBPATH_BASE) || url.startsWith('data:'), url).toBe(true);
  }
});
