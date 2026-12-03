import { test, expect } from '@playwright/test';
import { VIEWPORTS, SUBPATH_BASE, SK, watch, tid } from './helpers.js';

for (const vp of VIEWPORTS) {
  test.describe(`landing page and SIM-002 at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const [name, base] of [
      ['root', '/'],
      ['subpath', SUBPATH_BASE],
    ]) {
      test(`${name}: links to both simulations, the second one reaches SIM-002`, async ({
        page,
      }) => {
        const problems = watch(page);
        await page.goto(`${base}site/index.html`);
        await expect(tid(page, 'link-sim001')).toBeVisible();
        const link = tid(page, 'link-sim002');
        await expect(link).toHaveCount(1, { timeout: 2000 });
        await expect(link).toHaveText(SK['landing.link.sim002']);
        await expect(link).toHaveAttribute('href', 'simulations/hohmann-transfer/');
        await link.press('Enter');
        await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
        await expect(page.locator('h1')).toHaveText(SK['sim002.title']);
        expect(problems).toEqual([]);
      });
    }
  });
}
