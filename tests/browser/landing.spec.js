import { test, expect } from '@playwright/test';
import { VIEWPORTS, SUBPATH_BASE, SK, watch, tid } from './helpers.js';

for (const vp of VIEWPORTS) {
  test.describe(`landing page at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const [name, base] of [
      ['root', '/'],
      ['subpath', SUBPATH_BASE],
    ]) {
      test(`${name}: name, one sentence and a relative link that reaches SIM-001`, async ({
        page,
      }) => {
        const problems = watch(page);
        await page.goto(`${base}site/index.html`);
        await expect(page.locator('h1')).toHaveText(SK['landing.title']);
        await expect(tid(page, 'sentence')).toHaveText(SK['landing.sentence']);
        const link = tid(page, 'link-sim001');
        await expect(link).toHaveText(SK['landing.link.sim001']);
        await expect(link).toHaveAttribute('href', 'simulations/earth-mars-communication/');
        await link.press('Enter');
        await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
        await expect(page.locator('h1')).toHaveText(SK['sim001.title']);
        expect(problems).toEqual([]);
      });
    }
  });
}

test('landing page: no user-facing literal outside the locale files', async ({ page }) => {
  await page.route('**/locales/**/*.json', async (route) => {
    const response = await route.fetch();
    const data = await response.json();
    const marked = Object.fromEntries(Object.keys(data).map((k) => [k, `§${k}§`]));
    await route.fulfill({ response, json: marked });
  });
  await page.goto('/site/index.html');
  await expect(page.locator('h1')).toHaveText('§landing.title§');
  const texts = await page.evaluate(() => [document.body.innerText, document.title]);
  expect(texts[0].split('\n').filter((l) => l.trim() && !/^§[^§]+§$/.test(l.trim()))).toEqual([]);
  expect(texts[1]).toBe('§landing.title§');
});
