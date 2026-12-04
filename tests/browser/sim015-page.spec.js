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
      const [statement, work, stage, credit, controls, status, library, explanation, sources] =
        await Promise.all(
          [
            'statement',
            'work',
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
      expect(credit.y).toBeGreaterThanOrEqual(stage.y + stage.height);
      expect(status.y).toBeGreaterThanOrEqual(controls.y + controls.height - 1);
      expect(library.y).toBeGreaterThanOrEqual(status.y + status.height - 1);
      if (vp.width >= 1024) {
        // The columns of Earth - Mars communication and the transfer to Mars: the picture as
        // large as the window height allows, with at least 400 px and the gap left for the right
        // column. (Kepler's second law keeps 440 px for its own right column.)
        const picture = Math.min(vp.height - 300, work.width - 400 - 12);
        expect(Math.abs(stage.width - picture)).toBeLessThanOrEqual(1);
        expect(Math.abs(controls.y - stage.y)).toBeLessThanOrEqual(1);
        for (const box of [controls, status, library]) {
          expect(Math.abs(box.x - stage.x - stage.width - 12)).toBeLessThanOrEqual(1);
          expect(box.y + box.height).toBeLessThanOrEqual(vp.height);
        }
        expect(credit.y + credit.height).toBeLessThanOrEqual(vp.height);
      } else {
        expect(controls.y).toBeGreaterThanOrEqual(credit.y + credit.height);
      }
      expect(explanation.y).toBeGreaterThanOrEqual(
        Math.max(library.y + library.height, credit.y + credit.height),
      );
      expect(explanation.width).toBeGreaterThanOrEqual(work.width - 1);
      expect(sources.y).toBeGreaterThanOrEqual(explanation.y + explanation.height);
    });

    test('sets the controls in two rows and the empty message by the heading (A3)', async ({
      page,
    }) => {
      test.skip(vp.width < 1024, 'the wide arrangement only');
      await openSim(page);
      const box = (id) => tid(page, id).boundingBox();
      const [find, save, reset] = await Promise.all(['find', 'save', 'reset'].map(box));
      const labels = await page.locator('#labels').boundingBox();
      expect(Math.abs(save.y - find.y)).toBeLessThanOrEqual(0.5);
      expect(reset.y).toBeGreaterThanOrEqual(find.y + find.height);
      expect(Math.abs(reset.x - find.x)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(labels.y + labels.height / 2 - reset.y - reset.height / 2)).toBeLessThan(1);
      expect(labels.x).toBeGreaterThanOrEqual(reset.x + reset.width);
      const heading = await page.locator('#library-heading').boundingBox();
      const empty = await box('empty');
      expect(empty.y).toBeLessThan(heading.y + heading.height);
      expect(empty.y + empty.height).toBeGreaterThan(heading.y);
      expect(empty.x).toBeGreaterThanOrEqual(heading.x + heading.width);
    });

    test('lays the slots seven to a row where wide, else at 80 px (A2)', async ({ page }) => {
      await openSim(page);
      const library = await region(page, 'library');
      const slots = await page
        .locator('[data-testid^="slot-"]')
        .evaluateAll((all) => all.map((s) => s.getBoundingClientRect().toJSON()));
      const side = vp.width >= 1024 ? Math.min(80, (library.width - 6 * 4) / 7) : 80;
      for (const slot of slots) {
        expect(Math.abs(slot.width - side)).toBeLessThanOrEqual(0.1);
        expect(Math.abs(slot.height - side)).toBeLessThanOrEqual(0.1);
        expect(slot.right).toBeLessThanOrEqual(library.x + library.width + 0.5);
      }
      const firstRow = slots.filter((slot) => Math.abs(slot.y - slots[0].y) < 1).length;
      if (vp.width >= 1024) expect(firstRow).toBe(7);
    });

    for (const reducedMotion of [false, true]) {
      const motion = reducedMotion ? 'with reduced motion' : 'with motion';
      test(`fits the module without scrolling ${motion}, also in a wide font`, async ({ page }) => {
        test.skip(vp.width < 1024, 'narrow windows scroll by design');
        await openSim(page, { reducedMotion });
        for (const family of [null, "Verdana, 'DejaVu Sans', sans-serif"]) {
          if (family) await page.addStyleTag({ content: `:root { --font-body: ${family}; }` });
          for (const when of ['ready', 'filled']) {
            if (when === 'filled') await toFilled(page);
            for (const name of ['stage', 'credit', 'controls', 'status', 'library']) {
              const box = await region(page, name);
              expect(box.y + box.height, `${name}, ${when}, ${family}`).toBeLessThanOrEqual(
                vp.height,
              );
            }
          }
          await tid(page, 'reset').click();
        }
      });
    }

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
      await holdAt(page, 4.7);
      expect(await places(), 'travelling').toEqual(first);
      await holdAt(page, 100);
      expect(await places(), 'filled').toEqual(first);
      await tid(page, 'labels-switch').click();
      expect(await places(), 'labels off').toEqual(first);
      await tid(page, 'reset').click();
      expect(await places(), 'reset').toEqual(first);
    });

    for (const reducedMotion of [false, true]) {
      const motion = reducedMotion ? 'with reduced motion' : 'with motion';
      test(`moves and resizes no control or slot ${motion}`, async ({ page }) => {
        test.skip(vp.width < 1024, 'the criterion of chore c7 is for the wide windows');
        await openSim(page, { reducedMotion });
        const places = () =>
          page.evaluate(() => {
            window.scrollTo(0, 0);
            return [
              ...document.querySelectorAll('[data-region], #controls button, #labels, .slot'),
            ].map((node) => JSON.stringify(node.getBoundingClientRect()));
          });
        const first = await places();
        await toMarked(page);
        expect(await places(), 'marked').toEqual(first);
        await clickRect(page, 4);
        expect(await places(), 'chosen').toEqual(first);
        await tid(page, 'save').click();
        await holdAt(page, 100);
        expect(await places(), 'filled').toEqual(first);
        await tid(page, 'reset').click();
        expect(await places(), 'reset').toEqual(first);
      });
    }

    test('keeps rectangles and the filled library inside their boxes, numbers in the window (A5)', async ({
      page,
    }) => {
      await openSim(page);
      await toFilled(page);
      const stage = await page.locator('.stage-box').boundingBox();
      for (let i = 1; i <= SHOWN; i++) {
        const box = await tid(page, `rect-${i}`).boundingBox();
        expect(box.x, `rect ${i}`).toBeGreaterThanOrEqual(stage.x - 0.5);
        expect(box.y).toBeGreaterThanOrEqual(stage.y - 0.5);
        expect(box.x + box.width).toBeLessThanOrEqual(stage.x + stage.width + 0.5);
        expect(box.y + box.height).toBeLessThanOrEqual(stage.y + stage.height + 0.5);
      }
      // A number keeps its place at the corner and may reach past the picture, into the page.
      const view = await page.evaluate(() => ({
        width: document.documentElement.clientWidth,
        height: document.documentElement.scrollHeight,
        scrolled: window.scrollY,
      }));
      for (let i = 1; i <= SHOWN; i++) {
        const box = await tid(page, `tag-${i}`).boundingBox();
        expect(box.x, `number ${i}`).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width, `number ${i}`).toBeLessThanOrEqual(view.width);
        expect(box.y + view.scrolled, `number ${i}`).toBeGreaterThanOrEqual(0);
        expect(box.y + view.scrolled + box.height, `number ${i}`).toBeLessThanOrEqual(view.height);
      }
      const library = await region(page, 'library');
      for (let i = 1; i <= SHOWN; i++) {
        const box = await tid(page, `cutout-${i}`).boundingBox();
        expect(box.y, `cut-out ${i}`).toBeGreaterThanOrEqual(library.y);
        expect(box.y + box.height).toBeLessThanOrEqual(library.y + library.height + 0.5);
      }
      expect(await noOverflow(page)).toBe(true);
    });

    test('cuts no number off, and lets none cover the text of the page (A5)', async ({ page }) => {
      await openSim(page);
      const look = () =>
        page.evaluate((count) => {
          const stage = document.querySelector('.stage-box');
          const texts = [];
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          while (walker.nextNode()) {
            const node = walker.currentNode;
            const parent = node.parentElement;
            if (!node.textContent.trim() || stage.contains(parent)) continue;
            if (!parent.checkVisibility({ visibilityProperty: true })) continue;
            const range = document.createRange();
            range.selectNodeContents(node);
            texts.push(...range.getClientRects());
          }
          const clipped = [];
          const covering = [];
          for (let i = 1; i <= count; i++) {
            const tag = document.querySelector(`[data-testid="tag-${i}"]`);
            const t = tag.getBoundingClientRect();
            if (t.left < 0 || t.right > document.documentElement.clientWidth) clipped.push(i);
            for (let box = tag.parentElement; box; box = box.parentElement) {
              const style = getComputedStyle(box);
              const cuts =
                [style.overflowX, style.overflowY].some((value) => value !== 'visible') ||
                style.clipPath !== 'none' ||
                /paint|strict|content/.test(style.contain);
              const own = box.getBoundingClientRect();
              const sticksOut =
                t.left < own.left - 0.5 ||
                t.right > own.right + 0.5 ||
                t.top < own.top - 0.5 ||
                t.bottom > own.bottom + 0.5;
              if (cuts && sticksOut) clipped.push(i);
            }
            if (
              texts.some(
                (r) => t.left < r.right && t.right > r.left && t.top < r.bottom && t.bottom > r.top,
              )
            ) {
              covering.push(i);
            }
          }
          return { texts: texts.length, clipped: [...new Set(clipped)], covering };
        }, SHOWN);
      for (const family of [null, "Verdana, 'DejaVu Sans', sans-serif"]) {
        if (family) await page.addStyleTag({ content: `:root { --font-body: ${family}; }` });
        for (const [when, reach] of [
          ['marked', toMarked],
          ['filled', toFilled],
        ]) {
          await tid(page, 'reset').click();
          await reach(page);
          const found = await look();
          expect(found.texts).toBeGreaterThan(20);
          expect(found, `${when}, ${family}`).toMatchObject({ clipped: [], covering: [] });
          expect(await noOverflow(page)).toBe(true);
        }
      }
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

// A2 and A4: the slots at 1024 px, where they are smallest. The floor is reached in a window so
// tall that the right column keeps only its least width of 400 px.
for (const [height, side] of [
  [768, 69.7],
  [1366, 53.7],
]) {
  test.describe(`SIM-015 library at 1024x${height}`, () => {
    test.use({ viewport: { width: 1024, height } });

    test(`keeps cut-outs, numbers and the chosen pair readable in slots of ${side} px`, async ({
      page,
    }) => {
      await openSim(page);
      await toFilled(page);
      await page.locator('[data-region="library"]').scrollIntoViewIfNeeded();
      const found = await page.evaluate((count) => {
        const get = (id) => document.querySelector(`[data-testid="${id}"]`);
        const slots = Array.from({ length: count }, (_, i) => get(`slot-${i + 1}`));
        const numbers = slots.map((slot) => slot.querySelector('.number'));
        // The pointer passes through the numbers; for this look they take it.
        for (const number of numbers) number.style.pointerEvents = 'auto';
        const failures = [];
        for (const [i, slot] of slots.entries()) {
          const s = slot.getBoundingClientRect();
          const cut = get(`cutout-${i + 1}`).getBoundingClientRect();
          if (
            Math.abs(Math.max(cut.width, cut.height) - (s.width - 8)) > 0.6 ||
            cut.left < s.left + 1.9 ||
            cut.top < s.top + 1.9 ||
            cut.right > s.right - 1.9 ||
            cut.bottom > s.bottom - 1.9
          ) {
            failures.push(`cut-out ${i + 1} does not fill its slot`);
          }
          window.sim015.session.choose(i);
          // The outline of the chosen slot reaches 4 px: no farther than the next slot.
          const next = slots[i + 1]?.getBoundingClientRect();
          if (next && Math.abs(next.top - s.top) < 1 && next.left - s.right < 3.9) {
            failures.push(`the outline of slot ${i + 1} reaches into slot ${i + 2}`);
          }
          const below = slots[i + 7]?.getBoundingClientRect();
          if (below && below.top - s.bottom < 3.9) {
            failures.push(`the outline of slot ${i + 1} reaches into slot ${i + 8}`);
          }
          if (getComputedStyle(slot).boxShadow === 'none') failures.push(`slot ${i + 1} plain`);
          for (const [j, number] of numbers.entries()) {
            const n = number.getBoundingClientRect();
            const own = slots[j].getBoundingClientRect();
            const inside = n.right <= own.right - 2 && n.bottom <= own.bottom - 2;
            const seen = [n.left + 1, n.right - 1].every((x) =>
              [n.top + 1, n.bottom - 1].every((y) => document.elementFromPoint(x, y) === number),
            );
            if (!inside || !seen) failures.push(`number ${j + 1} with ${i + 1} chosen`);
          }
          window.sim015.session.clearChoice();
        }
        return {
          side: slots[0].getBoundingClientRect().width,
          font: getComputedStyle(numbers[0]).fontSize,
          failures: [...new Set(failures)].slice(0, 5),
        };
      }, SHOWN);
      expect(Math.abs(found.side - side)).toBeLessThanOrEqual(0.1);
      expect(found).toMatchObject({ font: '12px', failures: [] });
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
