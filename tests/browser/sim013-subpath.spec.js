import { test, expect } from '@playwright/test';
import { VIEWPORTS, SUBPATH_BASE, watch } from './helpers.js';
import { choose, openSim, value } from './sim013-helpers.js';

for (const vp of VIEWPORTS) {
  test.describe(`SIM-013 subpath at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('works from a subpath: every request stays under the prefix', async ({ page }) => {
      const problems = watch(page);
      const urls = [];
      page.on('request', (r) => urls.push(r.url()));
      await openSim(page, { base: SUBPATH_BASE });
      await choose(page, 'vega');
      await expect(value(page, 'parallax')).toHaveText('0.129″');
      expect(problems).toEqual([]);
      expect(urls.length).toBeGreaterThan(8);
      for (const url of urls) expect(url.startsWith(SUBPATH_BASE), url).toBe(true);
    });
  });
}

test('SIM-013 has no user-facing literal outside the locale files', async ({ page }) => {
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
  // Numbers of the shared formatter, alone, with the signs of angles or with marked units.
  const allowed =
    /^(§[^§]+§|″|°|[−\d\u202f.]+(″|°)?([\u00a0 ]§[^§]+§)?|\([−\d\u202f.]+[\u00a0 ]§[^§]+§\)|[·()])+$/;
  expect(
    found.filter((t) => !allowed.test(t.replace(/\s*·\s*/g, '·').replace(/ \(/g, '('))),
  ).toEqual([]);
});
