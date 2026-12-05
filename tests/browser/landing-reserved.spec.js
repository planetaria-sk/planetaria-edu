import { test, expect } from '@playwright/test';
import { VIEWPORTS, SUBPATH_BASE, SK, watch, tid } from './helpers.js';
import { RESERVED, noOverflow } from './reserved-helpers.js';

const PUBLISHED = [
  'earth-mars-communication',
  'hohmann-transfer',
  'kepler-second-law',
  'newton-cannon',
  'planetary-transits',
  'supernova-refsdal',
  'gravitational-lens',
  'geocentric-heliocentric',
  'mars-retrograde-motion',
  'jupiter-moons',
  'galaxy-rotation-curves',
  'image-cutouts',
  'star-field-transits',
];
const hrefs = (links) => links.evaluateAll((all) => all.map((a) => a.getAttribute('href')));

for (const vp of VIEWPORTS) {
  test.describe(`home page list at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const [name, base] of [
      ['root', '/'],
      ['subpath', SUBPATH_BASE],
    ]) {
      test(`${name}: fourteen simulations, published and reserved told apart`, async ({ page }) => {
        const problems = watch(page);
        await page.goto(`${base}site/index.html`);
        const reserved = tid(page, 'list-reserved').locator('a');
        await expect(reserved).toHaveCount(1, { timeout: 2000 });
        await expect(page.locator('h2')).toHaveText([
          SK['landing.group.published'],
          SK['landing.group.reserved'],
        ]);
        // Each list is named by its own heading, which is seen above it.
        let below = 0;
        for (const [key, slugs] of [
          ['landing.group.published', PUBLISHED],
          ['landing.group.reserved', RESERVED.map(({ slug }) => slug)],
        ]) {
          const list = page.getByRole('list', { name: SK[key], exact: true });
          expect(await hrefs(list.locator('a'))).toEqual(
            slugs.map((slug) => `simulations/${slug}/`),
          );
          const heading = page.getByRole('heading', { name: SK[key], exact: true });
          await expect(heading).toBeVisible();
          const head = await heading.boundingBox();
          const items = await list.boundingBox();
          expect(head.y).toBeGreaterThanOrEqual(below);
          expect(items.y).toBeGreaterThanOrEqual(head.y + head.height);
          below = items.y + items.height;
        }
        await expect(reserved).toHaveText(RESERVED.map(({ slug }) => SK[`reserved.${slug}.title`]));
        await expect(page.locator('a')).toHaveCount(14);
        expect(await noOverflow(page)).toBe(true);
        expect(problems).toEqual([]);
      });

      test(`${name}: every reserved link reaches its page`, async ({ page }) => {
        const problems = watch(page);
        await page.goto(`${base}site/index.html`);
        await expect(tid(page, 'list-reserved').locator('a')).toHaveCount(1, { timeout: 2000 });
        for (const { slug } of RESERVED) {
          await page.goto(`${base}site/index.html`);
          await page.locator(`a[href="simulations/${slug}/"]`).press('Enter');
          await expect(page.locator('h1')).toHaveText(SK[`reserved.${slug}.title`]);
          await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
        }
        expect(problems).toEqual([]);
      });
    }
  });
}
