import { describe, it, expect } from 'vitest';
import * as labels from '../../../site/lib/render/labels.js';
import * as alias from '../../../site/lib/render/fixed-label.js';

// PL-4.7, chore c6: a label stands at one named offset from the thing it names, for the whole
// run. Nothing chooses between places.
const { placeFixed } = labels;

const anchor = { x: 200, y: 200, radius: 6 };
const size = { width: 30, height: 16 };
const stage = { width: 400, height: 300 };

/** Where the top left corner of the label lies for each named offset, worked out by hand. */
const CORNERS = {
  above: { x: 185, y: 176 },
  below: { x: 185, y: 208 },
  left: { x: 162, y: 192 },
  right: { x: 208, y: 192 },
  aboveEnd: { x: 168, y: 182 },
  upperRight: { x: 208, y: 181 },
  lowerRight: { x: 208, y: 206 },
};
const SIDES = Object.keys(CORNERS);

const place = (side, at = anchor, within) => placeFixed({ ...at, side }, size, within);

describe('fixed label placement', () => {
  it.each(Object.entries(CORNERS))('places the offset %s', (side, corner) => {
    expect(place(side)).toEqual(corner);
  });

  it('offers nothing that chooses between places', () => {
    expect(Object.keys(labels).sort()).toEqual(['LABEL_GAP', 'placeFixed']);
  });

  it.each(SIDES)('keeps the offset %s wherever the anchor is', (side) => {
    for (const at of [
      { x: 60, y: 60 },
      { x: 140.25, y: 233.5 },
      { x: 340, y: 120 },
    ]) {
      const p = place(side, { ...anchor, ...at }, stage);
      expect(p.x - at.x).toBeCloseTo(CORNERS[side].x - anchor.x, 9);
      expect(p.y - at.y).toBeCloseTo(CORNERS[side].y - anchor.y, 9);
    }
  });

  it('looks at the anchor, the size and the stage only', () => {
    const everywhere = {
      taken: [{ x: 0, y: 0, ...stage }],
      lines: [{ from: { x: 0, y: 200 }, to: { x: 400, y: 200 } }],
    };
    for (const side of SIDES) {
      expect(placeFixed({ ...anchor, side }, { ...size, ...everywhere }, stage)).toEqual(
        CORNERS[side],
      );
    }
  });

  it('leaves a label past the edge where no stage is given', () => {
    expect(place('left', { x: 5, y: 5, radius: 6 })).toEqual({ x: -33, y: -3 });
  });

  // The safeguard: a label slides along an edge of the stage. It never changes sides.
  it.each(SIDES)('slides the offset %s along every edge, without a jump', (side) => {
    const STEP = 0.5;
    for (const [from, run] of [
      [
        { x: 200, y: 150 },
        { x: -STEP, y: 0 },
      ],
      [
        { x: 200, y: 150 },
        { x: STEP, y: 0 },
      ],
      [
        { x: 200, y: 150 },
        { x: 0, y: -STEP },
      ],
      [
        { x: 200, y: 150 },
        { x: 0, y: STEP },
      ],
    ]) {
      let before = place(side, { ...from, radius: 6 }, stage);
      for (let k = 1; k <= 600; k++) {
        const at = { x: from.x + k * run.x, y: from.y + k * run.y, radius: 6 };
        if (at.x < 0 || at.y < 0 || at.x > stage.width || at.y > stage.height) break;
        const now = place(side, at, stage);
        const free = place(side, at);
        const held = (value, room) => Math.min(Math.max(value, labels.LABEL_GAP), room);
        expect(now.x).toBeCloseTo(held(free.x, stage.width - size.width - labels.LABEL_GAP), 9);
        expect(now.y).toBeCloseTo(held(free.y, stage.height - size.height - labels.LABEL_GAP), 9);
        expect(Math.hypot(now.x - before.x, now.y - before.y)).toBeLessThanOrEqual(STEP + 1e-9);
        before = now;
      }
    }
  });

  it('refuses an offset it has no name for', () => {
    expect(() => place('north')).toThrow(RangeError);
  });

  it('is the same function under the earlier name of the module', () => {
    expect(alias.placeFixed).toBe(labels.placeFixed);
    expect(alias.LABEL_GAP).toBe(labels.LABEL_GAP);
  });
});
