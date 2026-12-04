// On-demand screenshots of SIM-015 for the owner's direction check (WORKFLOW step 3), as chore c7
// asks for them, with the figures its report states.
//   CAPTURE=1 npx playwright test sim015-capture
// Excluded from the normal run by playwright.config.js. Output is gitignored.
import { test, expect } from '@playwright/test';
import { mkdirSync, statSync } from 'node:fs';
import { VIEWPORTS, tid } from './helpers.js';
import { SHOWN, openSim, holdAt, toMarked, toFilled, clickRect } from './sim015-helpers.js';

const DIR = new URL('./screenshots/', import.meta.url).pathname;
/** The chosen pair of the captures: the object at the left edge of the picture. */
const EDGE = 26;

function shooter(page, width) {
  mkdirSync(DIR, { recursive: true });
  return async (order, name) => {
    const path = `${DIR}${order}-c7-${name}-${width}.png`;
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path, fullPage: true });
    expect(statSync(path).size).toBeGreaterThan(5000);
  };
}

for (const { w, h } of [
  { w: 1440, h: 900 },
  { w: 390, h: 844 },
]) {
  test.describe(`capture SIM-015 at ${w}`, () => {
    test.use({ viewport: { width: w, height: h } });

    test('every state a learner meets', async ({ page }) => {
      const snap = shooter(page, w);
      await openSim(page);
      await snap('01', 'ready');
      await tid(page, 'find').click();
      await holdAt(page, 1.7);
      await snap('02', 'marking');
      await holdAt(page, 100);
      await snap('03', 'marked');
      await tid(page, 'save').click();
      await holdAt(page, 4.8);
      await snap('04', 'travelling');
      await holdAt(page, 100);
      await snap('05', 'filled');
      await clickRect(page, EDGE);
      await snap('06', 'chosen');
      await tid(page, 'labels-switch').click();
      await snap('07', 'labels-off');
      await openSim(page, { reducedMotion: true });
      await toMarked(page);
      await snap('08', 'reduced-motion-marked');
    });
  });
}

test.describe('capture SIM-015 at 1024', () => {
  test.use({ viewport: { width: 1024, height: 768 } });

  test('ready, filled and a chosen pair, also in the smallest slots', async ({ page }) => {
    const snap = shooter(page, 1024);
    await openSim(page);
    await snap('09', 'ready');
    await toFilled(page);
    await snap('10', 'filled');
    await clickRect(page, EDGE);
    await snap('11', 'chosen');
    // A window so tall that the right column keeps its least width: the smallest slots.
    await page.setViewportSize({ width: 1024, height: 1366 });
    await snap('12', 'chosen-smallest-slots');
  });
});

for (const vp of VIEWPORTS) {
  test.describe(`figures of SIM-015 at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('numbers that overlap or touch, and the numbers past the picture', async ({ page }) => {
      await openSim(page);
      await toFilled(page);
      const found = await page.evaluate((count) => {
        const get = (selector) => document.querySelector(selector).getBoundingClientRect();
        const tags = Array.from({ length: count }, (_, i) => get(`[data-testid="tag-${i + 1}"]`));
        const round = (value) => Math.round(value * 10) / 10;
        const overlap = [];
        const touch = [];
        for (let i = 0; i < count; i++) {
          for (let j = i + 1; j < count; j++) {
            const [a, b] = [tags[i], tags[j]];
            const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (x > 0.5 && y > 0.5) overlap.push(`${i + 1}/${j + 1} ${round(x)}x${round(y)}`);
            else if (x > -0.5 && y > -0.5) touch.push(`${i + 1}/${j + 1}`);
          }
        }
        const stage = get('.stage-box');
        const past = [];
        for (const [i, t] of tags.entries()) {
          const by = {
            left: stage.left - t.left,
            top: stage.top - t.top,
            right: t.right - stage.right,
          };
          for (const [side, distance] of Object.entries(by)) {
            if (distance <= 0.5) continue;
            // The nearest text of the page beside the picture, in a straight line.
            let nearest = Infinity;
            for (const selector of ['[data-region="statement"]', '[data-region="credit"]']) {
              const r = get(selector);
              const dx = Math.max(r.left - t.right, t.left - r.right, 0);
              const dy = Math.max(r.top - t.bottom, t.top - r.bottom, 0);
              nearest = Math.min(nearest, Math.hypot(dx, dy));
            }
            past.push({
              number: i + 1,
              side,
              pastPicture: round(distance),
              width: round(t.width),
              fromWindowEdge: round(t.left),
              fromNearestText: round(nearest),
            });
          }
        }
        const root = document.documentElement;
        return {
          overlap,
          touch,
          past,
          scrollWidth: root.scrollWidth,
          clientWidth: root.clientWidth,
          slot: round(get('[data-testid="slot-1"]').width),
          picture: round(stage.width),
          lowest: round(Math.max(get('[data-region="library"]').bottom, get('figure').bottom)),
        };
      }, SHOWN);
      console.log(vp.name, JSON.stringify(found));
      expect(found.scrollWidth).toBeLessThanOrEqual(found.clientWidth);
    });
  });
}
