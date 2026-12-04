import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, watch, tid, boxes } from './helpers.js';
import { SHOWN, openSim, holdAt, toMarked, toFilled, clickRect, phase } from './sim015-helpers.js';

const CREDIT = 'NASA, ESA, and S. Beckwith (STScI) and the HUDF Team';
const NNBSP = ' ';
const region = (page, name) => page.locator(`[data-region="${name}"]`).boundingBox();
const noOverflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

for (const vp of VIEWPORTS) {
  test.describe(`SIM-015 page at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('goes through both steps with no console errors or failed requests', async ({ page }) => {
      const problems = watch(page);
      await openSim(page);
      await tid(page, 'find').click();
      await expect(tid(page, 'save')).toBeEnabled({ timeout: 6000 });
      await tid(page, 'save').click();
      await expect(tid(page, 'status')).toContainText(
        SK['sim015.status.filled'].replace('{shown}', SHOWN),
        { timeout: 6000 },
      );
      await tid(page, 'reset').click();
      expect(problems).toEqual([]);
    });

    test('starts with the plain image and an empty library', async ({ page }) => {
      await openSim(page);
      await expect(tid(page, 'status')).toContainText(SK['sim015.status.ready']);
      await expect(tid(page, 'empty')).toBeVisible();
      await expect(tid(page, 'find')).toBeEnabled();
      await expect(tid(page, 'save')).toBeDisabled();
      await expect(tid(page, 'reset')).toBeEnabled();
      await expect(page.locator('[data-testid^="slot-"]')).toHaveCount(SHOWN);
      await expect(page.locator('.body-label:visible')).toHaveCount(0);
      await expect(page.locator('[data-testid^="rect-"]:visible')).toHaveCount(0);
      await expect(page.locator('[data-testid^="cutout-"]:visible')).toHaveCount(0);
    });

    test('says how many objects were found and how many are marked (SIM-015.4)', async ({
      page,
    }) => {
      await openSim(page);
      await toMarked(page);
      await expect(tid(page, 'status')).toContainText(
        SK['sim015.status.marked.other'].replace('{count}', '224').replace('{shown}', SHOWN),
      );
      await expect(page.locator('[data-testid^="rect-"]:visible')).toHaveCount(SHOWN);
      const numbers = await page.locator('[data-testid^="tag-"]:visible').allInnerTexts();
      expect(numbers).toEqual(Array.from({ length: SHOWN }, (_, i) => String(i + 1)));
    });

    test('shows the title, the kind and the honesty statement without scrolling', async ({
      page,
    }) => {
      await openSim(page);
      await expect(page).toHaveTitle(SK['sim015.title']);
      for (const name of ['title', 'kind', 'statement']) {
        await expect(page.locator(`[data-region="${name}"]`)).toHaveText(SK[`sim015.${name}`]);
        const box = await region(page, name);
        expect(box.y + box.height).toBeLessThanOrEqual(vp.height);
      }
    });

    test('shows the full credit and the licence directly under the image', async ({ page }) => {
      await openSim(page);
      const credit = page.locator('[data-region="credit"]');
      await expect(credit).toContainText(SK['sim015.image.credit'].replace('{credit}', CREDIT));
      await expect(credit).toContainText(SK['sim015.image.changes']);
      await expect(credit.locator('a[rel="license"]')).toHaveAttribute(
        'href',
        'https://creativecommons.org/licenses/by/4.0/',
      );
      await expect(tid(page, 'image-page')).toHaveAttribute(
        'href',
        'https://esahubble.org/images/heic0406a/',
      );
      const stage = await region(page, 'stage');
      const box = await credit.boundingBox();
      expect(box.y).toBeGreaterThanOrEqual(stage.y + stage.height);
      expect(box.y - (stage.y + stage.height)).toBeLessThanOrEqual(12);
      expect(box.x + box.width).toBeLessThanOrEqual(stage.x + stage.width + 1);
    });

    test('lays out as in the blueprint, with nothing sticking out', async ({ page }) => {
      await openSim(page);
      expect(await noOverflow(page)).toBe(true);
      const [statement, stage, credit, controls, status, library, explanation, sources] =
        await Promise.all(
          [
            'statement',
            'stage',
            'credit',
            'controls',
            'status',
            'library',
            'explanation',
            'sources',
          ].map((name) => region(page, name)),
        );
      expect(Math.abs(stage.width - stage.height)).toBeLessThanOrEqual(1);
      expect(stage.y).toBeGreaterThanOrEqual(statement.y + statement.height);
      expect(controls.y).toBeGreaterThanOrEqual(credit.y + credit.height);
      expect(status.y).toBeGreaterThanOrEqual(controls.y + controls.height - 1);
      if (vp.width >= 1024) {
        expect(library.x).toBeGreaterThanOrEqual(stage.x + stage.width);
        expect(Math.abs(library.y - stage.y)).toBeLessThanOrEqual(1);
        expect(status.y + status.height).toBeLessThanOrEqual(vp.height);
        expect(library.y + library.height).toBeLessThanOrEqual(vp.height);
      } else {
        expect(library.y).toBeGreaterThanOrEqual(status.y + status.height);
      }
      expect(explanation.y).toBeGreaterThanOrEqual(library.y + library.height);
      expect(sources.y).toBeGreaterThanOrEqual(explanation.y + explanation.height);
    });

    test('moves and resizes nothing from state to state', async ({ page }) => {
      await openSim(page);
      const places = () => page.evaluate(() => window.scrollTo(0, 0)).then(() => boxes(page));
      const first = await places();
      await tid(page, 'find').click();
      await holdAt(page, 1.2);
      expect(await places(), 'marking').toEqual(first);
      await holdAt(page, 100);
      expect(await places(), 'marked').toEqual(first);
      await clickRect(page, 4);
      expect(await places(), 'chosen').toEqual(first);
      await tid(page, 'save').click();
      await holdAt(page, 3.6);
      expect(await places(), 'travelling').toEqual(first);
      await holdAt(page, 100);
      expect(await places(), 'filled').toEqual(first);
      await tid(page, 'labels-switch').click();
      expect(await places(), 'labels off').toEqual(first);
      await tid(page, 'reset').click();
      expect(await places(), 'reset').toEqual(first);
    });

    test('keeps rectangles, numbers and the filled library inside their boxes', async ({
      page,
    }) => {
      await openSim(page);
      await toFilled(page);
      const stage = await page.locator('.stage-box').boundingBox();
      for (const kind of ['rect', 'tag']) {
        for (let i = 1; i <= SHOWN; i++) {
          const box = await tid(page, `${kind}-${i}`).boundingBox();
          expect(box.x, `${kind} ${i}`).toBeGreaterThanOrEqual(stage.x - 0.5);
          expect(box.y).toBeGreaterThanOrEqual(stage.y - 0.5);
          expect(box.x + box.width).toBeLessThanOrEqual(stage.x + stage.width + 0.5);
          expect(box.y + box.height).toBeLessThanOrEqual(stage.y + stage.height + 0.5);
        }
      }
      const library = await region(page, 'library');
      for (let i = 1; i <= SHOWN; i++) {
        const box = await tid(page, `cutout-${i}`).boundingBox();
        expect(box.y, `cut-out ${i}`).toBeGreaterThanOrEqual(library.y);
        expect(box.y + box.height).toBeLessThanOrEqual(library.y + library.height + 0.5);
      }
      expect(await noOverflow(page)).toBe(true);
    });

    // The label rule, and A4: a number keeps one position relative to its rectangle, above its
    // top right corner. The same for all of them, and never moved to avoid another.
    test('keeps every number above the top right corner of its rectangle (A4)', async ({
      page,
    }) => {
      await openSim(page);
      await toMarked(page);
      const offsets = () =>
        page.evaluate((count) => {
          const box = (id) =>
            document.querySelector(`[data-testid="${id}"]`).getBoundingClientRect();
          return Array.from({ length: count }, (_, i) => {
            const rect = box(`rect-${i + 1}`);
            const tag = box(`tag-${i + 1}`);
            return { right: tag.right - rect.right, above: tag.bottom - rect.top };
          });
        }, SHOWN);
      const expectOne = async (when) => {
        for (const [i, { right, above }] of (await offsets()).entries()) {
          expect(Math.abs(right), `right edge of ${i + 1}, ${when}`).toBeLessThanOrEqual(0.5);
          expect(Math.abs(above), `bottom edge of ${i + 1}, ${when}`).toBeLessThanOrEqual(0.5);
        }
      };
      await expectOne('marked');
      await clickRect(page, 8);
      await expectOne('one chosen');
      await tid(page, 'save').click();
      await holdAt(page, 100);
      expect(await phase(page)).toBe('filled');
      await expectOne('filled');
    });

    test('draws the number of the chosen object on top of the others (A4)', async ({ page }) => {
      await openSim(page);
      await toFilled(page);
      await page.locator('[data-region="stage"]').scrollIntoViewIfNeeded();
      const covered = await page.evaluate((count) => {
        const tags = Array.from({ length: count }, (_, i) =>
          document.querySelector(`[data-testid="tag-${i + 1}"]`),
        );
        // The pointer passes through the numbers; for this look they take it.
        for (const tag of tags) tag.style.pointerEvents = 'auto';
        const hidden = [];
        for (let i = 0; i < count; i++) {
          window.sim015.session.choose(i);
          const r = tags[i].getBoundingClientRect();
          for (const x of [r.left + 1, r.left + r.width / 2, r.right - 1]) {
            for (const y of [r.top + 1, r.top + r.height / 2, r.bottom - 1]) {
              if (document.elementFromPoint(x, y) !== tags[i]) hidden.push(i + 1);
            }
          }
          window.sim015.session.clearChoice();
        }
        return [...new Set(hidden)];
      }, SHOWN);
      expect(covered).toEqual([]);
    });
  });
}

test.describe('SIM-015 text', () => {
  test('explains with the parameters of the method and the cited figures', async ({ page }) => {
    await openSim(page);
    const explanation = page.locator('[data-region="explanation"]');
    for (const part of [
      '64 x 64',
      'viac ako 25 z 255',
      'menšie ako 40 bodov',
      `10${NNBSP}000 galaxií`,
      '800 expozícií',
      '11.3 dňa',
      `100${NNBSP}000 účastníkov`,
      `40${NNBSP}000${NNBSP}000 klasifikácií`,
      `100${NNBSP}000${NNBSP}000 výrezov`,
      `1${NNBSP}300 nezvyčajných objektov`,
    ]) {
      await expect(explanation).toContainText(part);
    }
    await expect(page.locator('#sources li a')).toHaveCount(3);
    await expect(page.locator('[data-region="sources"] h2')).toContainText('2026');
  });

  test('has no user-facing literal outside the locale files', async ({ page }) => {
    await page.route('**/locales/**/*.json', async (route) => {
      const response = await route.fetch();
      const data = await response.json();
      const marked = Object.fromEntries(Object.keys(data).map((k) => [k, `§${k}§`]));
      await route.fulfill({ response, json: marked });
    });
    await openSim(page);
    await toFilled(page);
    const found = await page.evaluate(() => {
      const texts = [document.title];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const text = walker.currentNode.textContent.trim();
        if (text) texts.push(text);
      }
      for (const element of document.querySelectorAll('[aria-label],[title],[alt]')) {
        for (const name of ['aria-label', 'title', 'alt']) {
          if (element.hasAttribute(name)) texts.push(element.getAttribute(name));
        }
      }
      return texts;
    });
    expect(found.length).toBeGreaterThan(40);
    // The numbers of the objects are not words; neither are the reference numbers.
    expect(found.filter((text) => !/^(§[^§]+§|\d{1,2})$/.test(text))).toEqual([]);
  });

  test('says that the image did not load, and offers neither button', async ({ page }) => {
    await page.route('**/*.jpg', (route) => route.abort());
    await openSim(page);
    await expect(tid(page, 'status')).toContainText(SK['sim015.status.error']);
    await expect(tid(page, 'find')).toBeDisabled();
    await expect(tid(page, 'save')).toBeDisabled();
  });

  test('is ready soon after it is opened on a slowed processor', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const began = Date.now();
    await openSim(page);
    await expect(tid(page, 'find')).toBeEnabled();
    const milliseconds = Date.now() - began;
    test.info().annotations.push({ type: 'ready after', description: `${milliseconds} ms` });
    expect(milliseconds).toBeLessThan(8000);
  });
});
