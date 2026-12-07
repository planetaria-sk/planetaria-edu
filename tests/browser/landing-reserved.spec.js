import { test, expect } from '@playwright/test';
import { VIEWPORTS, SUBPATH_BASE, SK, watch, tid } from './helpers.js';
import { RESERVED, noOverflow, templateOf } from './reserved-helpers.js';

const PUBLISHED = [
  'earth-mars-communication',
  'hohmann-transfer',
  'kepler-second-law',
  'newton-cannon',
  'planetary-transits',
  'supernova-refsdal',
  'cepheids-and-distance',
  'gravitational-lens',
  'geocentric-heliocentric',
  'mars-retrograde-motion',
  'jupiter-moons',
  'galaxy-rotation-curves',
  'angles-on-the-sky',
  'stellar-parallax',
  'image-cutouts',
  'star-field-transits',
  'cosmic-distance-ladder',
];
const hrefs = (links) => links.evaluateAll((all) => all.map((a) => a.getAttribute('href')));

for (const vp of VIEWPORTS) {
  test.describe(`home page list at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const [name, base] of [
      ['root', '/'],
      ['subpath', SUBPATH_BASE],
    ]) {
      test(`${name}: sixteen simulations, each answering`, async ({ page }) => {
        const problems = watch(page);
        await page.goto(`${base}site/index.html`);
        // A group is there only while it has a page: its heading and its list, named by it.
        const groups = [
          ['landing.group.published', PUBLISHED],
          ['landing.group.reserved', RESERVED.map(({ slug }) => slug)],
        ];
        const filled = groups.filter(([, slugs]) => slugs.length > 0);
        await expect(page.locator('h2:visible')).toHaveText(filled.map(([key]) => SK[key]));
        await expect(page.locator('ul:visible')).toHaveCount(filled.length);
        let below = 0;
        for (const [key, slugs] of filled) {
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
        if (RESERVED.length === 0) {
          await expect(page.getByText(SK['landing.group.reserved'])).toBeHidden();
        }
        await expect(tid(page, 'list-reserved').locator('a')).toHaveText(
          RESERVED.map(({ slug }) => SK[`reserved.${slug}.title`]),
        );
        await expect(page.locator('a')).toHaveCount(PUBLISHED.length + RESERVED.length);
        for (const link of await page.locator('a').all()) {
          const target = await link.evaluate((a) => a.href);
          expect((await page.request.get(target)).status(), target).toBe(200);
        }
        expect(await noOverflow(page)).toBe(true);
        expect(problems).toEqual([]);
      });

      test(`${name}: every reserved link reaches its page`, async ({ page }) => {
        const problems = watch(page);
        await page.goto(`${base}site/index.html`);
        await expect(tid(page, 'list-reserved').locator('a')).toHaveCount(RESERVED.length);
        for (const { slug } of RESERVED) {
          await page.goto(`${base}site/index.html`);
          await page.locator(`a[href="simulations/${slug}/"]`).press('Enter');
          await expect(page.locator('h1')).toHaveText(SK[`reserved.${slug}.title`]);
          await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
        }
        expect(problems).toEqual([]);
      });

      // With no page reserved, the mechanism is kept working with one that only this test lists.
      test(`${name}: a page reserved again appears with its group and its page`, async ({
        page,
      }) => {
        const problems = watch(page);
        const slug = 'a-page-to-come';
        const entry = {
          slug,
          titleKey: 'reserved.notice.heading',
          descriptionKey: 'reserved.notice.text',
          seed: 20261299,
        };
        await page.route('**/lib/ui/reserved-list.js', (route) =>
          route.fulfill({
            contentType: 'text/javascript',
            body: `export const RESERVED_PAGES = [${JSON.stringify(entry)}];`,
          }),
        );
        await page.route(`**/simulations/${slug}/`, (route) =>
          route.fulfill({ contentType: 'text/html', body: templateOf(slug) }),
        );
        await page.goto(`${base}site/index.html`);
        await expect(
          page.getByRole('heading', { name: SK['landing.group.reserved'], exact: true }),
        ).toBeVisible();
        const link = tid(page, 'list-reserved').locator('a');
        await expect(link).toHaveCount(1);
        await link.press('Enter');
        await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
        await expect(page.locator('h1')).toHaveText(SK['reserved.notice.heading']);
        await expect(tid(page, 'notice')).toBeVisible();
        await expect(tid(page, 'play-toggle')).toBeDisabled();
        expect(problems).toEqual([]);
      });
    }
  });
}
