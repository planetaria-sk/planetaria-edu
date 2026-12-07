import { describe, it, expect } from 'vitest';
import { assignRows, boxesOf } from '../../../site/lib/render/ladder-rows.js';

const overlap = (a, b, gap = 0) => a.x0 < b.x1 + gap && b.x0 < a.x1 + gap;

/** The rule of SIM-022.8 and PL-4.7: no label on another, no line through a label. */
function faults(items, assignment, width, labelWidth) {
  const boxes = boxesOf(items, assignment, width, labelWidth);
  const out = [];
  for (const a of boxes) {
    if (a.x0 < 0 || a.x1 > width) out.push(`${a.id} leaves the stage`);
    for (const b of boxes) {
      if (a.id >= b.id) continue;
      if (a.row === b.row && overlap(a, b)) out.push(`${a.id} on ${b.id}`);
    }
    // The connector of a label runs down through every row nearer to the line than its own.
    for (const b of boxes) {
      if (b.row < a.row && a.x >= b.x0 && a.x <= b.x1) out.push(`line of ${a.id} through ${b.id}`);
    }
  }
  return out;
}

const spread = (xs) => xs.map((x, i) => ({ id: `o${i}`, x }));

describe('assignRows: labels at heights, joined to their places by vertical lines', () => {
  it('keeps one row when there is room', () => {
    const items = spread([100, 400, 700]);
    const { rows } = assignRows(items, 1000, 120);
    expect(rows).toEqual({ o0: 0, o1: 0, o2: 0 });
  });

  it('lifts a label to a second height when its neighbour is too near', () => {
    const items = spread([100, 112, 700]);
    const { rows, count } = assignRows(items, 1000, 120);
    expect(rows.o0).not.toBe(rows.o1);
    expect(rows.o2).toBe(0);
    expect(count).toBe(2);
    expect(faults(items, assignRows(items, 1000, 120), 1000, 120)).toEqual([]);
  });

  it('never lets the line of a raised label cross a label below it', () => {
    const items = spread([300, 340]);
    const assignment = assignRows(items, 1000, 120);
    expect(faults(items, assignment, 1000, 120)).toEqual([]);
  });

  it('clamps a label to the stage but keeps its line at its place', () => {
    const items = spread([10, 995]);
    const boxes = boxesOf(items, assignRows(items, 1000, 120), 1000, 120);
    expect(boxes[0].x0).toBe(0);
    expect(boxes[0].x).toBe(10);
    expect(boxes[1].x1).toBe(1000);
    expect(boxes[1].x).toBe(995);
  });

  it('is the same for the same places, whatever the order they are given in', () => {
    const items = spread([100, 150, 180, 700]);
    const a = assignRows(items, 1000, 120).rows;
    const b = assignRows([...items].reverse(), 1000, 120).rows;
    expect(b).toEqual(a);
  });

  it('takes the two heights by turns when asked to, where the labels agree', () => {
    const items = spread([100, 400, 700, 900]);
    const plain = assignRows(items, 1000, 120);
    const turns = assignRows(items, 1000, 120, true);
    expect(Object.values(plain.rows)).toEqual([0, 0, 0, 0]);
    expect(Object.values(turns.rows)).toEqual([0, 1, 0, 1]);
    expect(turns.count).toBe(2);
    expect(faults(items, turns, 1000, 120)).toEqual([]);
  });

  it('refuses a label wider than the stage', () => {
    expect(() => assignRows(spread([5]), 100, 120)).toThrow(RangeError);
  });

  it('finds a height for every label of a crowd, at three widths, without a clash', () => {
    for (const [width, labelWidth] of [
      [1400, 150],
      [1000, 130],
      [380, 104],
    ]) {
      for (let seed = 1; seed <= 60; seed++) {
        const xs = Array.from(
          { length: 8 },
          (_, i) => (((seed * 7919 + i * 104729) % 9973) / 9973) * width,
        );
        // Two places on the line are never nearer than their own marks, 12 px.
        const apart = [...xs].sort((a, b) => a - b).map((x, i) => x + i * 12);
        const items = spread(apart.map((x) => (x * (width - 90)) / (apart.at(-1) || 1) + 45));
        const assignment = assignRows(items, width, labelWidth);
        expect(faults(items, assignment, width, labelWidth), `${width} seed ${seed}`).toEqual([]);
      }
    }
  });

  it('keeps the places of two labels of one height a picture apart', () => {
    // 20 px apart: the two boxes could stand side by side (one ends at the line, one starts at
    // it), but their pictures, 36 px wide, would lie on each other.
    const places = [
      { id: 'a', x: 184 },
      { id: 'b', x: 204 },
    ];
    const { rows } = assignRows(places, 324, 100);
    expect(rows.a).not.toBe(rows.b);
    const far = assignRows(
      [
        { id: 'a', x: 100 },
        { id: 'b', x: 240 },
      ],
      324,
      100,
    );
    expect(far.rows.a).toBe(far.rows.b);
  });
});
