import { test, expect } from '@playwright/test';
import { tid } from './helpers.js';
import { MEGAYEAR, openSim, scrubTo, setDark } from './sim012-helpers.js';

// PL-5.2: the same parameters and frame number give the same state and the same pictures.
const FRAMES = [
  [{ offset: 0 }, 60],
  [{ offset: 400 * MEGAYEAR, amount: 0 }, 120],
  [{ offset: 900 * MEGAYEAR, amount: 1.5, distance: 9, speed: 100 }, 240],
];

test('two independent runs give identical frames', async ({ browser, baseURL }) => {
  const runs = [];
  for (let run = 0; run < 2; run++) {
    const context = await browser.newContext({ baseURL, viewport: { width: 1024, height: 768 } });
    const page = await context.newPage();
    await openSim(page);
    // A different history before rendering must not matter.
    if (run === 1) {
      await scrubTo(page, 700 * MEGAYEAR);
      await setDark(page, 0.2);
      await tid(page, 'labels-switch').click();
    }
    const frames = [];
    for (const [parameters, n] of FRAMES) {
      frames.push(
        await page.evaluate(
          ([p, frame]) => ({
            state: window.sim012.renderFrame(p, frame, 60),
            pictures: [...document.querySelectorAll('canvas')].map((c) => c.toDataURL()),
          }),
          [parameters, n],
        ),
      );
    }
    runs.push(frames);
    await context.close();
  }
  expect(runs[1]).toEqual(runs[0]);
  expect(new Set(runs[0].map((f) => f.pictures[1])).size).toBe(FRAMES.length);
});
