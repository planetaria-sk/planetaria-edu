import { describe, it, expect } from 'vitest';
import { placeFixed } from '../../../site/lib/render/labels.js';
import { labelsWithRoom } from '../../../site/lib/render/label-room.js';

// SIM-014, stage two: where a picture is too small for all its labels, the less important ones are
// left out. A label is never moved: those that stay are at their own fixed offsets (PL-4.7).
const stage = { width: 400, height: 300 };
const size = { width: 60, height: 16 };
const item = (id, x, y, side = 'right') => ({ id, anchor: { x, y, radius: 4, side }, size });

describe('labels that have room', () => {
  it('keeps every label at its fixed offset when none stands on another', () => {
    const items = [item('a', 50, 50), item('b', 200, 50), item('c', 50, 200, 'below')];
    const { places, left } = labelsWithRoom(items, stage);
    expect(left).toEqual([]);
    for (const { id, anchor } of items) {
      expect(places[id], id).toEqual(placeFixed(anchor, size, stage));
    }
  });

  it('leaves out the later of two labels that would stand on each other, never moves it', () => {
    const items = [item('first', 100, 100), item('second', 110, 104), item('third', 300, 200)];
    const { places, left } = labelsWithRoom(items, stage);
    expect(left).toEqual(['second']);
    expect(Object.keys(places)).toEqual(['first', 'third']);
    expect(places.first).toEqual(placeFixed(items[0].anchor, size, stage));
  });

  it('lets a label that stands only beside another stay', () => {
    const { left } = labelsWithRoom(
      [item('a', 100, 100), item('b', 100 + 4 + 2 + 60 + 4, 100)],
      stage,
    );
    expect(left).toEqual([]);
  });

  it('is the same for the same boxes, and leaves out by order, not by size of the picture alone', () => {
    const items = [item('a', 100, 100), item('b', 105, 100), item('c', 110, 100)];
    const once = labelsWithRoom(items, stage);
    expect(labelsWithRoom(items, stage)).toEqual(once);
    expect(once.left).toEqual(['b', 'c']);
  });
});
