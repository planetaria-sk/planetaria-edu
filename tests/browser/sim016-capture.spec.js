// On-demand screenshots of SIM-016 (WORKFLOW step 3).
//   CAPTURE=1 npx playwright test sim016-capture
// Excluded from the normal run by playwright.config.js. Output is gitignored. The names are in the
// order a learner meets the states.
import { test, expect } from '@playwright/test';
import { mkdirSync, statSync } from 'node:fs';
import { tid } from './helpers.js';
import { holdAt, openSim, state } from './sim016-helpers.js';

const DIR = new URL('./screenshots/', import.meta.url).pathname;
const WIDTHS = [
  { w: 1440, h: 900 },
  { w: 390, h: 844 },
];

for (const { w, h } of WIDTHS) {
  test.describe(`capture SIM-016 at ${w}`, () => {
    test.use({ viewport: { width: w, height: h } });

    const shot = async (page, order, name, options = { fullPage: true }) => {
      mkdirSync(DIR, { recursive: true });
      const path = `${DIR}${order}-sim016-${name}-${w}.png`;
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path, ...options });
      expect(statSync(path).size).toBeGreaterThan(5000);
    };

    test('the states asked for at the second checkpoint', async ({ page }) => {
      await openSim(page);
      await shot(page, '01', 'ready');
      // The middle of the first dip of the run: one star dimmed, circled in red.
      await holdAt(page, 24.7);
      await shot(page, '02', 'one-red');
      await holdAt(page, 300);
      await shot(page, '03', 'one-amber-others-green');
      await holdAt(page, 400);
      await shot(page, '04', 'finished');
    });
  });
}

// Each of the six stars on a phone of triple pixel density, just before its first dip and in the
// middle of it, side by side and enlarged: what is judged under A40.
test.describe('capture SIM-016 dimming at 390', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });

  test('the six pairs before and during a dip', async ({ page, browser }) => {
    await openSim(page);
    await holdAt(page, 400);
    const { stars } = await state(page);
    const columns = [];
    for (const star of stars) {
      const images = [];
      for (const time of [star.first - 0.2, star.first + 1]) {
        await holdAt(page, time);
        const box = await tid(page, 'stage').boundingBox();
        const scale = box.width / 500;
        const clip = { x: box.x + star.x * scale - 24, y: box.y + star.y * scale - 24 };
        const shot = await page.screenshot({
          clip: { ...clip, width: 48, height: 48 },
          fullPage: true,
        });
        images.push(shot.toString('base64'));
      }
      columns.push({ number: star.number, depth: star.depth, images });
    }
    const sheet = await browser.newPage({ viewport: { width: 1000, height: 340 } });
    await sheet.setContent(
      `<body style="margin:0;padding:8px;display:flex;gap:10px;background:#fff;font:14px sans-serif">${columns
        .map(
          ({ number, depth, images }) =>
            `<div>star ${number}, depth ${depth}<br>${images
              .map(
                (data, i) =>
                  `<img width="150" height="150" src="data:image/png;base64,${data}"><br>${i ? 'during' : 'before'}<br>`,
              )
              .join('')}</div>`,
        )
        .join('')}</body>`,
    );
    mkdirSync(DIR, { recursive: true });
    const path = `${DIR}05-sim016-dimming-pairs-390.png`;
    await sheet.screenshot({ path, fullPage: true });
    await sheet.close();
    expect(statSync(path).size).toBeGreaterThan(5000);
  });
});
