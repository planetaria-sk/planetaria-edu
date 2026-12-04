import { test, expect } from '@playwright/test';
import { SUBPATH_BASE, watch } from './helpers.js';
import { SHOWN, openSim, toFilled } from './sim015-helpers.js';

test('SIM-015 works from a subpath: every request stays under the prefix', async ({ page }) => {
  const problems = watch(page);
  const requested = [];
  page.on('request', (r) => requested.push(r.url()));
  await openSim(page, { base: SUBPATH_BASE });
  await toFilled(page);
  await expect(page.locator('[data-testid^="cutout-"]:visible')).toHaveCount(SHOWN);
  expect(requested.some((u) => u.endsWith('esahubble-heic0406a.jpg'))).toBe(true);
  expect(requested.filter((u) => !u.startsWith(SUBPATH_BASE) && !u.startsWith('data:'))).toEqual(
    [],
  );
  expect(problems).toEqual([]);
});
