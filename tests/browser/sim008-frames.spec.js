import { test, expect } from '@playwright/test';
import { tid } from './helpers.js';
import { choose, openSim, pictures, place, value } from './sim008-helpers.js';

// PL-5.2 and SIM-008.11: frame n is the same whatever happened before.
test('frames are identical from run to run, pictures and values', async ({ browser, baseURL }) => {
  const parameters = { preset: 'cluster', time: 5, massFactor: 2 };
  const runs = [];
  for (let run = 0; run < 2; run++) {
    const context = await browser.newContext({ baseURL, viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await openSim(page);
    if (run === 1) {
      await choose(page, 'star');
      await place(page, 1.3);
      await tid(page, 'play-toggle').click();
    }
    const frames = [];
    for (const n of [0, 150, 300, 600]) {
      const state = await page.evaluate(
        ([p, frame]) => window.sim008.renderFrame(p, frame, 60),
        [parameters, n],
      );
      frames.push({
        time: state.time,
        pictures: await pictures(page),
        brightening: await value(page, 'brightening').innerText(),
        labels: await page.locator('.body-label:visible').allInnerTexts(),
      });
    }
    runs.push(frames);
    await context.close();
  }
  expect(runs[1]).toEqual(runs[0]);
  const [first, , ring, last] = runs[0];
  expect(ring.time).toBe(10);
  expect(last.time).toBe(15);
  expect(ring.pictures[1]).not.toBe(first.pictures[1]);
  expect(last.pictures[0]).not.toBe(ring.pictures[0]);
});
