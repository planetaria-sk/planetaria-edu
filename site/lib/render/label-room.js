/**
 * SIM-014, stage two: which labels of a picture have room. Each label keeps its own fixed offset
 * from the thing it names (PL-4.7, `placeFixed`); where the picture is too small for all of them,
 * a label that would stand on a more important one is left out, and none is moved. The more
 * important come first. A pure function of boxes: no DOM, no state.
 */
import { placeFixed } from './labels.js';

/** @typedef {import('./labels.js').Anchor} Anchor @typedef {import('./labels.js').Size} Size */

/** The room kept between two labels, logical pixels. */
const APART = 1;

/**
 * @param {{ id: string, anchor: Anchor, size: Size }[]} items In order of importance.
 * @param {Size} stage
 * @returns {{ places: Record<string, { x: number, y: number }>, left: string[] }}
 */
export function labelsWithRoom(items, stage) {
  /** @type {Record<string, { x: number, y: number }>} */
  const places = {};
  /** @type {string[]} */
  const left = [];
  /** @type {{ x: number, y: number, width: number, height: number }[]} */
  const taken = [];
  for (const { id, anchor, size } of items) {
    const at = placeFixed(anchor, size, stage);
    const clash = taken.some(
      (t) =>
        at.x < t.x + t.width + APART &&
        t.x < at.x + size.width + APART &&
        at.y < t.y + t.height + APART &&
        t.y < at.y + size.height + APART,
    );
    if (clash) {
      left.push(id);
      continue;
    }
    places[id] = at;
    taken.push({ ...at, ...size });
  }
  return { places, left };
}
