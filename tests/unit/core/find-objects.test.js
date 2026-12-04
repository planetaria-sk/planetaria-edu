import { describe, it, expect } from 'vitest';
import { DETECTION, brightness, findObjects } from '../../../site/lib/core/find-objects.js';

// Every test image is built here, so what must be found is known by construction.
const LEVEL = 10;
const OPTIONS = { tileSize: 64, threshold: 25, minArea: 40 };

/** An RGBA image whose grey level at (x, y) is level(x, y). */
function image(width, height, level = () => LEVEL) {
  const pixels = new Uint8ClampedArray(4 * width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const v = level(x, y);
      pixels.set([v, v, v, 255], 4 * (y * width + x));
    }
  }
  return pixels;
}

/** Raises a rectangle of the image by an amount. */
function patch(pixels, width, { x, y, w, h, by }) {
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) {
      const at = 4 * (j * width + i);
      for (let c = 0; c < 3; c++) pixels[at + c] = pixels[at + c] + by;
    }
  }
}

const find = (patches, { width = 192, height = 128, level, options = OPTIONS } = {}) => {
  const pixels = image(width, height, level);
  for (const p of patches) patch(pixels, width, p);
  return findObjects(pixels, width, height, options);
};
const boxes = (objects) => objects.map((o) => [o.x, o.y, o.width, o.height]);

describe('object finding', () => {
  it('states its parameters as approved', () => {
    expect(DETECTION).toEqual({ tileSize: 64, threshold: 25, minArea: 40 });
  });

  it('takes the brightness of a pixel as the mean of its colour channels', () => {
    expect(brightness(30, 60, 90)).toBe(60);
    expect(brightness(0, 0, 255)).toBe(85);
  });

  it('finds exactly the known patches on a flat background, with their boxes', () => {
    const found = find([
      { x: 20, y: 30, w: 10, h: 8, by: 100 },
      { x: 120, y: 70, w: 7, h: 9, by: 60 },
    ]);
    expect(found).toEqual([
      { x: 20, y: 30, width: 10, height: 8, area: 80, brightness: 8000 },
      { x: 120, y: 70, width: 7, height: 9, area: 63, brightness: 3780 },
    ]);
  });

  it('uses the options it is given', () => {
    const faint = [{ x: 20, y: 30, w: 10, h: 8, by: 20 }];
    expect(find(faint)).toEqual([]);
    expect(find(faint, { options: { ...OPTIONS, threshold: 15 } })).toHaveLength(1);
    expect(find([{ x: 20, y: 30, w: 5, h: 5, by: 100 }])).toEqual([]);
    expect(
      find([{ x: 20, y: 30, w: 5, h: 5, by: 100 }], { options: { ...OPTIONS, minArea: 25 } }),
    ).toHaveLength(1);
  });

  it('finds patches on a gradient background, and not the background', () => {
    // From 0 to 95 across the width: no single threshold on the pixel itself could separate this.
    const level = (x) => Math.round(x / 2);
    const found = find(
      [
        { x: 20, y: 50, w: 8, h: 8, by: 70 },
        { x: 150, y: 50, w: 8, h: 8, by: 70 },
      ],
      { level },
    );
    expect(boxes(found).sort((a, b) => a[0] - b[0])).toEqual([
      [20, 50, 8, 8],
      [150, 50, 8, 8],
    ]);
  });

  it('estimates the background of a tile by its median, which a bright patch does not move', () => {
    const [only] = find([{ x: 10, y: 10, w: 40, h: 40, by: 100 }], { width: 64, height: 64 });
    expect(only).toMatchObject({ area: 1600, brightness: 160000 });
  });

  it('takes the mean of the two middle values for the median of an even number of pixels', () => {
    // Half of the tile at 10, half at 30 or brighter: the median is 20, and 46 is 26 above it,
    // 45 only 25.
    const level = (x, y) => (y < 32 ? 10 : 30);
    const at = (value) =>
      find([{ x: 20, y: 40, w: 8, h: 8, by: value - 30 }], { width: 64, height: 64, level });
    expect(at(46)).toHaveLength(1);
    expect(at(45)).toEqual([]);
  });

  it('does not report a patch below the minimum area or only at the threshold', () => {
    expect(find([{ x: 20, y: 30, w: 13, h: 3, by: 100 }])).toEqual([]);
    expect(find([{ x: 20, y: 30, w: 10, h: 4, by: 100 }])).toHaveLength(1);
    expect(find([{ x: 20, y: 30, w: 10, h: 8, by: 25 }])).toEqual([]);
    expect(find([{ x: 20, y: 30, w: 10, h: 8, by: 26 }])).toHaveLength(1);
  });

  it('drops a region that touches any edge of the image', () => {
    for (const where of [
      { x: 0, y: 30 },
      { x: 30, y: 0 },
      { x: 182, y: 30 },
      { x: 30, y: 120 },
    ]) {
      expect(find([{ ...where, w: 10, h: 8, by: 100 }]), JSON.stringify(where)).toEqual([]);
    }
    expect(find([{ x: 1, y: 1, w: 10, h: 8, by: 100 }])).toHaveLength(1);
  });

  it('joins pixels that touch by a side or a corner (8-connected)', () => {
    const side = [
      { x: 20, y: 30, w: 7, h: 7, by: 100 },
      { x: 27, y: 30, w: 7, h: 7, by: 100 },
    ];
    const corner = [
      { x: 20, y: 30, w: 7, h: 7, by: 100 },
      { x: 27, y: 37, w: 7, h: 7, by: 100 },
    ];
    expect(boxes(find(side))).toEqual([[20, 30, 14, 7]]);
    expect(boxes(find(corner))).toEqual([[20, 30, 14, 14]]);
  });

  it('keeps two regions apart that one background pixel separates', () => {
    const found = find([
      { x: 20, y: 30, w: 7, h: 7, by: 100 },
      { x: 28, y: 30, w: 7, h: 7, by: 100 },
    ]);
    expect(boxes(found)).toEqual([
      [20, 30, 7, 7],
      [28, 30, 7, 7],
    ]);
  });

  it('ranks by summed brightness above the background, ties by top, then left', () => {
    const found = find([
      { x: 150, y: 80, w: 8, h: 8, by: 50 },
      { x: 90, y: 20, w: 8, h: 8, by: 50 },
      { x: 20, y: 80, w: 8, h: 8, by: 50 },
      { x: 90, y: 80, w: 10, h: 10, by: 90 },
    ]);
    expect(found.map((o) => [o.x, o.y])).toEqual([
      [90, 80],
      [90, 20],
      [20, 80],
      [150, 80],
    ]);
  });

  it('gives the same list on every run and does not change the pixels', () => {
    const pixels = image(192, 128, (x, y) => (x * 7 + y * 13) % 17);
    for (let i = 0; i < 6; i++) patch(pixels, 192, { x: 10 + 30 * i, y: 40, w: 8, h: 8, by: 90 });
    const copy = pixels.slice();
    const first = findObjects(pixels, 192, 128, OPTIONS);
    expect(first.length).toBeGreaterThan(0);
    expect(findObjects(pixels, 192, 128, OPTIONS)).toEqual(first);
    expect(pixels).toEqual(copy);
  });

  it('works on an image smaller than a tile and with the default parameters', () => {
    const pixels = image(32, 32);
    patch(pixels, 32, { x: 4, y: 4, w: 8, h: 8, by: 100 });
    expect(boxes(findObjects(pixels, 32, 32))).toEqual([[4, 4, 8, 8]]);
  });

  it('refuses pixels that do not fit the size, and unusable parameters', () => {
    const pixels = image(10, 10);
    expect(() => findObjects(pixels, 10, 11)).toThrow(RangeError);
    expect(() => findObjects(pixels, 0, 0)).toThrow(RangeError);
    expect(() => findObjects(pixels, 2.5, 40)).toThrow(RangeError);
    for (const bad of [{ tileSize: 0 }, { tileSize: 1.5 }, { threshold: -1 }, { minArea: 0 }]) {
      expect(() => findObjects(pixels, 10, 10, { ...OPTIONS, ...bad })).toThrow(RangeError);
    }
  });
});
