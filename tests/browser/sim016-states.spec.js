import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, tid } from './helpers.js';
import { openSim, holdAt, row, star, state, starsOf, startsOf, deepest } from './sim016-helpers.js';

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

/** A star of the short class, and a moment in each of its first three dips with its state. */
async function threeDips(page) {
  const found = (await starsOf(page)).find((one) => one.kind === 'short');
  const moments = startsOf(found)
    .slice(0, 3)
    .map((start, i) => [start + found.length / 2, STATUSES[i]]);
  return { n: found.number, moments };
}

test.describe('SIM-016 states', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('marks a star in the moment of its first dip, on the picture and in its row', async ({
    page,
  }) => {
    await openSim(page);
    const [{ first }] = await starsOf(page);
    await holdAt(page, first - 0.01);
    await expect(row(page, 1)).toBeDisabled();
    await expect(star(page, 1)).toBeHidden();
    expect(near(await ringPixel(page, 1), await styleColour(page, 'one'))).toBe(false);
    await holdAt(page, first + 0.01);
    await expect(row(page, 1)).toBeEnabled();
    await expect(star(page, 1)).toBeVisible();
    expect(near(await ringPixel(page, 1), await styleColour(page, 'one'))).toBe(true);
  });

  test('changes the circle and the mark of the row together', async ({ page }) => {
    await openSim(page);
    const { n, moments } = await threeDips(page);
    for (const [time, status] of moments) {
      await holdAt(page, time);
      const colour = await styleColour(page, status);
      expect(near(await ringPixel(page, n), colour), status).toBe(true);
      // The ground of the mark, left of its middle and clear of its symbol.
      expect(near(await pixel(tid(page, `badge-${n}`), 0.1, 0.5), colour), status).toBe(true);
      await expect(row(page, n)).toHaveAttribute('data-status', status);
      await expect(row(page, n)).toHaveAccessibleName(named(n, status));
      await expect(star(page, n)).toHaveAccessibleName(named(n, status));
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
    const { n, moments } = await threeDips(page);
    for (const [time, status] of moments) {
      await holdAt(page, time);
      const ring = await ringPixel(page, n);
      const mark = await pixel(tid(page, `badge-${n}`), 0.1, 0.5);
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
      expect(stars).toHaveLength(7);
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
      const line = Math.round(pad + (1 - (1 - deep / 2) / 1.22) * (canvas.height - 2 * pad));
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

    test('keeps every dip apart from the next (A25)', async ({ page }) => {
      await openSim(page);
      await holdAt(page, 400);
      const stars = await starsOf(page);
      // The variable star crosses any level by its own variation; its dips are not counted so.
      for (const found of stars.filter((one) => one.kind !== 'variable')) {
        expect(await dipsSeen(page, found.number, found.depth), found.kind).toBe(
          startsOf(found).length,
        );
      }
      const n = stars.find((one) => one.kind === 'short').number;
      const whole = await row(page, n).boundingBox();
      const curve = await row(page, n).locator('.row-curve').boundingBox();
      if (vp.width < 600) {
        // A line of its own, as wide as the row, below the cut-out.
        const cut = await tid(page, `cutout-${n}`).boundingBox();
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

  // The dimming on the picture is moderate by the owner's choice (A43): at this width it is
  // modest, and the enlarged cut-out and the curve carry it. A regression bound on both sides:
  // clearly less light, but not a star put out.
  test('takes a moderate share of the light of each of the seven stars (A43)', async ({ page }) => {
    await openSim(page);
    await holdAt(page, 400);
    const { stars } = await state(page);
    expect(stars).toHaveLength(7);
    for (const found of stars) {
      await holdAt(page, found.first - 0.2);
      const before = await light(page, found);
      await holdAt(page, deepest(found));
      const during = await light(page, found);
      expect(before, `star ${found.number}`).toBeGreaterThan(0);
      expect(during / before, `star ${found.number}`).toBeLessThan(0.65);
      expect(during / before, `star ${found.number}`).toBeGreaterThan(0.15);
    }
  });
});

test.describe('SIM-016 the star that dims once, and its eruption (A60, A61)', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  const lightOf = (page, id) =>
    tid(page, id).evaluate((canvas) => {
      const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) sum += data[i] + data[i + 1] + data[i + 2];
      return sum;
    });

  test('appears early, and names itself in the line on the last found star', async ({ page }) => {
    await openSim(page);
    const found = (await starsOf(page))[3];
    expect(found.kind).toBe('year');
    await holdAt(page, found.first + 1);
    await expect(row(page, 4)).toBeEnabled();
    await expect(row(page, 5)).toBeDisabled();
    await expect(tid(page, 'status')).toHaveText(
      SK['sim016.status.discovered'].replace('{number}', '4'),
    );
    await holdAt(page, 400);
    await expect(tid(page, 'status')).toHaveText(
      SK['sim016.status.discovered'].replace('{number}', '7'),
    );
    expect((await state(page)).stars[3].status).toBe('one');
  });

  test('brightens the cut-out and the curve a little, and changes no mark', async ({ page }) => {
    await openSim(page);
    const found = (await starsOf(page))[3];
    const { at, length } = found.eruption;
    const mark = () => tid(page, 'badge-4').evaluate((canvas) => canvas.toDataURL());
    await holdAt(page, at - 1);
    const before = { light: await lightOf(page, 'cutout-4'), mark: await mark() };
    await holdAt(page, at + 0.06 * length);
    const during = await lightOf(page, 'cutout-4');
    expect(during).toBeGreaterThan(before.light);
    expect(during).toBeLessThan(1.5 * before.light);
    expect(await mark()).toBe(before.mark);
    await expect(row(page, 4)).toHaveAttribute('data-status', 'one');
    await holdAt(page, at + length + 1);
    expect(await lightOf(page, 'cutout-4')).toBe(before.light);
    // The curve rises above its level there, and not before.
    const highest = (from, to) =>
      row(page, 4)
        .locator('.row-curve')
        .evaluate(
          (canvas, [a, b]) => {
            const { data } = canvas
              .getContext('2d')
              .getImageData(0, 0, canvas.width, canvas.height);
            for (let y = 0; y < canvas.height; y++) {
              for (let x = Math.floor(a * canvas.width); x < b * canvas.width; x++) {
                if (data[4 * (y * canvas.width + x) + 3] > 60) return y / canvas.height;
              }
            }
            return 1;
          },
          [from / 400, to / 400],
        );
    expect((await highest(at - 60, at - 5)) - (await highest(at, at + 6))).toBeGreaterThan(0.05);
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
