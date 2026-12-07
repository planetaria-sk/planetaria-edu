/**
 * SIM-022, view 2: the heights of the labels. Each label stands over its place on the line and is
 * joined to it by a vertical line. A label takes the lowest height at which it lies on no other
 * label of that height and its line passes through no label of a lower height, and no line of a
 * label already placed passes through it. The heights depend only on the places, never on the
 * text, so that nothing moves when a slider does (PL-4.7). A pure function of numbers.
 */

/** @typedef {{ id: string, x: number }} Place */

/** The room kept between two labels of one height, logical pixels. */
export const APART = 4;

/** @param {number} x @param {number} labelWidth @param {number} width */
const span = (x, labelWidth, width) => {
  const x0 = Math.min(Math.max(x - labelWidth / 2, 0), width - labelWidth);
  return { x0, x1: x0 + labelWidth };
};

/**
 * @param {Place[]} places
 * @param {number} width The width of the stage.
 * @param {number} labelWidth The width every label has.
 * @returns {{ rows: Record<string, number>, count: number }} Height 0 is the nearest the line.
 */
export function assignRows(places, width, labelWidth) {
  if (!(labelWidth <= width)) throw new RangeError(`a label of ${labelWidth} does not fit ${width}`);
  const ordered = [...places].sort((a, b) => a.x - b.x || (a.id < b.id ? -1 : 1));
  /** @type {{ x: number, x0: number, x1: number, row: number }[]} */
  const placed = [];
  /** @type {Record<string, number>} */
  const rows = {};
  let count = 0;
  for (const place of ordered) {
    const box = span(place.x, labelWidth, width);
    let row = 0;
    for (;; row++) {
      const clash = placed.some(
        (other) =>
          (other.row === row && other.x1 + APART > box.x0 && box.x1 + APART > other.x0) ||
          // the line of the new label runs through a placed label nearer the line
          (other.row < row && place.x >= other.x0 && place.x <= other.x1) ||
          // the line of a placed label higher up runs through the new one
          (other.row > row && other.x >= box.x0 && other.x <= box.x1),
      );
      if (!clash) break;
    }
    placed.push({ x: place.x, ...box, row });
    rows[place.id] = row;
    count = Math.max(count, row + 1);
  }
  return { rows, count };
}

/**
 * @param {Place[]} places @param {Record<string, number>} rows
 * @param {number} width @param {number} labelWidth
 */
export const boxesOf = (places, rows, width, labelWidth) =>
  places.map((place) => ({
    id: place.id,
    x: place.x,
    row: rows[place.id],
    ...span(place.x, labelWidth, width),
  }));
