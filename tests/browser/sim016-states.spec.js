import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, tid } from './helpers.js';
import { openSim, holdAt, row, star, state } from './sim016-helpers.js';

const s = (key) => SK[`sim016.${key}`] ?? `missing ${key}`;
const named = (number, status) =>
  s('aria.starState')
    .replace('{number}', String(number))
    .replace('{state}', s(`state.${status}`));
const STATUSES = ['one', 'candidate', 'repeated'];

/** The colour of the page's stylesheet for a state, as red, green and blue. */
const styleColour = (page, status) =>
  page.evaluate((name) => {
    const hex = getComputedStyle(document.querySelector('main')).getPropertyValue(name).trim();
    return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  }, `--star-${status}`);

/** The pixel of a canvas at a place given in shares of its width and height. */
const pixel = (locator, x, y) =>
  locator.evaluate(
    (canvas, at) => [
      ...canvas
        .getContext('2d')
        .getImageData(Math.floor(at.x * canvas.width), Math.floor(at.y * canvas.height), 1, 1)
        .data.slice(0, 3),
    ],
    { x, y },
  );

/** The pixel of the stage on the right of the circle of a star. */
async function ringPixel(page, n) {
  const stage = await tid(page, 'stage').boundingBox();
  const { x, y } = (await state(page)).stars[n - 1];
  return pixel(tid(page, 'stage'), x / 500 + 14 / stage.width, y / 500);
}

const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 40);

test.describe('SIM-016 states', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('marks a star in the moment of its first dip, on the picture and in its row', async ({
    page,
  }) => {
    await openSim(page);
    await holdAt(page, 23.69);
    await expect(row(page, 1)).toBeDisabled();
    await expect(star(page, 1)).toBeHidden();
    expect(near(await ringPixel(page, 1), await styleColour(page, 'one'))).toBe(false);
    await holdAt(page, 23.71);
    await expect(row(page, 1)).toBeEnabled();
    await expect(star(page, 1)).toBeVisible();
    expect(near(await ringPixel(page, 1), await styleColour(page, 'one'))).toBe(true);
  });

  test('changes the circle and the mark of the row together', async ({ page }) => {
    await openSim(page);
    // Star 2 dims at 48.2, 141.3 and 234.4 days.
    for (const [time, status] of [
      [49.5, 'one'],
      [143, 'candidate'],
      [236, 'repeated'],
    ]) {
      await holdAt(page, time);
      const colour = await styleColour(page, status);
      expect(near(await ringPixel(page, 2), colour), status).toBe(true);
      // The ground of the mark, left of its middle and clear of its symbol.
      expect(near(await pixel(tid(page, 'badge-2'), 0.1, 0.5), colour), status).toBe(true);
      await expect(row(page, 2)).toHaveAttribute('data-status', status);
      await expect(row(page, 2)).toHaveAccessibleName(named(2, status));
      await expect(star(page, 2)).toHaveAccessibleName(named(2, status));
    }
  });

  test('shows one dip in red, a candidate in amber and the third in green (A36)', async ({
    page,
  }) => {
    await openSim(page);
    const hue = {
      one: ([r, g, b]) => r > 150 && g < 100 && b < 100,
      candidate: ([r, g, b]) => r > 150 && g > 90 && g < r - 30 && b < 80,
      repeated: ([r, g, b]) => g > 100 && r < 90 && b < g - 40,
    };
    // Star 2 dims at 48.2, 141.3 and 234.4 days.
    for (const [time, status] of [
      [49.5, 'one'],
      [143, 'candidate'],
      [236, 'repeated'],
    ]) {
      await holdAt(page, time);
      const ring = await ringPixel(page, 2);
      const mark = await pixel(tid(page, 'badge-2'), 0.1, 0.5);
      const key = page.locator('[data-region="legend"] li').nth(STATUSES.indexOf(status));
      for (const seen of [ring, mark, await pixel(key.locator('canvas'), 0.1, 0.5)]) {
        expect(hue[status](seen), `${status} ${seen}`).toBe(true);
      }
    }
  });

  test('explains the three marks under the picture, in words', async ({ page }) => {
    await openSim(page);
    const items = page.locator('[data-region="legend"] li');
    await expect(items).toHaveText(STATUSES.map((status) => s(`state.${status}`)));
    const colours = [];
    for (const [i, status] of STATUSES.entries()) {
      const mark = items.nth(i).locator('canvas');
      expect(near(await pixel(mark, 0.1, 0.5), await styleColour(page, status))).toBe(true);
      colours.push(await mark.evaluate((c) => c.toDataURL()));
    }
    expect(new Set(colours).size).toBe(3);
    await expect(page.getByText(s('explain.repeat'))).toBeVisible();
  });

  test('leaves the mark of a row empty and the name bare before the star dims', async ({
    page,
  }) => {
    await openSim(page);
    await expect(row(page, 4)).toContainText(s('library.waiting'));
    await expect(row(page, 4)).toHaveAccessibleName(s('aria.star').replace('{number}', '4'));
    expect(
      await tid(page, 'badge-4').evaluate(
        (c) => c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data[3],
      ),
    ).toBe(0);
  });
});

/** The side of the mark on the picture and the offset of its middle from its star, CSS pixels. */
const MARK = 14;
const OFFSET = 14 * Math.SQRT1_2 + MARK / 2;

for (const vp of VIEWPORTS) {
  test.describe(`SIM-016 marks on the picture at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('stand beside each circle with labels off too, clear of other stars (A34)', async ({
      page,
    }) => {
      await openSim(page);
      await holdAt(page, 400);
      await tid(page, 'labels-switch').click();
      await expect(tid(page, 'label-star-1')).toBeHidden();
      const stage = await tid(page, 'stage').boundingBox();
      const { stars } = await state(page);
      const scale = stage.width / 500;
      const middle = (star) => ({ x: star.x * scale, y: star.y * scale });
      for (const found of stars) {
        const at = middle(found);
        // The ground of the mark, left of its middle and clear of its symbol.
        const point = { x: at.x + OFFSET - 0.4 * MARK, y: at.y + OFFSET };
        const seen = await pixel(tid(page, 'stage'), point.x / stage.width, point.y / stage.height);
        expect(near(seen, await styleColour(page, found.status)), `star ${found.number}`).toBe(
          true,
        );
        for (const other of stars.filter((star) => star !== found)) {
          const there = middle(other);
          expect(Math.hypot(at.x + OFFSET - there.x, at.y + OFFSET - there.y)).toBeGreaterThan(
            14 + MARK / 2,
          );
        }
      }
    });
  });
}

/** How many separate dips can be told apart in the drawn light curve of a star. */
const dipsSeen = (page, n, depth) =>
  row(page, n)
    .locator('.row-curve')
    .evaluate((canvas, deep) => {
      const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
      const pad = (3 * canvas.height) / canvas.getBoundingClientRect().height;
      // Half way down the dips of this star, on the fixed range of brightness of every curve.
      const line = Math.round(pad + (1 - (1 - deep / 2) / 1.15) * (canvas.height - 2 * pad));
      let runs = 0;
      let inside = false;
      for (let x = 0; x < canvas.width; x++) {
        let marked = false;
        for (let y = line; y < canvas.height; y++) {
          if (data[4 * (y * canvas.width + x) + 3] > 60) marked = true;
        }
        if (marked && !inside) runs += 1;
        inside = marked;
      }
      return runs;
    }, depth);

for (const vp of VIEWPORTS) {
  test.describe(`SIM-016 light curves at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('keeps every dip of the short periods apart from the next (A25)', async ({ page }) => {
      await openSim(page);
      await holdAt(page, 400);
      expect(await dipsSeen(page, 4, 0.9)).toBe(27);
      expect(await dipsSeen(page, 5, 0.92)).toBe(21);
      const whole = await row(page, 4).boundingBox();
      const curve = await row(page, 4).locator('.row-curve').boundingBox();
      if (vp.width < 600) {
        // A line of its own, as wide as the row, below the cut-out.
        const cut = await tid(page, 'cutout-4').boundingBox();
        expect(curve.width).toBeGreaterThanOrEqual(whole.width - 24);
        expect(curve.y).toBeGreaterThanOrEqual(cut.y + cut.height);
      }
    });
  });
}

test.describe('SIM-016 dimming on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  /** The light of a star on the stage above the dark sky, within the circle of its box. */
  const light = (page, found) =>
    tid(page, 'stage').evaluate((canvas, star) => {
      const scale = canvas.width / 500;
      const x = star.x * scale;
      const y = star.y * scale;
      const radius = (Math.max(star.width, star.height) / 2) * scale;
      const side = Math.ceil(radius) * 2 + 2;
      const left = Math.floor(x - side / 2);
      const top = Math.floor(y - side / 2);
      const { data } = canvas.getContext('2d').getImageData(left, top, side, side);
      let sum = 0;
      for (let j = 0; j < side; j++) {
        for (let i = 0; i < side; i++) {
          if (Math.hypot(left + i + 0.5 - x, top + j + 0.5 - y) > radius) continue;
          const k = 4 * (j * side + i);
          sum += Math.max(0, (data[k] + data[k + 1] + data[k + 2]) / 3 - 40);
        }
      }
      return sum;
    }, found);

  // A regression bound; that the dimming is clearly seen is judged on the captured pairs.
  test('takes away most of the light of each of the six stars (A40)', async ({ page }) => {
    await openSim(page);
    await holdAt(page, 400);
    const { stars } = await state(page);
    for (const found of stars) {
      await holdAt(page, found.first + 2.6);
      const before = await light(page, found);
      await holdAt(page, found.first + 1);
      const during = await light(page, found);
      expect(before, `star ${found.number}`).toBeGreaterThan(0);
      expect(during / before, `star ${found.number}`).toBeLessThan(0.3);
    }
  });
});

test.describe('SIM-016 catalogue heading on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('starts the line on the last found star where the heading starts', async ({ page }) => {
    await openSim(page);
    await holdAt(page, 400);
    const heading = await page.locator('#library-heading').boundingBox();
    const words = await tid(page, 'status').evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const { x, y } = range.getBoundingClientRect();
      return { x, y };
    });
    expect(words.y).toBeGreaterThanOrEqual(heading.y + heading.height);
    expect(Math.abs(words.x - heading.x)).toBeLessThanOrEqual(1);
  });
});
