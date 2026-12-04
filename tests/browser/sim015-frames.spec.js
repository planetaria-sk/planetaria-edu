import { test, expect } from '@playwright/test';
import { tid } from './helpers.js';
import { openSim, toFilled } from './sim015-helpers.js';

test('SIM-015 frames are identical from run to run, whatever happened before', async ({
  browser,
  baseURL,
}) => {
  const runs = [];
  for (let run = 0; run < 2; run++) {
    const context = await browser.newContext({ baseURL, viewport: { width: 1024, height: 768 } });
    const page = await context.newPage();
    await openSim(page);
    if (run === 1) await toFilled(page);
    const frames = [];
    for (const [parameters, n] of [
      [{ step: 'find' }, 40],
      [{ step: 'find' }, 1000],
      [{ step: 'save' }, 40],
      [{ step: 'save', chosen: 5 }, 100],
      [{ step: 'save' }, 1000],
    ]) {
      const shown = await page.evaluate(
        ([p, frame]) => window.sim015.renderFrame(p, frame, 60),
        [parameters, n],
      );
      frames.push({
        shown,
        canvas: await tid(page, 'stage').evaluate((c) => c.toDataURL()),
        // The picture of a frame: the image with its numbers, the library and where every copy
        // is. The buttons are not part of it.
        image: (await page.locator('[data-region="stage"]').screenshot()).toString('base64'),
        library: (await page.locator('[data-region="library"]').screenshot()).toString('base64'),
        copies: await page
          .locator('[data-testid^="cutout-"]')
          .evaluateAll((all) => all.map((c) => JSON.stringify(c.getBoundingClientRect()))),
      });
    }
    runs.push(frames);
    await context.close();
  }
  expect(runs[1]).toEqual(runs[0]);
  expect(new Set(runs[0].map((f) => f.image + f.library + f.copies)).size).toBe(5);
});
