import { test, expect } from '@playwright/test';
import { VIEWPORTS, SUBPATH_BASE, watch } from './helpers.js';
import { PERIOD, openSim, scrubTo, value } from './sim003-helpers.js';

for (const vp of VIEWPORTS) {
  test.describe(`SIM-003 subpath at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('works from a subpath: every request stays under the prefix', async ({ page }) => {
      const problems = watch(page);
      const urls = [];
      page.on('request', (r) => urls.push(r.url()));
      await openSim(page, { base: SUBPATH_BASE });
      await scrubTo(page, PERIOD);
      await expect(value(page, 'ratio')).toHaveText('1.000');
      expect(problems).toEqual([]);
      expect(urls.length).toBeGreaterThan(8);
      for (const url of urls) expect(url.startsWith(SUBPATH_BASE), url).toBe(true);
    });
  });
}
