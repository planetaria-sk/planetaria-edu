import { describe, it, expect } from 'vitest';
import {
  LABEL_POSITIONS,
  LABEL_GAP,
  LABEL_REACH,
  placeLabel,
} from '../../../site/lib/render/labels.js';

// Amendment A19: the first of a fixed set of positions that neither meets another label nor
// leaves the stage.
const stage = { width: 400, height: 400 };
const anchor = { x: 200, y: 200, radius: 6 };
const size = { width: 30, height: 16 };

const box = (p) => ({ x: p.x, y: p.y, ...size });
const meets = (a, b) =>
  a.x < b.x + b.width + LABEL_GAP &&
  b.x < a.x + a.width + LABEL_GAP &&
  a.y < b.y + b.height + LABEL_GAP &&
  b.y < a.y + a.height + LABEL_GAP;
const place = (taken = [], at = anchor) => placeLabel({ anchor: at, size, stage, taken });
/** A speck in the outer end of each corner position, and one in the middle below the body. */
const speck = (x, y) => ({ x, y, width: 2, height: 2 });
const SPECKS = [
  speck(164, 214), // lower left
  speck(234, 214), // lower right
  speck(164, 184), // upper left
  speck(234, 184), // upper right
  speck(199, 218), // below
];
/** The position chosen with the first n specks in the way. */
const after = (n) => place(SPECKS.slice(0, n));
const all = () => LABEL_POSITIONS.slice(0, 6).map((_, n) => after(n));

describe('label placement', () => {
  it('has a fixed order of positions: six beside the body, then the same six farther out', () => {
    const near = ['lowerLeft', 'lowerRight', 'upperLeft', 'upperRight', 'below', 'above'];
    const far = near.map((name) => `far${name[0].toUpperCase()}${name.slice(1)}`);
    expect(LABEL_POSITIONS).toEqual([...near, ...far]);
    expect(place()).toEqual({ x: 200 - 6 - 30 - 2, y: 206, position: 'lowerLeft' });
  });

  it('goes farther out only when all six beside the body are taken', () => {
    // A speck in the corner of each of the six that reaches nearest to the body, or in the
    // middle of it: none of them lies where the first farther position does.
    const near = [
      speck(188, 208),
      speck(209, 208),
      speck(188, 191),
      speck(209, 191),
      speck(199, 218),
      speck(199, 178),
    ];
    expect(place(near)).toEqual({
      x: 200 - 6 - LABEL_REACH - 30 - 2,
      y: 200 + 6 + LABEL_REACH,
      position: 'farLowerLeft',
    });
  });

  it('moves to the next free position, one after another', () => {
    expect(all().map((p) => p.position)).toEqual(LABEL_POSITIONS.slice(0, 6));
  });

  it('never lies on the body it names', () => {
    for (const p of all()) {
      const nearestX = Math.min(Math.max(anchor.x, p.x), p.x + size.width);
      const nearestY = Math.min(Math.max(anchor.y, p.y), p.y + size.height);
      expect(
        Math.hypot(nearestX - anchor.x, nearestY - anchor.y),
        p.position,
      ).toBeGreaterThanOrEqual(anchor.radius);
    }
  });

  it('counts touching as meeting: a label closer than the gap is avoided', () => {
    const preferred = box(place());
    const beside = { ...preferred, x: preferred.x - size.width - LABEL_GAP + 0.5 };
    expect(place([beside]).position).toBe('lowerRight');
    const clear = { ...preferred, x: preferred.x - size.width - LABEL_GAP };
    expect(place([clear]).position).toBe('lowerLeft');
  });

  it('keeps clear of every label given', () => {
    const taken = [box(place()), { x: 208, y: 208, width: 40, height: 16 }];
    const chosen = place(taken);
    expect(chosen.position).toBe('upperLeft');
    for (const other of taken) expect(meets(box(chosen), other)).toBe(false);
  });

  it.each([
    ['the left edge', { x: 12, y: 200, radius: 6 }, 'lowerRight'],
    ['the bottom edge', { x: 200, y: 392, radius: 6 }, 'upperLeft'],
    ['the lower left corner', { x: 12, y: 392, radius: 6 }, 'upperRight'],
  ])('does not leave the stage at %s', (_name, at, position) => {
    const p = place([], at);
    expect(p.position).toBe(position);
    expect(p.x).toBeGreaterThanOrEqual(LABEL_GAP);
    expect(p.y).toBeGreaterThanOrEqual(LABEL_GAP);
    expect(p.x + size.width).toBeLessThanOrEqual(stage.width - LABEL_GAP);
    expect(p.y + size.height).toBeLessThanOrEqual(stage.height - LABEL_GAP);
  });

  it('with no free position keeps the first one, pulled inside the stage', () => {
    const wall = [{ x: 0, y: 0, width: 400, height: 400 }];
    expect(place(wall, { x: 5, y: 399, radius: 6 })).toEqual({
      x: LABEL_GAP,
      y: 400 - 16 - LABEL_GAP,
      position: 'lowerLeft',
    });
  });
});

// Amendment A14 of epic E1.4: a label that belongs to a body with lines through it keeps clear
// of them where it can.
describe('label placement beside drawn lines', () => {
  /** A line from the middle of the body down to the left, through the first position. */
  const downLeft = { from: { x: 200, y: 200 }, to: { x: 100, y: 300 } };
  const downRight = { from: { x: 200, y: 200 }, to: { x: 300, y: 300 } };
  const with_ = (lines, taken = []) => placeLabel({ anchor, size, stage, taken, lines });

  it('takes the first position that no line crosses', () => {
    expect(with_([]).position).toBe('lowerLeft');
    expect(with_([downLeft]).position).toBe('lowerRight');
    expect(with_([downLeft, downRight]).position).toBe('upperLeft');
  });

  it('does not take a position that another label holds for being clear of lines', () => {
    expect(with_([downLeft], [speck(234, 214)]).position).toBe('upperLeft');
  });

  it('is crossed by a line before it meets a label or leaves the stage', () => {
    // Lines through every position: the order without lines decides.
    const everywhere = Array.from({ length: 81 }, (_, i) => ({
      from: { x: 0, y: i * 5 },
      to: { x: 400, y: i * 5 },
    }));
    expect(with_(everywhere).position).toBe('lowerLeft');
    expect(with_(everywhere, [speck(164, 214)]).position).toBe('lowerRight');
  });

  it('sees a line that only passes through, and none that ends short', () => {
    const through = { from: { x: 150, y: 214 }, to: { x: 195, y: 214 } };
    const short = { from: { x: 100, y: 214 }, to: { x: 150, y: 214 } };
    expect(with_([through]).position).toBe('lowerRight');
    expect(with_([short]).position).toBe('lowerLeft');
  });
});
