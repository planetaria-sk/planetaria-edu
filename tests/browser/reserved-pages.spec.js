import { test, expect } from '@playwright/test';
import { VIEWPORTS, SUBPATH_BASE, SK, watch, tid } from './helpers.js';
import { RESERVED, STAR_COUNT, openReserved, noOverflow } from './reserved-helpers.js';

const LINKS = [
  ['link-home', '../../', 'reserved.link.home', 'landing.title'],
  ['link-sim001', '../earth-mars-communication/', 'landing.link.sim001', 'sim001.title'],
  ['link-sim002', '../hohmann-transfer/', 'landing.link.sim002', 'sim002.title'],
];

const box = (page, selector) => page.locator(selector).boundingBox();
const region = (page, name) => box(page, `[data-region="${name}"]`);

/** Whether the stage canvas holds exactly the star field of the seed, at its present size. */
const onlyStars = (page, seed) =>
  page.evaluate(
    async ({ seed, count }) => {
      const lib = new URL('../../lib/render/', location.href).href;
      const { generateStars, drawStars } = await import(`${lib}starfield.js`);
      const { fitCanvas } = await import(`${lib}canvas.js`);
      const shown = document.querySelector('canvas[data-testid="stage"]');
      const { width, height } = shown.getBoundingClientRect();
      const fresh = document.createElement('canvas');
      const ctx = fitCanvas(fresh, { width, height, dpr: window.devicePixelRatio });
      drawStars(ctx, generateStars({ seed, count, width, height }));
      return shown.toDataURL() === fresh.toDataURL();
    },
    { seed, count: STAR_COUNT },
  );

for (const { slug, seed } of RESERVED) {
  for (const vp of VIEWPORTS) {
    test.describe(`reserved page ${slug} at ${vp.name}`, () => {
      test.use({ viewport: { width: vp.width, height: vp.height } });

      test('loads cleanly, with title and description from the locale file', async ({ page }) => {
        const problems = watch(page);
        await openReserved(page, slug);
        const title = SK[`reserved.${slug}.title`];
        await expect(page.locator('h1')).toHaveText(title);
        await expect(page).toHaveTitle(title);
        await expect(tid(page, 'description')).toHaveText(SK[`reserved.${slug}.description`]);
        await expect(page.locator('canvas[data-testid="stage"]')).toHaveAttribute(
          'aria-label',
          SK['reserved.stage'],
        );
        expect(problems).toEqual([]);
      });

      test('shows both playback buttons, disabled also by role', async ({ page }) => {
        await openReserved(page, slug);
        for (const [id, key] of [
          ['reset', 'controls.reset'],
          ['play-toggle', 'controls.play'],
        ]) {
          await expect(tid(page, id)).toBeVisible();
          await expect(tid(page, id)).toBeDisabled();
          await expect(
            page.getByRole('button', { name: SK[key], exact: true, disabled: true }),
          ).toHaveCount(1);
        }
      });

      test('shows the notice over the stage', async ({ page }) => {
        await openReserved(page, slug);
        const notice = tid(page, 'notice');
        await expect(notice).toBeVisible();
        await expect(notice.locator('h2')).toHaveText(SK['reserved.notice.heading']);
        await expect(notice.locator('p')).toHaveText(SK['reserved.notice.text']);
        // Clearly visible: not transparent, and painted above the stage.
        const seen = await notice.evaluate((e) => {
          const r = e.getBoundingClientRect();
          const points = [
            [r.x + r.width / 2, r.y + r.height / 2],
            [r.x + r.width / 4, r.y + r.height / 4],
            [r.x + (3 * r.width) / 4, r.y + (3 * r.height) / 4],
          ];
          return {
            shown: e.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
            onTop: points.every(([x, y]) => e.contains(document.elementFromPoint(x, y))),
          };
        });
        expect(seen).toEqual({ shown: true, onTop: true });
        const stage = await region(page, 'stage');
        const over = await notice.boundingBox();
        expect(over.x).toBeGreaterThanOrEqual(stage.x);
        expect(over.y).toBeGreaterThanOrEqual(stage.y);
        expect(over.x + over.width).toBeLessThanOrEqual(stage.x + stage.width);
        expect(over.y + over.height).toBeLessThanOrEqual(stage.y + stage.height);
      });

      test('lets the keyboard pass the notice to the three links', async ({ page }) => {
        await openReserved(page, slug);
        await expect(
          page.locator('[role="dialog"], [role="alertdialog"], [aria-modal]'),
        ).toHaveCount(0);
        for (const [id] of LINKS) {
          await page.keyboard.press('Tab');
          await expect(tid(page, id)).toBeFocused();
        }
      });

      test('links to the home page and both simulations by relative addresses', async ({
        page,
      }) => {
        await openReserved(page, slug);
        await expect(page.getByRole('navigation', { name: SK['reserved.links'] })).toHaveCount(1);
        for (const [id, href, key] of LINKS) {
          const link = tid(page, id);
          await expect(link).toHaveText(SK[key]);
          await expect(link).toHaveAttribute('href', href);
          const target = await link.evaluate((a) => a.href);
          expect((await page.request.get(target)).status()).toBe(200);
        }
        const [id, , , heading] = LINKS[1];
        await tid(page, id).press('Enter');
        await expect(page.locator('h1')).toHaveText(SK[heading]);
      });

      test('fits the window, laid out as in the blueprint', async ({ page }) => {
        await openReserved(page, slug);
        expect(await noOverflow(page)).toBe(true);
        const [title, description, stage, playback, links] = await Promise.all(
          ['title', 'description', 'stage', 'playback', 'links'].map((name) => region(page, name)),
        );
        expect(Math.abs(stage.width - stage.height)).toBeLessThanOrEqual(1);
        expect(description.y).toBeGreaterThanOrEqual(title.y + title.height);
        expect(stage.y).toBeGreaterThanOrEqual(description.y + description.height);
        expect(links.y).toBeGreaterThanOrEqual(playback.y + playback.height);
        if (vp.width >= 1024) {
          expect(playback.x).toBeGreaterThanOrEqual(stage.x + stage.width);
          expect(links.x).toBeGreaterThanOrEqual(stage.x + stage.width);
          expect(Math.abs(playback.y - stage.y)).toBeLessThanOrEqual(1);
          expect(stage.y + stage.height).toBeLessThanOrEqual(vp.height);
        } else {
          expect(playback.y).toBeGreaterThanOrEqual(stage.y + stage.height);
        }
      });

      test('holds nothing beyond the listed parts', async ({ page }) => {
        await openReserved(page, slug);
        await expect(page.locator('button')).toHaveCount(2);
        await expect(page.locator('a')).toHaveCount(3);
        await expect(page.locator('canvas')).toHaveCount(1);
        await expect(
          page.locator('input, select, textarea, table, img, svg, .body-label, [data-row]'),
        ).toHaveCount(0);
        // Every line of text on the page, in order: there is no other.
        const lines = await page.locator('body').innerText();
        expect(
          lines
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean),
        ).toEqual(
          [
            `reserved.${slug}.title`,
            `reserved.${slug}.description`,
            'reserved.notice.heading',
            'reserved.notice.text',
            'controls.reset',
            'controls.play',
            ...LINKS.map(([, , key]) => key),
          ].map((key) => SK[key]),
        );
      });
    });
  }

  test.describe(`reserved page ${slug}`, () => {
    test('draws the star field of its seed and nothing else, also resized', async ({ page }) => {
      await openReserved(page, slug);
      await expect.poll(() => onlyStars(page, seed)).toBe(true);
      // The stars are seen, and the page puts nothing on the stage by its stylesheet.
      const styled = await page.evaluate(() => {
        const all = [document.body, ...document.body.querySelectorAll('*')];
        const stage = document.querySelector('[data-region="stage"]');
        return {
          starsShown: stage
            .querySelector('canvas')
            .checkVisibility({ opacityProperty: true, visibilityProperty: true }),
          parts: [...stage.children].map((e) => e.tagName),
          generated: all
            .flatMap((e) => ['::before', '::after'].map((p) => getComputedStyle(e, p).content))
            .filter((content) => content !== 'none'),
          images: [stage, ...stage.querySelectorAll('*')]
            .map((e) => getComputedStyle(e).backgroundImage)
            .filter((image) => image !== 'none'),
        };
      });
      expect(styled).toEqual({
        starsShown: true,
        parts: ['CANVAS', 'DIV'],
        generated: [],
        images: [],
      });
      await page.setViewportSize({ width: 390, height: 844 });
      await expect.poll(() => onlyStars(page, seed)).toBe(true);
    });

    test('shows no number', async ({ page }) => {
      await openReserved(page, slug);
      const shown = await page.evaluate(() => [
        document.title,
        document.body.innerText,
        ...[...document.querySelectorAll('[aria-label]')].map((e) => e.getAttribute('aria-label')),
      ]);
      expect(shown.join('\n')).not.toMatch(/\d/);
    });

    test('works from a subpath: every request stays under the prefix', async ({ page }) => {
      const problems = watch(page);
      const requested = [];
      page.on('request', (r) => requested.push(r.url()));
      await openReserved(page, slug, { base: SUBPATH_BASE });
      await expect(page.locator('h1')).toHaveText(SK[`reserved.${slug}.title`]);
      expect(requested.length).toBeGreaterThanOrEqual(5);
      expect(
        requested.filter((u) => !u.startsWith(SUBPATH_BASE) && !u.startsWith('data:')),
      ).toEqual([]);
      expect(problems).toEqual([]);
    });

    test('has no user-facing literal outside the locale files', async ({ page }) => {
      await page.route('**/locales/**/*.json', async (route) => {
        const response = await route.fetch();
        const data = await response.json();
        const marked = Object.fromEntries(Object.keys(data).map((k) => [k, `§${k}§`]));
        await route.fulfill({ response, json: marked });
      });
      await openReserved(page, slug);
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
      expect(found.length).toBeGreaterThanOrEqual(12);
      expect(found.filter((text) => !/^§[^§]+§$/.test(text))).toEqual([]);
    });
  });
}
