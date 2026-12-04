import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, watch, tid } from './helpers.js';
import { openSim, holdAt, row, star, noOverflow } from './sim016-helpers.js';

const s = (key) => SK[`sim016.${key}`] ?? `missing ${key}`;
const CREDIT = 'NASA/MIT/TESS';
const PAGE = 'https://science.nasa.gov/svs/nasas-tess-releases-first-science-image/';
const USAGE = 'https://www.nasa.gov/nasa-brand-center/images-and-media/';

for (const vp of VIEWPORTS) {
  test.describe(`SIM-016 page at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('loads and runs to the end with no console errors or failed requests', async ({
      page,
    }) => {
      const problems = watch(page);
      await openSim(page);
      await expect(page.locator('h1')).toHaveText(s('title'));
      await tid(page, 'play-toggle').click();
      await holdAt(page, 400);
      await expect(tid(page, 'play-toggle')).toBeDisabled();
      expect(problems).toEqual([]);
    });

    test('says near the picture what is real, what is not and how large it is', async ({
      page,
    }) => {
      await openSim(page);
      for (const key of ['kind', 'statement', 'magnified', 'timescale']) {
        await expect(page.getByText(s(key), { exact: true })).toBeVisible();
      }
      await expect(tid(page, 'depth')).toContainText(s('depth'));
      await expect(tid(page, 'depth').locator('a')).toHaveAttribute('href', '#source-depth');
      await expect(tid(page, 'credit')).toContainText(`Zdroj: ${CREDIT}. Upravené: výrez.`);
      await expect(tid(page, 'credit')).toBeVisible();
    });

    test('shows the credit and the licence beside the picture (SIM-016.1)', async ({ page }) => {
      await openSim(page);
      const credit = page.locator('[data-region="credit"]');
      await expect(credit).toContainText(`Zdroj: ${CREDIT}. Upravené: výrez.`);
      await expect(credit.locator('a[rel="license"]')).toHaveAttribute('href', USAGE);
      await expect(credit.locator('a[rel="license"]')).toHaveText(s('image.usage'));
      await expect(credit.getByRole('link', { name: s('image.page') })).toHaveAttribute(
        'href',
        PAGE,
      );
      const stage = await page.locator('[data-region="stage"]').boundingBox();
      const box = await credit.boundingBox();
      const gap = box.y - (stage.y + stage.height);
      expect(gap).toBeGreaterThanOrEqual(0);
      expect(gap).toBeLessThanOrEqual(100);
      expect(box.x).toBeGreaterThanOrEqual(stage.x - 1);
      expect(box.x + box.width).toBeLessThanOrEqual(stage.x + stage.width + 1);
      if (vp.width >= 1024) expect(box.y + box.height).toBeLessThanOrEqual(vp.height);
    });

    test('names the axes of the curves and shows the caption and the explanation', async ({
      page,
    }) => {
      await openSim(page);
      const library = page.locator('[data-region="library"]');
      for (const key of ['axis.brightness', 'axis.time', 'library.note']) {
        await expect(library.getByText(s(key), { exact: true })).toBeVisible();
      }
      await expect(library.locator('.axis-ticks span')).toHaveText([
        '0',
        '100',
        '200',
        '300',
        '400',
      ]);
      await expect(page.locator('[data-region="image"]')).toContainText(s('image.caption'));
      for (const key of ['cause', 'year', 'size', 'repeat', 'confirm']) {
        await expect(page.getByText(s(`explain.${key}`), { exact: true })).toBeVisible();
      }
    });

    test('sets the marks of the time axis where the curves reach those days', async ({ page }) => {
      await openSim(page);
      const curve = row(page, 1).locator('.row-curve');
      for (const [i, day] of [100, 200, 300].entries()) {
        await holdAt(page, day);
        // The right end of what the first curve has drawn, in page pixels.
        const end = await curve.evaluate((canvas) => {
          const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
          const box = canvas.getBoundingClientRect();
          for (let x = canvas.width - 1; x >= 0; x--) {
            for (let y = 0; y < canvas.height; y++) {
              if (data[4 * (y * canvas.width + x) + 3] > 60) {
                return box.left + (x / canvas.width) * box.width;
              }
            }
          }
          return 0;
        });
        const mark = await page
          .locator('.axis-ticks span')
          .nth(i + 1)
          .boundingBox();
        expect(Math.abs(mark.x + mark.width / 2 - end), String(day)).toBeLessThanOrEqual(3);
      }
    });

    test('stands the catalogue above the controls in the right column (A33)', async ({ page }) => {
      await openSim(page);
      const library = await page.locator('[data-region="library"]').boundingBox();
      const controls = await page.locator('[data-region="controls"]').boundingBox();
      const order = await page
        .locator('.sim-side > *')
        .evaluateAll((parts) => parts.map((part) => part.dataset.region));
      if (vp.width >= 1024) {
        expect(controls.y).toBeGreaterThanOrEqual(library.y + library.height);
        // The reading and tab order is the order on the screen.
        expect(order).toEqual(['library', 'controls']);
      } else {
        // The catalogue first would hide the start button on a phone.
        expect(library.y).toBeGreaterThanOrEqual(controls.y + controls.height);
        expect(order).toEqual(['controls', 'library']);
      }
      if (vp.width === 390) {
        const start = await tid(page, 'play-toggle').boundingBox();
        expect(start.y + start.height).toBeLessThanOrEqual(vp.height);
      }
    });

    test('numbers each circle and each row alike (SIM-016.6)', async ({ page }) => {
      await openSim(page);
      await holdAt(page, 400);
      for (let n = 1; n <= 7; n++) {
        await expect(tid(page, `label-star-${n}`)).toHaveText(String(n));
        await expect(row(page, n).locator('.row-number')).toHaveText(String(n));
      }
    });

    test('points each cited statement at its own source (SIM-016.4 and .10)', async ({ page }) => {
      await openSim(page);
      const targets = (selector) =>
        page
          .locator(`${selector} a[href^="#source-"]`)
          .evaluateAll((links) => links.map((a) => a.getAttribute('href')));
      for (const [selector, ids] of [
        ['[data-region="depth"]', ['depth']],
        ['[data-region="confirm"]', ['patrol']],
        ['[data-fact="field"]', ['mission']],
        ['[data-fact="candidates"]', ['mission']],
        ['[data-fact="checked"]', ['patrol']],
        ['[data-region="image"]', ['image', 'release']],
      ]) {
        expect(await targets(selector), selector).toEqual(ids.map((id) => `#source-${id}`));
      }
      for (const [id, address] of [
        ['mission', /^https:\/\/tess\.mit\.edu\/science\/$/],
        ['patrol', /planet-patrollers-turn-in-144-imposter-planets\/$/],
        ['depth', /exploring-exoplanets\.html$/],
        ['image', /nasas-tess-releases-first-science-image\/$/],
        ['release', /first-light-tess-shares-first-science-image-in-hunt-to-find-new-worlds\/$/],
      ]) {
        await expect(page.locator(`#source-${id} a`)).toHaveAttribute('href', address);
      }
    });

    test('holds seven rows and the controls inside a wide window (A47)', async ({ page }) => {
      await openSim(page);
      await expect(page.locator('.star-row')).toHaveCount(7);
      await holdAt(page, 400);
      if (vp.width < 1024) return;
      for (const region of ['library', 'controls']) {
        const box = await page.locator(`[data-region="${region}"]`).boundingBox();
        expect(box.y + box.height, region).toBeLessThanOrEqual(vp.height);
      }
    });

    test('keeps seven empty rows from the start and marks no star', async ({ page }) => {
      await openSim(page);
      for (let n = 1; n <= 7; n++) {
        await expect(row(page, n)).toBeVisible();
        await expect(row(page, n)).toBeDisabled();
        await expect(row(page, n)).toContainText(s('library.waiting'));
        await expect(star(page, n)).toBeHidden();
        await expect(tid(page, `label-star-${n}`)).toBeHidden();
      }
    });

    test('lays out the stage and the library for the window, nothing cut off', async ({ page }) => {
      await openSim(page);
      const stage = await page.locator('[data-region="stage"]').boundingBox();
      const library = await page.locator('[data-region="library"]').boundingBox();
      expect(Math.abs(stage.width - stage.height)).toBeLessThanOrEqual(1);
      if (vp.width >= 1024) {
        expect(library.x).toBeGreaterThanOrEqual(stage.x + stage.width);
        expect(stage.y + stage.height).toBeLessThanOrEqual(vp.height);
      } else {
        expect(library.y).toBeGreaterThanOrEqual(stage.y + stage.height);
      }
      await holdAt(page, 400);
      expect(await noOverflow(page)).toBe(true);
      for (let n = 1; n <= 7; n++) {
        const ring = await star(page, n).boundingBox();
        expect(ring.x).toBeGreaterThanOrEqual(stage.x);
        expect(ring.x + ring.width).toBeLessThanOrEqual(stage.x + stage.width);
        const label = await tid(page, `label-star-${n}`).boundingBox();
        expect(label.y).toBeGreaterThanOrEqual(stage.y);
        expect(label.x + label.width).toBeLessThanOrEqual(stage.x + stage.width);
      }
    });

    test('gives the cited facts with their sources and the related pages', async ({ page }) => {
      await openSim(page);
      for (const fact of ['field', 'candidates', 'checked']) {
        const item = page.locator(`[data-fact="${fact}"]`);
        await expect(item).toContainText(s(`facts.${fact}`));
        expect(await item.locator('a').count()).toBeGreaterThanOrEqual(1);
      }
      await expect(page.locator('[data-region="facts"]')).toContainText(s('facts.run'));
      // The example of a second star that eclipses rests on the article on false planets (A37).
      await expect(page.locator('[data-region="confirm"] a')).toHaveAttribute(
        'href',
        '#source-patrol',
      );
      await expect(page.locator('#sources a')).toHaveCount(5);
      await expect(tid(page, 'link-transits')).toHaveAttribute('href', '../planetary-transits/');
      await expect(tid(page, 'link-cutouts')).toHaveAttribute('href', '../image-cutouts/');
      for (const id of ['link-transits', 'link-cutouts']) {
        const href = await tid(page, id).evaluate((a) => a.href);
        expect((await page.request.get(href)).status()).toBe(200);
      }
      expect(await page.evaluate(() => window.__textDrawn)).toBe(false);
    });
  });
}

test('SIM-016: the order of the right column follows a change of width (A33)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openSim(page);
  const first = () => page.locator('.sim-side > *').first().getAttribute('data-region');
  await expect.poll(first).toBe('controls');
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect.poll(first).toBe('library');
});

test('SIM-016: no user-facing literal outside the locale files', async ({ page }) => {
  await page.route('**/locales/**/*.json', async (route) => {
    const response = await route.fetch();
    const data = await response.json();
    const marked = Object.fromEntries(Object.keys(data).map((k) => [k, `§${k}§`]));
    await route.fulfill({ response, json: marked });
  });
  await openSim(page);
  await holdAt(page, 400);
  const found = await page.evaluate(() => {
    const texts = [document.title];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const text = walker.currentNode.textContent.trim();
      if (text) texts.push(text);
    }
    for (const e of document.querySelectorAll('[aria-label],[title],[alt]')) {
      for (const name of ['aria-label', 'title', 'alt']) {
        if (e.hasAttribute(name)) texts.push(e.getAttribute(name));
      }
    }
    return texts;
  });
  expect(found.length).toBeGreaterThanOrEqual(30);
  // Numbers, units of the shared format and the marks between source numbers are no words.
  expect(found.filter((text) => !/^(§[^§]+§|[\d.,\s\u202f]+(§[^§]+§)?)$/.test(text))).toEqual([]);
});
