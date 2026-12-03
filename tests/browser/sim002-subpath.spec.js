import { test, expect } from '@playwright/test';
import { VIEWPORTS, SUBPATH_BASE, watch, tid } from './helpers.js';
import { openSim, setSpeed, waitForPhase } from './sim002-helpers.js';

for (const vp of VIEWPORTS) {
  test.describe(`SIM-002 subpath at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('works from a subpath: every request stays under the prefix', async ({ page }) => {
      const problems = watch(page);
      const urls = [];
      page.on('request', (r) => urls.push(r.url()));
      await openSim(page, { base: SUBPATH_BASE });
      await setSpeed(page, 100);
      await tid(page, 'launch').click();
      await waitForPhase(page, 'arrived');
      expect(problems).toEqual([]);
      expect(urls.length).toBeGreaterThan(8);
      for (const url of urls) expect(url.startsWith(SUBPATH_BASE), url).toBe(true);
    });
  });
}
