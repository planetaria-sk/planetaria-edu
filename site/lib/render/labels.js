/** Placement of the text labels of a stage. A pure function of boxes: no DOM, no state. */

/** @typedef {{ x: number, y: number, width: number, height: number }} Box */
/** @typedef {{ width: number, height: number }} Size */
/** @typedef {{ x: number, y: number, radius: number }} Body */

/** How far the corners of a ship's diamond reach beyond its radius, up and down. */
const TALL = 1.3;
/** The room kept between a label and another one, its body at the side, and the stage edge. */
export const LABEL_GAP = 2;
/** How much farther out the second set of positions lies. */
export const LABEL_REACH = 8;

/** @typedef {(body: Body, size: Size) => { x: number, y: number }} Position */

/**
 * The positions a label may take beside its body, in the order of preference: where the top
 * left corner of the label comes to lie.
 * @type {Record<string, Position>}
 */
const BESIDE = {
  lowerLeft: (b, s) => ({ x: b.x - b.radius - LABEL_GAP - s.width, y: b.y + b.radius }),
  lowerRight: (b) => ({ x: b.x + b.radius + LABEL_GAP, y: b.y + b.radius }),
  upperLeft: (b, s) => ({
    x: b.x - b.radius - LABEL_GAP - s.width,
    y: b.y - b.radius - s.height,
  }),
  upperRight: (b, s) => ({ x: b.x + b.radius + LABEL_GAP, y: b.y - b.radius - s.height }),
  below: (b, s) => ({ x: b.x - s.width / 2, y: b.y + TALL * b.radius + LABEL_GAP }),
  above: (b, s) => ({ x: b.x - s.width / 2, y: b.y - TALL * b.radius - LABEL_GAP - s.height }),
};

/**
 * The same positions around a body made wider, for a crowd that leaves nothing free beside it.
 * @type {[string, Position][]}
 */
const FARTHER = Object.entries(BESIDE).map(([name, at]) => [
  `far${name[0].toUpperCase()}${name.slice(1)}`,
  (b, s) => at({ ...b, radius: b.radius + LABEL_REACH }, s),
]);

const POSITIONS = [...Object.entries(BESIDE), ...FARTHER];

export const LABEL_POSITIONS = Object.freeze(POSITIONS.map(([name]) => name));

/**
 * @param {Box} a
 * @param {Box} b
 */
const meet = (a, b) =>
  a.x < b.x + b.width + LABEL_GAP &&
  b.x < a.x + a.width + LABEL_GAP &&
  a.y < b.y + b.height + LABEL_GAP &&
  b.y < a.y + a.height + LABEL_GAP;

/**
 * The first position at which the label stays on the stage and meets no other label. With none
 * free it takes the first one, pulled inside the stage.
 * @param {{ anchor: Body, size: Size, stage: Size, taken: Box[] }} options
 * @returns {{ x: number, y: number, position: string }}
 */
export function placeLabel({ anchor, size, stage, taken }) {
  const inside = (/** @type {number} */ value, /** @type {number} */ room) =>
    Math.min(Math.max(value, LABEL_GAP), room - LABEL_GAP);
  const candidates = POSITIONS.map(([position, at]) => ({
    ...at(anchor, size),
    position,
  }));
  const free = candidates.find(
    (c) =>
      c.x === inside(c.x, stage.width - size.width) &&
      c.y === inside(c.y, stage.height - size.height) &&
      !taken.some((other) => meet({ ...c, ...size }, other)),
  );
  if (free) return free;
  const [first] = candidates;
  return {
    x: inside(first.x, stage.width - size.width),
    y: inside(first.y, stage.height - size.height),
    position: first.position,
  };
}
