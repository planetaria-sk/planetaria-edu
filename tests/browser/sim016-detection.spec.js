import { test, expect } from '@playwright/test';
import { eligibleObjects } from '../../site/lib/core/star-field-state.js';
import { openSim, state } from './sim016-helpers.js';

// The exact record of the real image, as the browser decodes it (A11, A12, A32, A47). A change of the
// image, of a value of the detection or of the eligibility, or of the way the picture is decoded
// fails here. It is not loosened without the owner. It is a regression check, not a validation.
const OBJECTS = 211;
const ELIGIBLE = 20;
const STARS = [
  { number: 1, x: 287.5, y: 347, area: 24 },
  { number: 2, x: 87, y: 194, area: 28 },
  { number: 3, x: 411.5, y: 425, area: 22 },
  { number: 4, x: 177.5, y: 261.5, area: 44 },
  { number: 5, x: 453, y: 74, area: 31 },
  { number: 6, x: 394, y: 266, area: 22 },
  { number: 7, x: 130.5, y: 68.5, area: 36 },
];

const chosen = async (page) =>
  (await state(page)).stars.map(({ number, x, y, area }) => ({ number, x, y, area }));

test('the real image: the objects and the seven chosen stars are as recorded', async ({ page }) => {
  await openSim(page);
  const objects = await page.evaluate(() => window.sim016.objects);
  expect({
    objects: objects.length,
    eligible: eligibleObjects(objects, { width: 500, height: 500 }).length,
    stars: await chosen(page),
  }).toEqual({ objects: OBJECTS, eligible: ELIGIBLE, stars: STARS });
});

test('every star is the middle of a box the shared detection finds on the image', async ({
  page,
}) => {
  await openSim(page);
  const boxes = await page.evaluate(async () => {
    const { findObjects } = await import('../../lib/core/find-objects.js');
    const image = new Image();
    image.src = new URL('../../assets/images/nasa-tess-first-light-crop.png', location.href).href;
    await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: 500, height: 500 });
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    const { data } = ctx.getImageData(0, 0, 500, 500);
    return findObjects(data, 500, 500, { tileSize: 64, threshold: 110, minArea: 8 });
  });
  for (const star of await chosen(page)) {
    const box = boxes.find((b) => b.x + b.width / 2 === star.x && b.y + b.height / 2 === star.y);
    expect(box, `star ${star.number}`).toMatchObject({ area: star.area });
    expect(Math.max(box.width, box.height)).toBeLessThanOrEqual(9);
  }
});

test('the same stars on every visit', async ({ page }) => {
  await openSim(page);
  const first = await chosen(page);
  await page.reload();
  await openSim(page);
  expect(await chosen(page)).toEqual(first);
});
