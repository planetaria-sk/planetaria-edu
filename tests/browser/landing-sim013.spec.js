import { test, expect } from '@playwright/test';
import { VIEWPORTS, SUBPATH_BASE, SK, watch, tid } from './helpers.js';
import { SLUG } from './sim013-helpers.js';

for (const vp of VIEWPORTS) {
  test.describe(`landing page and SIM-013 at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const [name, base] of [
      ['root', '/'],
      ['subpath', SUBPATH_BASE],
    ]) {
      test(`${name}: the link stands among the simulations and reaches the page`, async ({
        page,
      }) => {
        const problems = watch(page);
        await page.goto(`${base}site/index.html`);
        const link = tid(page, 'list-published').locator(`a[href="simulations/${SLUG}/"]`);
        await expect(link).toHaveCount(1, { timeout: 2000 });
        await expect(link).toHaveText(SK['landing.link.sim013'] ?? 'missing');
        await expect(tid(page, 'list-reserved').locator(`a[href*="${SLUG}"]`)).toHaveCount(0);
        await link.press('Enter');
        await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
        await expect(page.locator('h1')).toHaveText(SK['sim013.title']);
        expect(problems).toEqual([]);
      });
    }
  });
}
