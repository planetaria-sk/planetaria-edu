/**
 * The transformation of a swept sector into a rectangle, with the area held at every step
 * (SIM-003.6). Pure geometry in any one unit of length, with y upwards or downwards.
 * See docs/models/kepler-second-law.md.
 *
 * Method: the points of the sector's boundary are matched with points of the rectangle and move
 * towards them in straight lines; the outline so found is then scaled about its centroid to the
 * exact area. The focus becomes the side of the rectangle that faces away from the arc (it is met
 * twice, as that side's two ends); the points of the arc spread evenly along the other side.
 */

/**
 * @typedef {{ x: number, y: number }} Point
 * @typedef {{ x: number, y: number, width: number, height: number }} Rectangle
 */

/**
 * The signed area and the centroid of a closed polygon.
 * @param {Point[]} points
 */
function measure(points) {
  // Coordinates from the first point, so that a polygon far from the origin loses no digits.
  const [origin] = points;
  let twice = 0;
  let x = 0;
  let y = 0;
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length];
    const [px, py, qx, qy] = [p.x - origin.x, p.y - origin.y, q.x - origin.x, q.y - origin.y];
    const part = px * qy - qx * py;
    twice += part;
    x += (px + qx) * part;
    y += (py + qy) * part;
  });
  return {
    area: Math.abs(twice / 2),
    centroid: { x: origin.x + x / (3 * twice), y: origin.y + y / (3 * twice) },
  };
}

/**
 * The points of the rectangle that the points of the boundary move to.
 * @param {Point[]} arc
 * @param {Point} focus
 * @param {Rectangle} rect
 */
function targets(arc, focus, { x, y, width, height }) {
  const last = arc.length - 1;
  const arcRight = arc[Math.floor(last / 2)].x > focus.x;
  const [near, far] = arcRight ? [x, x + width] : [x + width, x];
  const rising = arc[last].y > arc[0].y;
  const [first, end] = rising ? [y, y + height] : [y + height, y];
  return [
    { x: near, y: first },
    ...arc.map((_, i) => ({ x: far, y: (1 - i / last) * first + (i / last) * end })),
    { x: near, y: end },
  ];
}

/**
 * The outline of a sector on its way into a rectangle.
 * @param {{
 *   boundary: Point[],
 *   rect: Rectangle,
 *   progress: number,
 * }} options `boundary` runs from the focus along the arc, as `sweptSector` gives it; `progress`
 *   goes from 0, the boundary itself, to 1, the rectangle.
 * @returns {Point[]} The boundary with the focus repeated at its end.
 */
export function morphToRectangle({ boundary, rect, progress }) {
  if (!(boundary.length >= 3)) throw new RangeError('a sector boundary has at least three points');
  const { x, y, width, height } = rect;
  if (![x, y, width, height].every(Number.isFinite) || !(width > 0 && height > 0)) {
    throw new RangeError(`not a rectangle: ${x} ${y} ${width} ${height}`);
  }
  if (!(progress >= 0 && progress <= 1)) {
    throw new RangeError(`progress must be in [0, 1], got ${progress}`);
  }
  const [focus, ...arc] = boundary;
  const from = [focus, ...arc, focus];
  if (progress === 0) return from.map((p) => ({ ...p }));
  const to = targets(arc, focus, rect);
  if (progress === 1) return to;
  const mixed = from.map((p, i) => ({
    x: (1 - progress) * p.x + progress * to[i].x,
    y: (1 - progress) * p.y + progress * to[i].y,
  }));
  const wanted = (1 - progress) * measure(from).area + progress * width * height;
  const { area, centroid } = measure(mixed);
  const scale = Math.sqrt(wanted / area);
  return mixed.map((p) => ({
    x: centroid.x + (p.x - centroid.x) * scale,
    y: centroid.y + (p.y - centroid.y) * scale,
  }));
}
