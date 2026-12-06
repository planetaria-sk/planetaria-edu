import { test, expect } from '@playwright/test';
import { tid } from './helpers.js';
import { choose, openSim, pictures, run, value } from './sim013-helpers.js';

// PL-5.2: frame n is the same whatever happened before.
test('frames are identical from run to run, pictures and values', async ({ browser, baseURL }) => {
  const parameters = { preset: 'cyg61', time: 1, marks: true };
  const runs = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    const context = await browser.newContext({ baseURL, viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await openSim(page);
    if (attempt === 1) {
      await choose(page, 'rsPup');
      await run(page, 'setSecond', true);
      await tid(page, 'play-toggle').click();
    }
    const frames = [];
    for (const n of [0, 120, 300]) {
      const state = await page.evaluate(
        ([p, frame]) => window.sim013.renderFrame(p, frame, 60),
        [parameters, n],
      );
      frames.push({
        time: state.time,
        pictures: await pictures(page),
        parallax: await value(page, 'parallax').innerText(),
        labels: await page.locator('.body-label:visible').allInnerTexts(),
      });
    }
    runs.push(frames);
    await context.close();
  }
  expect(runs[1]).toEqual(runs[0]);
  const [first, , last] = runs[0];
  expect(first.time).toBe(1);
  expect(last.time).toBe(6);
  expect(last.pictures[0]).not.toBe(first.pictures[0]);
  expect(last.pictures[1]).not.toBe(first.pictures[1]);
});
