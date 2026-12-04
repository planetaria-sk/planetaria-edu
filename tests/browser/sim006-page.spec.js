import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, watch, tid } from './helpers.js';
import { NBSP, openSim, holdAt, clock, status } from './sim006-helpers.js';

const LABELS = ['supernova', 'source', 'cluster', 'galaxy', 'earth', 'zone'];
const RIGHT_LABELS = ['light', 'lens', 'arcs', 'fifth'];
const FACTS = [
  'lens',
  'galaxy',
  'found',
  'earlier',
  'predicted',
  'fifth',
  'delay',
  'order',
  'name',
];
const WIDE = ":root { --font-body: Verdana, 'DejaVu Sans', sans-serif; }";
const CREDIT = 'NASA & ESA and P. Kelly (University of California, Berkeley)';

/** Text a learner can see or hear, outside the places where cited numbers belong. */
const uncitedText = (page) =>
  page.evaluate(() => {
    const cited = '[data-region="title"],[data-region="facts"],[data-region="sources"],.credit';
    const texts = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const parent = node.parentElement;
      if (parent.closest(cited) || ['SCRIPT', 'STYLE'].includes(parent.tagName)) continue;
      if (node.textContent.trim() && parent.checkVisibility({ visibilityProperty: true })) {
        texts.push(node.textContent);
      }
    }
    for (const element of document.querySelectorAll(
      '[aria-label],[aria-valuetext],[alt],[title]',
    )) {
      if (element.closest(cited)) continue;
      for (const name of ['aria-label', 'aria-valuetext', 'alt', 'title']) {
        if (element.hasAttribute(name)) texts.push(element.getAttribute(name));
      }
    }
    return texts;
  });

/** Boxes of the visible labels of a view, relative to its stage. */
const labelBoxes = (page, view) =>
  page.evaluate((name) => {
    const stage = document.querySelector(`[data-region="view-${name}"] .stage-box`);
    const origin = stage.getBoundingClientRect();
    return [...stage.querySelectorAll('.body-label')]
      .filter((label) => label.checkVisibility({ visibilityProperty: true }))
      .map((label) => {
        const r = label.getBoundingClientRect();
        return {
          id: label.dataset.testid,
          left: r.left - origin.left,
          top: r.top - origin.top,
          right: r.right - origin.left,
          bottom: r.bottom - origin.top,
          width: origin.width,
          height: origin.height,
        };
      });
  }, view);

function expectFramed(boxes) {
  for (const box of boxes) {
    expect(box.left, box.id).toBeGreaterThanOrEqual(0);
    expect(box.top, box.id).toBeGreaterThanOrEqual(0);
    expect(box.right, box.id).toBeLessThanOrEqual(box.width + 0.5);
    expect(box.bottom, box.id).toBeLessThanOrEqual(box.height + 0.5);
  }
  for (const [i, a] of boxes.entries()) {
    for (const b of boxes.slice(i + 1)) {
      const apart =
        a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
      expect(apart, `${a.id} and ${b.id}`).toBe(true);
    }
  }
}

for (const vp of VIEWPORTS) {
  test.describe(`SIM-006 page at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('loads and plays to the end with no console errors or failed requests', async ({
      page,
    }) => {
      const problems = watch(page);
      await openSim(page);
      await holdAt(page, 0.97);
      await tid(page, 'play-toggle').click();
      await expect.poll(async () => (await clock(page)).finished, { timeout: 8000 }).toBe(true);
      await page.locator('[data-region="image"] img').scrollIntoViewIfNeeded();
      expect(problems).toEqual([]);
      expect(await page.evaluate(() => window.__textDrawn)).toBe(false);
    });

    test('says that it is an illustration, near the picture', async ({ page }) => {
      await openSim(page);
      await expect(page).toHaveTitle(SK['sim006.title']);
      await expect(page.locator('h1')).toHaveText(SK['sim006.title']);
      for (const name of ['kind', 'statement']) {
        const line = page.locator(`[data-region="${name}"]`);
        await expect(line).toHaveText(SK[`sim006.${name}`]);
        await expect(line).toBeInViewport({ ratio: 1 });
      }
      await expect(page.locator('[data-region="view-side"] figcaption')).toHaveText(
        SK['sim006.view.side'],
      );
      await expect(page.locator('[data-region="view-telescope"] figcaption')).toHaveText(
        SK['sim006.view.telescope'],
      );
      await expect(tid(page, 'stage')).toHaveAttribute('aria-label', SK['sim006.aria.side']);
      await expect(tid(page, 'stage-telescope')).toHaveAttribute(
        'aria-label',
        SK['sim006.aria.telescope'],
      );
    });

    test('lays the views side by side on a wide window and one above the other else', async ({
      page,
    }) => {
      await openSim(page);
      const side = await page.locator('[data-region="view-side"]').boundingBox();
      const telescope = await page.locator('[data-region="view-telescope"]').boundingBox();
      if (vp.width >= 1024) {
        expect(telescope.y).toBe(side.y);
        expect(telescope.x).toBeGreaterThan(side.x + side.width - 1);
      } else {
        expect(telescope.y).toBeGreaterThanOrEqual(side.y + side.height);
      }
    });

    test('is ready at the start: nothing moves by itself, no image yet', async ({ page }) => {
      await openSim(page);
      expect(await clock(page)).toEqual({ time: 0, state: 'stopped', finished: false });
      await expect(status(page)).toHaveText(SK['sim006.status.ready']);
      await expect(tid(page, 'label-fifth')).toBeHidden();
      await expect(tid(page, 'step')).toBeHidden();
      await expect(tid(page, 'play-toggle')).toBeEnabled();
      await page.waitForTimeout(300);
      expect((await clock(page)).time).toBe(0);
    });

    test('keeps the names of the cluster and the zone clear of what they name', async ({
      page,
    }) => {
      await openSim(page);
      for (const family of [null, WIDE]) {
        if (family) await page.addStyleTag({ content: family });
        // Labels are placed when the picture is drawn.
        await holdAt(page, family ? 0.5 : 0.4);
        const side = await page.evaluate(() => window.sim006.layout().side);
        const boxes = Object.fromEntries((await labelBoxes(page, 'side')).map((b) => [b.id, b]));
        const cluster = boxes['label-cluster'];
        const zone = boxes['label-zone'];
        const { x, y, radius } = side.zone;
        const nearest = (b) =>
          Math.hypot(
            x - Math.max(b.left, Math.min(x, b.right)),
            y - Math.max(b.top, Math.min(y, b.bottom)),
          );
        const farthest = (b) =>
          Math.hypot(Math.max(x - b.left, b.right - x), Math.max(y - b.top, b.bottom - y));

        // The cluster's name lies inside the zone, on no galaxy and on no path.
        expect(farthest(cluster)).toBeLessThanOrEqual(radius - 2);
        for (const member of [...side.members, side.galaxy]) {
          for (const b of [cluster, zone]) {
            const clear = Math.hypot(
              member.x - Math.max(b.left, Math.min(member.x, b.right)),
              member.y - Math.max(b.top, Math.min(member.y, b.bottom)),
            );
            expect(clear).toBeGreaterThanOrEqual(member.radius);
          }
        }
        const on = (b, p) => p.x > b.left && p.x < b.right && p.y > b.top && p.y < b.bottom;
        for (const path of side.paths) {
          expect(
            path.points.filter((p) => on(cluster, p)),
            path.id,
          ).toEqual([]);
          expect(
            path.points.filter((p) => on(zone, p)),
            path.id,
          ).toEqual([]);
        }
        // The zone's name lies just outside its edge, with room left to the frame.
        expect(nearest(zone)).toBeGreaterThanOrEqual(radius + 2);
        expect(nearest(zone)).toBeLessThanOrEqual(radius + 12);
        expect(zone.bottom).toBeLessThanOrEqual(zone.height - 4);
        expect(zone.height - (y + radius)).toBeGreaterThanOrEqual(0.1 * zone.height);
      }
    });

    test('keeps the name of the scrub slider on one line, also in a wide font', async ({
      page,
    }) => {
      await openSim(page);
      for (const family of [null, WIDE]) {
        if (family) await page.addStyleTag({ content: family });
        const lines = await page.locator('label[for="scrub"]').evaluate((label) => {
          const range = document.createRange();
          range.selectNodeContents(label);
          return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
        });
        expect(lines, family ?? 'system font').toBe(1);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
          ),
          family ?? 'system font',
        ).toBe(true);
      }
    });

    test('sets the explanation as one flow with even spacing', async ({ page }) => {
      await openSim(page);
      const boxes = await page.locator('[data-region="explanation"] p').evaluateAll((all) =>
        all.map((p) => {
          const r = p.getBoundingClientRect();
          return { x: Math.round(r.x), top: r.top, bottom: r.bottom };
        }),
      );
      const columns = [...new Set(boxes.map((b) => b.x))];
      expect(columns).toHaveLength(vp.width >= 1024 ? 2 : 1);
      // The text runs down the first column and then down the second.
      expect(boxes.map((b) => b.x)).toEqual([...boxes.map((b) => b.x)].sort((a, b) => a - b));
      const gaps = [];
      for (const x of columns) {
        const column = boxes.filter((b) => b.x === x);
        expect(Math.abs(column[0].top - boxes[0].top)).toBeLessThanOrEqual(1);
        for (let i = 1; i < column.length; i++) gaps.push(column[i].top - column[i - 1].bottom);
      }
      expect(gaps.length).toBeGreaterThanOrEqual(2);
      expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThanOrEqual(1);
      expect(Math.min(...gaps)).toBeGreaterThan(0);
    });

    test('says the state once, in a readout that announces a change of it', async ({ page }) => {
      await openSim(page);
      await expect(page.locator('[data-region="status"], [data-row]')).toHaveCount(0);
      await expect(status(page)).toHaveAttribute('aria-live', 'polite');
      await holdAt(page, 0.1);
      await status(page).evaluate((readout) => {
        window.__changes = 0;
        new MutationObserver((records) => (window.__changes += records.length)).observe(readout, {
          subtree: true,
          childList: true,
          characterData: true,
        });
      });
      // The same words again are not written again, so that nothing is announced twice.
      await holdAt(page, 0.12);
      await holdAt(page, 0.14);
      await expect(status(page)).toHaveText(SK['sim006.status.travelling']);
      expect(await page.evaluate(() => window.__changes)).toBe(0);
      await holdAt(page, 1);
      await expect(status(page)).toHaveText(SK['sim006.status.finished']);
      expect(await page.evaluate(() => window.__changes)).toBeGreaterThan(0);
    });

    test('shows no number outside the title, the cited facts, the credit and the sources', async ({
      page,
    }) => {
      await openSim(page);
      for (const progress of [0, 0.45, 0.7, 0.9, 1]) {
        await holdAt(page, progress);
        const texts = await uncitedText(page);
        expect(texts.length).toBeGreaterThan(20);
        expect(texts.filter((text) => /\d/.test(text))).toEqual([]);
      }
    });

    test('keeps the views and their labels in frame, no label on another', async ({ page }) => {
      await openSim(page);
      for (const progress of [0, 0.6, 1]) {
        await holdAt(page, progress);
        const side = await labelBoxes(page, 'side');
        const telescope = await labelBoxes(page, 'telescope');
        expect(side.map((b) => b.id)).toEqual(LABELS.map((n) => `label-${n}`));
        expect(telescope.map((b) => b.id)).toEqual(
          RIGHT_LABELS.filter((n) => n !== 'fifth' || progress === 1).map((n) => `label-${n}`),
        );
        expectFramed(side);
        expectFramed(telescope);
      }
      for (const name of LABELS)
        await expect(tid(page, `label-${name}`)).toHaveText(SK[`sim006.label.${name}`]);
      for (const name of RIGHT_LABELS)
        await expect(tid(page, `label-${name}`)).toHaveText(SK[`sim006.label.${name}`]);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        ),
      ).toBe(true);
    });

    test('tells the real event as cited facts', async ({ page }) => {
      await openSim(page);
      const rows = page.locator('[data-region="facts"] li');
      await expect(rows).toHaveCount(FACTS.length);
      expect(await rows.evaluateAll((all) => all.map((li) => li.dataset.fact))).toEqual(FACTS);
      const text = (id) => page.locator(`[data-fact="${id}"] .fact-text`);
      await expect(text('found')).toContainText(`10.${NBSP}novembra${NBSP}2014`);
      await expect(text('earlier')).toContainText('1994 až 2004');
      await expect(text('fifth')).toContainText(`11.${NBSP}decembra${NBSP}2015`);
      await expect(text('delay')).toContainText(`376${NBSP}dní`);
      await expect(text('delay')).toContainText(`6${NBSP}dní`);
      await expect(text('name')).toHaveText(SK['sim006.facts.name']);
      await expect(page.locator('[data-region="facts"]')).not.toContainText('{');
      const sources = await page
        .locator('[data-region="sources"] li')
        .evaluateAll((all) => all.map((li) => li.id));
      expect(sources.length).toBeGreaterThanOrEqual(6);
      for (const id of FACTS) {
        const refs = await page
          .locator(`[data-fact="${id}"] a`)
          .evaluateAll((all) => all.map((a) => a.getAttribute('href').slice(1)));
        expect(refs.length, id).toBeGreaterThanOrEqual(1);
        for (const ref of refs) expect(sources).toContain(ref);
      }
      for (const link of await page.locator('[data-region="sources"] a').all()) {
        await expect(link).toHaveAttribute('href', /^https:\/\//);
      }
    });

    test('shows the authentic image with its credit, licence and page', async ({ page }) => {
      await openSim(page);
      const figure = page.locator('[data-region="image"]');
      const image = figure.locator('img');
      await image.scrollIntoViewIfNeeded();
      await expect(image).toHaveAttribute('src', '../../assets/images/esahubble-heic1525a.jpg');
      await expect(image).toHaveAttribute('alt', SK['sim006.image.alt']);
      await expect.poll(() => image.evaluate((i) => i.naturalWidth)).toBe(1182);
      const box = await image.boundingBox();
      expect(box.width / box.height).toBeCloseTo(1182 / 678, 1);
      await expect(figure.locator('.credit')).toContainText(CREDIT);
      await expect(figure.locator('a[rel="license"]')).toHaveAttribute(
        'href',
        'https://creativecommons.org/licenses/by/4.0/',
      );
      await expect(tid(page, 'image-page')).toHaveAttribute(
        'href',
        'https://esahubble.org/images/heic1525a/',
      );
    });
  });
}

test('SIM-006: no user-facing literal outside the locale files', async ({ page }) => {
  await page.route('**/locales/**/*.json', async (route) => {
    const response = await route.fetch();
    const data = await response.json();
    const marked = Object.fromEntries(Object.keys(data).map((k) => [k, `§${k}§`]));
    await route.fulfill({ response, json: marked });
  });
  await openSim(page);
  const found = await page.evaluate(() => {
    const texts = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (['SCRIPT', 'STYLE'].includes(node.parentElement.tagName)) continue;
      if (node.textContent.trim()) texts.push(node.textContent.trim());
    }
    for (const element of document.querySelectorAll('[aria-label],[title],[alt]')) {
      for (const name of ['aria-label', 'title', 'alt']) {
        if (element.hasAttribute(name)) texts.push(element.getAttribute(name));
      }
    }
    return { texts, title: document.title };
  });
  // A marker, a reference number or the punctuation between reference numbers.
  expect(found.texts.filter((t) => !/^(§[^§]+§|\d+|,)$/.test(t))).toEqual([]);
  expect(found.title).toMatch(/^§[^§]+§$/);
});
