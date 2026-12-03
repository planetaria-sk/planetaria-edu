import { test, expect } from '@playwright/test';
import { openSim, DEFAULT, INSIDE, OPENS } from './sim002-helpers.js';

// PL-5.2: the same parameters and frame number give the same state and the same picture.
const FRAMES = [
  [{ time: DEFAULT, launch: true }, 30], // waiting
  [{ time: INSIDE, launch: true }, 600], // in flight
  [{ time: INSIDE, launch: true, orbitalDays: 100 }, 600], // arrived
  [{ time: DEFAULT, launch: true }, 600], // in flight after the wait
];

test('two independent runs give identical frames', async ({ browser, baseURL }) => {
  const runs = [];
  for (let run = 0; run < 2; run++) {
    const context = await browser.newContext({ baseURL, viewport: { width: 1024, height: 768 } });
    const page = await context.newPage();
    await openSim(page);
    if (run === 1) {
      // A different history before rendering must not matter.
      await page.evaluate(() => window.sim002.session.launch());
      await page.waitForTimeout(200);
      await page.evaluate(() => window.sim002.session.setOrbitalSpeed(20));
    }
    const frames = [];
    for (const [parameters, n] of FRAMES) {
      frames.push(
        await page.evaluate(
          ([p, frame]) => ({
            state: window.sim002.renderFrame(p, frame, 60),
            image: document.querySelector('[data-testid="stage"]').toDataURL(),
          }),
          [parameters, n],
        ),
      );
    }
    runs.push(frames);
    await context.close();
  }
  expect(runs[1]).toEqual(runs[0]);
  expect(new Set(runs[0].map((f) => f.image)).size).toBe(FRAMES.length);
  expect(runs[0].map((f) => f.state.phase)).toEqual(['waiting', 'flying', 'arrived', 'flying']);
  expect(runs[0][3].state.time).toBeGreaterThan(OPENS);
});
