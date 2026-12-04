import { test, expect } from '@playwright/test';
import { tid } from './helpers.js';
import { openSim, holdAt } from './sim006-helpers.js';

test('SIM-006 frames are identical from run to run, whatever happened before', async ({
  browser,
  baseURL,
}) => {
  const runs = [];
  for (let run = 0; run < 2; run++) {
    const context = await browser.newContext({ baseURL, viewport: { width: 1024, height: 768 } });
    const page = await context.newPage();
    await openSim(page);
    if (run === 1) await holdAt(page, 0.93);
    const frames = [];
    for (const n of [0, 100, 480, 640, 1100]) {
      const shown = await page.evaluate((frame) => window.sim006.renderFrame({}, frame, 60), n);
      frames.push({
        shown,
        side: await tid(page, 'stage').evaluate((c) => c.toDataURL()),
        telescope: await tid(page, 'stage-telescope').evaluate((c) => c.toDataURL()),
        picture: (await page.locator('[data-region="stage"]').screenshot()).toString('base64'),
      });
    }
    runs.push(frames);
    await context.close();
  }
  expect(runs[1]).toEqual(runs[0]);
  expect(new Set(runs[0].map((f) => f.telescope)).size).toBeGreaterThanOrEqual(3);
});
