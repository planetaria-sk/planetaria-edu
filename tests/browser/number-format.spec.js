// Chore c9: with the comma set, no measured value on any page shows a decimal point; with
// nothing stored, the pages write the point as before. The setting is made the way the switch to
// come will make it, in the browser's local storage: no page has anything for tests only.
import { test, expect } from '@playwright/test';
import { watch } from './helpers.js';
import { PAGES, setFormat, walk, withoutNames } from './number-format-helpers.js';

/** Pages whose numbers are all whole, names aside: they read the same in both formats. */
const WHOLE = ['supernova-refsdal', 'star-field-transits'];
const POINT = /\d\.\d/;
const COMMA = /\d,\d/;
/** What the page said, state by state, that matches. */
const matching = (states, pattern) => [
  ...new Set(
    states.flatMap(({ said }) => said.map(withoutNames).filter((text) => pattern.test(text))),
  ),
];

test.use({ viewport: { width: 1440, height: 900 } });

for (const slug of PAGES) {
  for (const motion of ['no-preference', 'reduce']) {
    test.describe(`number format on ${slug}, motion ${motion}`, () => {
      test.use({ reducedMotion: motion });

      test('with the comma set, no value shows a decimal point', async ({ page }) => {
        test.setTimeout(120000);
        const problems = watch(page);
        await setFormat(page, 'comma');
        const states = await walk(page, `/site/simulations/${slug}/`);
        expect(states.length).toBeGreaterThan(3);
        expect(matching(states, POINT)).toEqual([]);
        expect(matching(states, COMMA).length > 0).toBe(!WHOLE.includes(slug));
        expect(problems).toEqual([]);
      });
    });
  }

  test(`number format on ${slug}: with nothing stored, the point`, async ({ page }) => {
    test.setTimeout(120000);
    const states = await walk(page, `/site/simulations/${slug}/`);
    expect(matching(states, POINT).length > 0).toBe(!WHOLE.includes(slug));
    // Reference marks aside ("1,2"), which are set apart from every sentence.
    expect(matching(states, COMMA)).toEqual([]);
  });
}

for (const [name, address] of [
  ['the home page', '/site/index.html'],
  ['the reserved-page template', null],
]) {
  test(`number format: ${name} shows no decimal number at all`, async ({ page }) => {
    await setFormat(page, 'comma');
    await page.goto(address ?? '/site/index.html');
    if (!address) {
      const { RESERVED, templateOf } = await import('./reserved-helpers.js');
      // A page that is reserved now is the template as published; with none, one is made up.
      if (RESERVED.length > 0) {
        await page.goto(`/site/simulations/${RESERVED[0].slug}/`);
        await page.waitForFunction(() => document.querySelector('h1')?.textContent);
        expect(await page.locator('body').innerText()).not.toMatch(POINT);
        return;
      }
      const slug = 'a-page-to-come';
      const entry = {
        slug,
        titleKey: 'reserved.notice.heading',
        descriptionKey: 'reserved.notice.text',
        seed: 1,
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
      await page.goto(`/site/simulations/${slug}/`);
    }
    await page.waitForFunction(() => document.querySelector('h1')?.textContent);
    expect(await page.locator('body').innerText()).not.toMatch(POINT);
  });
}
