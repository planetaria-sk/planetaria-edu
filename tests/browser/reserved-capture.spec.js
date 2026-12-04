// On-demand screenshots of the reserved pages and the home page (WORKFLOW step 3).
//   CAPTURE=1 npx playwright test reserved-capture
// Excluded from the normal run by playwright.config.js. Output is gitignored.
import { test, expect } from '@playwright/test';
import { mkdirSync, statSync } from 'node:fs';
import { RESERVED, openReserved } from './reserved-helpers.js';

const DIR = new URL('./screenshots/', import.meta.url).pathname;
const WIDTHS = [
  { w: 1440, h: 900 },
  { w: 390, h: 844 },
];

for (const { w, h } of WIDTHS) {
  test.describe(`capture the reserved pages at ${w}`, () => {
    test.use({ viewport: { width: w, height: h } });

    test('the home page and the reserved pages', async ({ page }) => {
      mkdirSync(DIR, { recursive: true });
      const snap = async (order, state) => {
        const path = `${DIR}${String(order).padStart(2, '0')}-c3-${state}-${w}.png`;
        await page.screenshot({ path, fullPage: true });
        expect(statSync(path).size).toBeGreaterThan(5000);
      };
      await page.goto('/site/index.html');
      await expect(page.locator('a')).toHaveCount(13);
      await snap(1, 'home');
      for (const [i, { slug }] of RESERVED.entries()) {
        await openReserved(page, slug);
        await snap(i + 2, slug);
      }
    });
  });
}
