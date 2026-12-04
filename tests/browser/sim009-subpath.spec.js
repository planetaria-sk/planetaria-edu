import { test, expect } from '@playwright/test';
import { VIEWPORTS, SUBPATH_BASE, watch, tid } from './helpers.js';
import { openSim } from './sim009-helpers.js';

for (const vp of VIEWPORTS) {
  test.describe(`SIM-009 subpath at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('works from a subpath: every request stays under the prefix', async ({ page }) => {
      const problems = watch(page);
      const urls = [];
      page.on('request', (r) => urls.push(r.url()));
      await openSim(page, { base: SUBPATH_BASE });
      await tid(page, 'play-toggle').click();
      await page.waitForFunction(() => window.sim009.clock.time > 0);
      expect(problems).toEqual([]);
      expect(urls.length).toBeGreaterThan(8);
      for (const url of urls) expect(url.startsWith(SUBPATH_BASE), url).toBe(true);
    });
  });
}
