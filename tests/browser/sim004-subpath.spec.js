import { test, expect } from '@playwright/test';
import { VIEWPORTS, SUBPATH_BASE, watch } from './helpers.js';
import { fireAll, openSim, value } from './sim004-helpers.js';

for (const vp of VIEWPORTS) {
  test.describe(`SIM-004 subpath at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('works from a subpath: every request stays under the prefix', async ({ page }) => {
      const problems = watch(page);
      const urls = [];
      page.on('request', (r) => urls.push(r.url()));
      await openSim(page, { base: SUBPATH_BASE });
      await fireAll(page, 'circular');
      await expect(value(page, 'period')).toHaveText('84.5');
      expect(problems).toEqual([]);
      expect(urls.length).toBeGreaterThan(8);
      for (const url of urls) expect(url.startsWith(SUBPATH_BASE), url).toBe(true);
    });
  });
}

test('SIM-004 has no user-facing literal outside the locale files', async ({ page }) => {
  await page.route('**/locales/**/*.json', async (route) => {
    const response = await route.fetch();
    const data = await response.json();
    const marked = Object.fromEntries(Object.keys(data).map((k) => [k, `§${k}§`]));
    await route.fulfill({ response, json: marked });
  });
  await openSim(page);
  await fireAll(page);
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
  // Numbers of the shared formatter, alone or joined to a marked unit.
  expect(found.filter((t) => !/^(§[^§]+§|[\u2212\d\u202f.]+([\u00a0 ]§[^§]+§)?)$/.test(t))).toEqual(
    [],
  );
});
