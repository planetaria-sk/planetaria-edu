import { test, expect } from '@playwright/test';
import { VIEWPORTS, SUBPATH_BASE, watch } from './helpers.js';
import { choose, openSim, place, value } from './sim008-helpers.js';

for (const vp of VIEWPORTS) {
  test.describe(`SIM-008 subpath at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('works from a subpath: every request stays under the prefix', async ({ page }) => {
      const problems = watch(page);
      const urls = [];
      page.on('request', (r) => urls.push(r.url()));
      await openSim(page, { base: SUBPATH_BASE });
      await choose(page, 'cluster');
      await place(page, 0);
      await expect(value(page, 'einstein')).toHaveText('46.2″');
      expect(problems).toEqual([]);
      expect(urls.length).toBeGreaterThan(8);
      for (const url of urls) expect(url.startsWith(SUBPATH_BASE), url).toBe(true);
    });
  });
}

test('SIM-008 has no user-facing literal outside the locale files', async ({ page }) => {
  await page.route('**/locales/**/*.json', async (route) => {
    const response = await route.fetch();
    const data = await response.json();
    const marked = Object.fromEntries(Object.keys(data).map((k) => [k, `§${k}§`]));
    await route.fulfill({ response, json: marked });
  });
  await openSim(page);
  const found = await page.evaluate(() => {
    const texts = [document.title];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const value = walker.currentNode.textContent.trim();
      if (value) texts.push(value);
    }
    for (const e of document.querySelectorAll('[aria-label],[title],[alt]')) {
      for (const name of ['aria-label', 'title', 'alt']) {
        if (e.hasAttribute(name)) texts.push(e.getAttribute(name));
      }
    }
    return texts;
  });
  expect(found.length).toBeGreaterThan(40);
  // Numbers of the shared formatter, alone, with the sign of arcseconds or with a marked unit.
  expect(found.filter((t) => !/^(§[^§]+§|″|[−\d\u202f.]+(″|[\u00a0 ]§[^§]+§)?)$/.test(t))).toEqual(
    [],
  );
});
