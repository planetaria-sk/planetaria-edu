/**
 * SIM-022, view 2: the heights of the labels. Each label stands over its place on the line and is
 * joined to it by a vertical line. The label is centred on its place, or, where a neighbour is too
 * near, its box starts or ends at the line. A label takes the lowest height at which it lies on no
 * other label of that height, and no line of a label passes through a label nearer the line. The
 * result depends only on the places and the width of a label, never on the text, so that nothing
 * moves when a slider does (PL-4.7). A pure function of numbers.
 */

/** @typedef {{ id: string, x: number }} Place */
/** @typedef {'centre' | 'left' | 'right'} Align */

/** The room kept between two labels of one height, logical pixels. */
export const APART = 4;
/** The least distance between the places of two labels of one height: the picture of each. */
export const PICTURE_APART = 40;
/** The room kept between a line and the side of a label it does not belong to. */
const LINE_ROOM = 2;
const ALIGNS = /** @type {Align[]} */ (['centre', 'left', 'right']);

/** @param {number} x @param {number} labelWidth @param {number} width @param {Align} align */
function span(x, labelWidth, width, align) {
  const start = align === 'centre' ? x - labelWidth / 2 : align === 'left' ? x : x - labelWidth;
  const x0 = Math.min(Math.max(start, 0), width - labelWidth);
  return { x0, x1: x0 + labelWidth };
}

/** @typedef {{ x: number, x0: number, x1: number, row: number }} Box */

/**
 * @param {Box} a @param {Box} b
 * @param {number} [apart]
 * @param {number} [half] Half the picture, which stands under a label and may be wider than it.
 * @returns {boolean} Whether the two may stand as they do.
 */
function agree(a, b, apart = PICTURE_APART, half = 0) {
  if (a.row === b.row) {
    return !(a.x1 + APART > b.x0 && b.x1 + APART > a.x0) && Math.abs(a.x - b.x) >= apart;
  }
  const [high, low] = a.row > b.row ? [a, b] : [b, a];
  const x0 = Math.min(low.x0, low.x - half);
  const x1 = Math.max(low.x1, low.x + half);
  return !(high.x >= x0 - LINE_ROOM && high.x <= x1 + LINE_ROOM);
}

/**
 * @param {Place[]} places
 * @param {number} width The width of the stage.
 * @param {number} labelWidth The width every label has.
 * @param {boolean} [alternate] Take the first choice of height by turns, the lower then the upper,
 *   as the sketch of the owner has it, wherever the labels agree.
 * @param {number} [apart] The least distance between the places of two labels of one height.
 * @param {number} [pictureHalf] Half the width of the picture under a label: a line of a higher
 *   label also stays clear of that.
 * @returns {{ rows: Record<string, number>, aligns: Record<string, Align>, count: number }} Row 0
 *   is the nearest the line.
 */
export function assignRows(
  places,
  width,
  labelWidth,
  alternate = false,
  apart = PICTURE_APART,
  pictureHalf = 0,
) {
  if (!(labelWidth <= width))
    throw new RangeError(`a label of ${labelWidth} does not fit ${width}`);
  const ordered = [...places].sort((a, b) => a.x - b.x || (a.id < b.id ? -1 : 1));
  const most = ordered.length;
  /** The most heights tried: the fewest that separate the labels is found by raising it. */
  let limit = alternate && most > 1 ? 2 : 1;
  let half = pictureHalf;
  /** @type {Box[]} */
  const placed = [];
  /** @type {Align[]} */
  const chosen = [];

  /** @param {number} index */
  function place(index) {
    if (index === most) return true;
    const first = alternate && most > 1 ? index % 2 : 0;
    const order = [
      first,
      ...Array.from({ length: limit }, (_, row) => row).filter((r) => r !== first),
    ].filter((r) => r < limit);
    for (const row of order) {
      for (const align of ALIGNS) {
        const box = {
          x: ordered[index].x,
          row,
          ...span(ordered[index].x, labelWidth, width, align),
        };
        if (placed.every((other) => agree(box, other, apart, half))) {
          placed.push(box);
          chosen.push(align);
          if (place(index + 1)) return true;
          placed.pop();
          chosen.pop();
        }
      }
    }
    return false;
  }

  /** @type {Record<string, number>} */
  const rows = {};
  /** @type {Record<string, Align>} */
  const aligns = {};
  let solved = place(0);
  for (;;) {
    while (!solved && limit < most) {
      limit++;
      placed.length = 0;
      chosen.length = 0;
      solved = place(0);
    }
    // Where the pictures leave no way to keep the lines clear of them (a stage too narrow), the
    // lines are kept clear of the labels only.
    if (solved || half === 0) break;
    half = 0;
    limit = alternate && most > 1 ? 2 : 1;
    placed.length = 0;
    chosen.length = 0;
    solved = place(0);
  }
  ordered.forEach((one, index) => {
    // No solution (labels more crowded than any height can separate): one height each.
    rows[one.id] = solved ? placed[index].row : index;
    aligns[one.id] = solved ? chosen[index] : 'centre';
  });
  return { rows, aligns, count: Math.max(0, ...Object.values(rows)) + 1 };
}

/**
 * @param {Place[]} places
 * @param {{ rows: Record<string, number>, aligns: Record<string, Align> }} assignment
 * @param {number} width @param {number} labelWidth
 */
export const boxesOf = (places, { rows, aligns }, width, labelWidth) =>
  places.map((place) => ({
    id: place.id,
    x: place.x,
    row: rows[place.id],
    align: aligns[place.id],
    ...span(place.x, labelWidth, width, aligns[place.id]),
  }));
