import { test, expect } from '@playwright/test';
import { tid } from './helpers.js';
import { SHOWN, openSim, toFilled } from './sim015-helpers.js';

// A3: the exact record of the real image. A change of the image, of a parameter or of the way
// the picture is decoded fails here. It is not loosened without the owner.
const COUNT = 224;
const FIRST = [
  { x: 216, y: 1002, width: 71, height: 48 },
  { x: 975, y: 985, width: 55, height: 60 },
  { x: 574, y: 952, width: 37, height: 54 },
];

test('the real image: the count of objects and the first boxes are as recorded', async ({
  page,
}) => {
  await openSim(page);
  const found = await page.evaluate(() => ({
    count: window.sim015.objects.length,
    first: window.sim015.objects
      .slice(0, 3)
      .map(({ x, y, width, height }) => ({ x, y, width, height })),
  }));
  expect(found).toEqual({ count: COUNT, first: FIRST });
});

test('every rectangle shown is the box of a computed object with the margin', async ({ page }) => {
  await openSim(page);
  const { expected, shown } = await page.evaluate(async () => {
    const { rectangleOf } = await import('../../lib/core/cutouts-scene.js');
    const { objects, rectangles } = window.sim015;
    return {
      shown: rectangles,
      expected: objects.slice(0, 35).map((object) => rectangleOf(object, 1280, 1280)),
    };
  });
  expect(shown).toHaveLength(SHOWN);
  expect(shown).toEqual(expected);
});

test('the search takes the pixels of the displayed image', async ({ page }) => {
  await openSim(page);
  const same = await page.evaluate(async () => {
    const { findObjects } = await import('../../lib/core/find-objects.js');
    const image = new Image();
    image.src = new URL('../../assets/images/esahubble-heic0406a.jpg', location.href).href;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(image, 0, 0);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const began = performance.now();
    const objects = findObjects(data, canvas.width, canvas.height);
    return {
      milliseconds: performance.now() - began,
      equal: JSON.stringify(objects) === JSON.stringify(window.sim015.objects),
    };
  });
  test.info().annotations.push({ type: 'search time', description: `${same.milliseconds} ms` });
  expect(same.equal).toBe(true);
});

test('each cut-out is pixel for pixel the image inside its rectangle', async ({ page }) => {
  await openSim(page);
  await toFilled(page);
  const differences = await page.evaluate(async () => {
    const image = new Image();
    image.src = new URL('../../assets/images/esahubble-heic0406a.jpg', location.href).href;
    await image.decode();
    const full = document.createElement('canvas');
    full.width = image.naturalWidth;
    full.height = image.naturalHeight;
    const ctx = full.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(image, 0, 0);
    return window.sim015.rectangles.map((rect, i) => {
      const cutout = document.querySelector(`[data-testid="cutout-${i + 1}"]`);
      if (cutout.width !== rect.width || cutout.height !== rect.height) return `size ${i + 1}`;
      const own = cutout.getContext('2d').getImageData(0, 0, rect.width, rect.height).data;
      const there = ctx.getImageData(rect.x, rect.y, rect.width, rect.height).data;
      return own.every((value, n) => value === there[n]) ? '' : `pixels ${i + 1}`;
    });
  });
  expect(differences).toEqual(Array(SHOWN).fill(''));
});

test('slot i of the library shows the number i and the cut-out of rectangle i (A8)', async ({
  page,
}) => {
  await openSim(page);
  await toFilled(page);
  const slots = await page.evaluate(async () => {
    const image = new Image();
    image.src = new URL('../../assets/images/esahubble-heic0406a.jpg', location.href).href;
    await image.decode();
    const full = document.createElement('canvas');
    full.width = image.naturalWidth;
    full.height = image.naturalHeight;
    const ctx = full.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(image, 0, 0);
    const stage = document.querySelector('[data-testid="stage"]').getBoundingClientRect();
    const scale = stage.width / image.naturalWidth;
    return window.sim015.rectangles.map((rect, i) => {
      const slot = document.querySelector(`[data-testid="slot-${i + 1}"]`);
      const box = slot.getBoundingClientRect();
      // The picture and the number that are seen inside this slot, whatever they are called.
      const inside = (node) => {
        const own = node.getBoundingClientRect();
        return (
          node.checkVisibility({ visibilityProperty: true }) &&
          own.left >= box.left - 0.5 &&
          own.right <= box.right + 0.5 &&
          own.top >= box.top - 0.5 &&
          own.bottom <= box.bottom + 0.5
        );
      };
      const pictures = [...document.querySelectorAll('canvas.cutout')].filter(inside);
      const numbers = [...slot.querySelectorAll('.number')].filter(inside);
      const there = ctx.getImageData(rect.x, rect.y, rect.width, rect.height).data;
      const picture = pictures[0];
      const same =
        pictures.length === 1 &&
        picture.width === rect.width &&
        picture.height === rect.height &&
        picture
          .getContext('2d')
          .getImageData(0, 0, rect.width, rect.height)
          .data.every((value, n) => value === there[n]);
      const mark = document.querySelector(`[data-testid="rect-${i + 1}"]`).getBoundingClientRect();
      return {
        number: numbers.map((node) => node.textContent).join(),
        picture: same,
        rectangle:
          Math.abs(mark.left - stage.left - rect.x * scale) <= 0.5 &&
          Math.abs(mark.top - stage.top - rect.y * scale) <= 0.5,
      };
    });
  });
  expect(slots).toEqual(
    Array.from({ length: SHOWN }, (_, i) => ({
      number: String(i + 1),
      picture: true,
      rectangle: true,
    })),
  );
});

test('each cut-out is shown with its own proportions, in a square of one size', async ({
  page,
}) => {
  await openSim(page);
  await toFilled(page);
  const rectangles = await page.evaluate(() => window.sim015.rectangles);
  const sizes = new Set();
  for (const [i, rect] of rectangles.entries()) {
    const slot = await tid(page, `slot-${i + 1}`).boundingBox();
    const shown = await tid(page, `cutout-${i + 1}`).boundingBox();
    sizes.add(`${Math.round(slot.width)}x${Math.round(slot.height)}`);
    expect(shown.width / shown.height).toBeCloseTo(rect.width / rect.height, 1);
    expect(Math.max(shown.width, shown.height)).toBeGreaterThan(70);
    expect(shown.x).toBeGreaterThanOrEqual(slot.x - 0.5);
    expect(shown.x + shown.width).toBeLessThanOrEqual(slot.x + slot.width + 0.5);
  }
  expect([...sizes]).toEqual(['80x80']);
});
