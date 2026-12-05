import { test, expect } from '@playwright/test';
import { tid } from './helpers.js';
import { choose, openSim, scrubShare, value } from './sim004-helpers.js';

// PL-5.2: frame n is the same whatever happened before.
test('frames are identical from run to run, picture and values', async ({ browser, baseURL }) => {
  const parameters = { preset: 'tenKm', fired: ['car', 'circular'] };
  const runs = [];
  for (let run = 0; run < 2; run++) {
    const context = await browser.newContext({ baseURL, viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await openSim(page);
    if (run === 1) {
      await choose(page, 'escape');
      await scrubShare(page, 0.7);
      await tid(page, 'play-toggle').click();
    }
    const frames = [];
    for (const n of [0, 300, 1200, 2100]) {
      const state = await page.evaluate(
        ([p, frame]) => window.sim004.renderFrame(p, frame, 60),
        [parameters, n],
      );
      frames.push({
        time: state.time,
        stage: await tid(page, 'stage').evaluate((c) => c.toDataURL()),
        type: await value(page, 'type').innerText(),
        labels: await page.locator('.body-label:visible').allInnerTexts(),
      });
    }
    runs.push(frames);
    await context.close();
  }
  expect(runs[1]).toEqual(runs[0]);
  const [first, second, third, last] = runs[0];
  expect(second.time).toBeCloseTo(3000, 9);
  expect(third.time).toBeCloseTo(12000, 9);
  expect(last.stage).not.toBe(first.stage);
  expect(third.stage).not.toBe(second.stage);
});
