// On-demand screenshots of SIM-016 (WORKFLOW step 3).
//   CAPTURE=1 npx playwright test sim016-capture
// Excluded from the normal run by playwright.config.js. Output is gitignored. The names are in the
// order a learner meets the states.
import { test, expect } from '@playwright/test';
import { mkdirSync, statSync } from 'node:fs';
import { tid } from './helpers.js';
import { holdAt, openSim, starsOf, deepest } from './sim016-helpers.js';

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
      await holdAt(page, deepest((await starsOf(page))[0]));
      await shot(page, '02', 'one-red');
      await holdAt(page, 300);
      await shot(page, '03', 'one-red-one-amber-others-green');
      await holdAt(page, 400);
      await shot(page, '04', 'finished');
    });
  });
}

// The stepped transit of the planet with a moon and the curve of the variable star, together.
for (const { w, h } of WIDTHS) {
  test.describe(`capture SIM-016 stepped and variable at ${w}`, () => {
    test.use({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });

    test('the catalogue at the end of the run', async ({ page }) => {
      await openSim(page);
      await holdAt(page, 400);
      mkdirSync(DIR, { recursive: true });
      const path = `${DIR}05-sim016-stepped-and-variable-${w}.png`;
      await page.locator('[data-region="library"]').screenshot({ path });
      expect(statSync(path).size).toBeGreaterThan(5000);
    });
  });
}

// The catalogue as an accordion at the end of the run: closed, then the row of the star with the
// moon and of the variable star open in turn. In a wide window the window itself is captured.
for (const { w, h } of [WIDTHS[0], { w: 1024, h: 768 }, WIDTHS[1]]) {
  test.describe(`capture SIM-016 accordion at ${w}`, () => {
    test.use({ viewport: { width: w, height: h } });

    test('closed, the moon open, the variable star open', async ({ page }) => {
      await openSim(page);
      await holdAt(page, 400);
      const stars = await starsOf(page);
      mkdirSync(DIR, { recursive: true });
      const take = async (name) => {
        const path = `${DIR}07-sim016-accordion-${name}-${w}.png`;
        await page.evaluate(() => window.scrollTo(0, 0));
        if (w >= 1024) await page.screenshot({ path });
        else await page.locator('[data-region="library"]').screenshot({ path });
        expect(statSync(path).size).toBeGreaterThan(5000);
      };
      await take('1-closed');
      for (const [i, kind] of ['moon', 'variable'].entries()) {
        const { number } = stars.find((one) => one.kind === kind);
        await tid(page, `row-${number}`).click();
        await page.mouse.move(0, 0);
        await page.evaluate(() => document.activeElement.blur());
        await take(`${i + 2}-${kind}`);
        await tid(page, `row-${number}`).click();
      }
    });
  });
}

// The rows of the planet with rings and of the star that dims once, open at the end of the run.
for (const { w, h } of [WIDTHS[0], { w: 1024, h: 768 }, WIDTHS[1]]) {
  test.describe(`capture SIM-016 rings and the single dip at ${w}`, () => {
    test.use({ viewport: { width: w, height: h } });

    test('the ringed star open, the one that dims once open', async ({ page }) => {
      await openSim(page);
      await holdAt(page, 400);
      const stars = await starsOf(page);
      mkdirSync(DIR, { recursive: true });
      for (const [order, kind] of [
        ['08', 'rings'],
        ['09', 'year'],
      ]) {
        const { number } = stars.find((one) => one.kind === kind);
        await tid(page, `row-${number}`).click();
        await page.mouse.move(0, 0);
        await page.evaluate(() => document.activeElement.blur());
        await page.evaluate(() => window.scrollTo(0, 0));
        const path = `${DIR}${order}-sim016-open-${kind}-${w}.png`;
        if (w >= 1024) await page.screenshot({ path });
        else await page.locator('[data-region="library"]').screenshot({ path });
        expect(statSync(path).size).toBeGreaterThan(5000);
        await tid(page, `row-${number}`).click();
      }
    });
  });
}

// The transits of the planet with a moon: the open curve, and each transit cut out of it side by
// side and enlarged, in the order of the run.
test.describe('capture SIM-016 the steps of the moon', () => {
  test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 3 });

  test('the five transits', async ({ page }) => {
    await openSim(page);
    await holdAt(page, 400);
    const found = (await starsOf(page)).find((one) => one.kind === 'moon');
    await tid(page, `row-${found.number}`).click();
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.activeElement.blur());
    mkdirSync(DIR, { recursive: true });
    const curve = tid(page, `row-${found.number}`).locator('.row-curve');
    await curve.screenshot({ path: `${DIR}10-sim016-moon-curve-1440.png` });
    const box = await curve.boundingBox();
    const x = (day) => box.x + 3 + (day / 400) * (box.width - 6);
    const cuts = [];
    for (let n = 0; found.first + n * found.period < 400; n++) {
      const at = found.first + n * found.period;
      const clip = { x: x(at - 9), y: box.y, width: x(at + 20) - x(at - 9), height: box.height };
      cuts.push((await page.screenshot({ clip })).toString('base64'));
    }
    await page.setContent(
      `<body style="margin:0;display:flex;gap:8px;padding:8px;background:#444;color:#fff;font:14px sans-serif">${cuts
        .map(
          (data, n) =>
            `<div>transit ${n + 1}<br><img height="260" src="data:image/png;base64,${data}"></div>`,
        )
        .join('')}</body>`,
    );
    await page.setViewportSize({ width: 1300, height: 300 });
    const path = `${DIR}10-sim016-moon-transits.png`;
    await page.screenshot({ path, fullPage: true });
    expect(statSync(path).size).toBeGreaterThan(5000);
  });
});

// Each of the seven stars on a phone of triple pixel density, just before its first dip and in the
// middle of its full part, side by side and enlarged.
test.describe('capture SIM-016 dimming at 390', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });

  test('the seven pairs before and during a dip', async ({ page, browser }) => {
    await openSim(page);
    const stars = await starsOf(page);
    const columns = [];
    for (const star of stars) {
      const images = [];
      for (const time of [star.first - 0.2, deepest(star)]) {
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
      columns.push({ number: star.number, kind: star.kind, depth: star.depth, images });
    }
    const sheet = await browser.newPage({ viewport: { width: 1140, height: 360 } });
    await sheet.setContent(
      `<body style="margin:0;padding:8px;display:flex;gap:10px;background:#fff;font:14px sans-serif">${columns
        .map(
          ({ number, kind, depth, images }) =>
            `<div>star ${number}, ${kind}<br>depth ${depth}<br>${images
              .map(
                (data, i) =>
                  `<img width="150" height="150" src="data:image/png;base64,${data}"><br>${i ? 'during' : 'before'}<br>`,
              )
              .join('')}</div>`,
        )
        .join('')}</body>`,
    );
    mkdirSync(DIR, { recursive: true });
    const path = `${DIR}06-sim016-dimming-pairs-390.png`;
    await sheet.screenshot({ path, fullPage: true });
    await sheet.close();
    expect(statSync(path).size).toBeGreaterThan(5000);
  });
});
