/**
 * Labels at one fixed offset from the thing they name, for the whole run: a label never changes
 * sides and never moves out of the way of anything. Labels may overlap for a moment.
 */

/** The room between a label and what it names, logical pixels. */
export const LABEL_GAP = 2;

/**
 * `above` and `below` centre the label over or under the anchor, `left` and `right` beside it.
 * `aboveEnd` puts it above the anchor, ending at it (for the right end of a line, which has no
 * radius).
 * @typedef {'above' | 'below' | 'left' | 'right' | 'aboveEnd'} Side
 * @typedef {{ x: number, y: number, radius: number, side: Side }} Anchor
 */

/**
 * @param {Anchor} anchor The thing named: its centre and radius.
 * @param {{ width: number, height: number }} size Of the label.
 * @returns {{ x: number, y: number }} The top left corner of the label.
 */
export function placeFixed({ x, y, radius, side }, { width, height }) {
  const clear = radius + LABEL_GAP;
  if (side === 'below') return { x: x - width / 2, y: y + clear };
  if (side === 'above') return { x: x - width / 2, y: y - clear - height };
  if (side === 'left') return { x: x - clear - width, y: y - height / 2 };
  if (side === 'right') return { x: x + clear, y: y - height / 2 };
  return { x: x - LABEL_GAP - width, y: y - LABEL_GAP - height };
}
