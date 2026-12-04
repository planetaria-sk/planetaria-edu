/**
 * Labels of a stage, each at one named offset from the thing it names for the whole run (PL-4.7):
 * a label never changes sides and never moves out of the way of anything. Labels may overlap for
 * a moment. A pure function of boxes: no DOM, no state.
 */

/** The room between a label and what it names, and between a label and an edge, logical pixels. */
export const LABEL_GAP = 2;
/** How far the lower edge of an `upperRight` label reaches below the top of what it names. */
const UPPER_DIP = 3;

/** @typedef {{ width: number, height: number }} Size */

/**
 * `above` and `below` centre the label over or under the anchor, `left` and `right` beside it.
 * `upperRight` and `lowerRight` put it off the right side, at the top or the bottom. `aboveEnd`
 * puts it above the anchor, ending at it (for the right end of a line, which has no radius).
 * @typedef {'above' | 'below' | 'left' | 'right' | 'upperRight' | 'lowerRight' | 'aboveEnd'} Side
 * @typedef {{ x: number, y: number, radius: number, side: Side }} Anchor
 */

/**
 * Where the top left corner of a label comes to lie.
 * @type {Record<Side, (anchor: Anchor, size: Size) => { x: number, y: number }>}
 */
const CORNER = {
  above: ({ x, y, radius }, s) => ({ x: x - s.width / 2, y: y - radius - LABEL_GAP - s.height }),
  below: ({ x, y, radius }, s) => ({ x: x - s.width / 2, y: y + radius + LABEL_GAP }),
  left: ({ x, y, radius }, s) => ({ x: x - radius - LABEL_GAP - s.width, y: y - s.height / 2 }),
  right: ({ x, y, radius }, s) => ({ x: x + radius + LABEL_GAP, y: y - s.height / 2 }),
  upperRight: ({ x, y, radius }, s) => ({
    x: x + radius + LABEL_GAP,
    y: y - radius - s.height + UPPER_DIP,
  }),
  lowerRight: ({ x, y, radius }) => ({ x: x + radius + LABEL_GAP, y: y + radius }),
  aboveEnd: ({ x, y }, s) => ({ x: x - LABEL_GAP - s.width, y: y - LABEL_GAP - s.height }),
};

/** @param {number} value @param {number} room */
const held = (value, room) => Math.min(Math.max(value, LABEL_GAP), room - LABEL_GAP);

/**
 * @param {Anchor} anchor The thing named: its centre and radius, and the offset of its label.
 * @param {Size} size Of the label.
 * @param {Size} [stage] Where given, a label that would leave it slides along its edge instead. It
 *   keeps its side: this is a safeguard, and the offset is chosen so that it is not needed.
 * @returns {{ x: number, y: number }} The top left corner of the label.
 */
export function placeFixed(anchor, size, stage) {
  if (!Object.hasOwn(CORNER, anchor.side)) {
    throw new RangeError(`no label offset named "${anchor.side}"`);
  }
  const at = CORNER[anchor.side](anchor, size);
  if (!stage) return at;
  return { x: held(at.x, stage.width - size.width), y: held(at.y, stage.height - size.height) };
}
