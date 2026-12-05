import { test, expect } from '@playwright/test';
import { tid } from './helpers.js';
import { openSim, scrubTo, select } from './sim005-helpers.js';

// PL-5.2: the same parameters and frame number give the same state and the same pictures.
const FRAMES = [
  [{ system: 'jupiter' }, 100],
  [{ system: 'earth-moon', enlarged: true }, 300],
  [{ system: 'model-ring', progress: 0.4, rings: true }, 60],
];

test('two independent runs give identical frames', async ({ browser, baseURL }) => {
  const runs = [];
  for (let run = 0; run < 2; run++) {
    const context = await browser.newContext({ baseURL, viewport: { width: 1024, height: 768 } });
    const page = await context.newPage();
    await openSim(page);
    // A different history before rendering must not matter.
    if (run === 1) {
      await select(page, 'saturn');
      await scrubTo(page, 0.8);
      await tid(page, 'labels-switch').click();
    }
    const frames = [];
    for (const [parameters, n] of FRAMES) {
      frames.push(
        await page.evaluate(
          ([p, frame]) => ({
            state: window.sim005.renderFrame(p, frame, 60),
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
  expect(new Set(runs[0].map((f) => f.pictures[0])).size).toBe(FRAMES.length);
});
