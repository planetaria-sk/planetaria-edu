import { test, expect } from '@playwright/test';
import { TEST_SUBPATH_PORT } from './ports.js';
import { SUBPATH_BASE, SK, openShowcase, watch, clockState, tid } from './helpers.js';

// The subpath test port serves the repository ONLY under /sub/path/, like a GitHub Pages project site.
test.describe('served from a subpath', () => {
  test('the server really does refuse root-absolute paths (the test can fail)', async ({
    request,
  }) => {
    expect(
      (await request.get(`http://127.0.0.1:${TEST_SUBPATH_PORT}/site/index.html`)).status(),
    ).toBe(404);
    expect((await request.get(`${SUBPATH_BASE}site/index.html`)).status()).toBe(200);
  });

  test('the showcase loads cleanly, every request stays under the prefix, none fails', async ({
    page,
  }) => {
    const problems = watch(page);
    const urls = [];
    page.on('request', (r) => urls.push(r.url()));
    await openShowcase(page, { base: SUBPATH_BASE });
    await page.waitForTimeout(200);
    expect(problems).toEqual([]);
    expect(urls.length).toBeGreaterThan(5);
    for (const u of urls) expect(u.startsWith(SUBPATH_BASE), u).toBe(true);
  });

  test('the locale loads under the subpath and the strings render', async ({ page }) => {
    await openShowcase(page, { base: SUBPATH_BASE });
    await expect(tid(page, 'title')).toHaveText(SK['showcase.title']);
    await expect(tid(page, 'play-toggle')).toHaveText(SK['controls.play']);
  });

  test('the clock and the controls work under the subpath', async ({ page }) => {
    await openShowcase(page, { base: SUBPATH_BASE, query: '?end=20' });
    await tid(page, 'play-toggle').click();
    await page.waitForFunction(() => window.showcase.clock.time > 0.2);
    await tid(page, 'reset').click();
    expect(await clockState(page)).toMatchObject({ time: 0, state: 'stopped' });
  });

  test('the published site page loads under the subpath', async ({ page }) => {
    const problems = watch(page);
    await page.goto(`${SUBPATH_BASE}site/index.html`);
    await expect(page.locator('h1')).toBeVisible();
    expect(problems).toEqual([]);
  });
});
