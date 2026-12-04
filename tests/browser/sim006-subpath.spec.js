import { test, expect } from '@playwright/test';
import { VIEWPORTS, SUBPATH_BASE, watch } from './helpers.js';
import { openSim, holdAt } from './sim006-helpers.js';

for (const vp of VIEWPORTS) {
  test.describe(`SIM-006 subpath at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('works from a subpath: every request stays under the prefix', async ({ page }) => {
      const problems = watch(page);
      const urls = [];
      page.on('request', (r) => urls.push(r.url()));
      await openSim(page, { base: SUBPATH_BASE });
      await holdAt(page, 1);
      const image = page.locator('[data-region="image"] img');
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate((i) => i.naturalWidth)).toBeGreaterThan(0);
      expect(problems).toEqual([]);
      expect(urls.some((url) => url.endsWith('.jpg'))).toBe(true);
      for (const url of urls) expect(url.startsWith(SUBPATH_BASE), url).toBe(true);
    });
  });
}
