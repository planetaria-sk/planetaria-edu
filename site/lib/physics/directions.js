/**
 * Directions over the horizon as vectors, and the angle between two (SIM-014). Pure functions.
 * Vectors are [east, north, up].
 */

/** @typedef {number[]} Vector */

/** @param {{ azimuth: number, altitude: number }} at @returns {Vector} */
export const vectorOf = ({ azimuth, altitude }) => [
  Math.cos(altitude) * Math.sin(azimuth),
  Math.cos(altitude) * Math.cos(azimuth),
  Math.sin(altitude),
];

/** @param {Vector} a @param {Vector} b */
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** @param {Vector} a @param {Vector} b @returns {Vector} */
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** @param {Vector} a @param {Vector} b */
export const angleBetween = (a, b) => Math.atan2(Math.hypot(...cross(a, b)), dot(a, b));

/** @param {Vector} a @param {Vector} b */
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * The position angle of a direction as seen from another: the angle from the north, through the
 * east, as astronomers measure it (0 north, 90 east), rad, 0 to 2 pi. North is the way to `pole`
 * and east the way the angle round the pole grows (pole x from).
 * @param {Vector} from @param {Vector} to @param {Vector} pole
 */
export function positionAngle(from, to, pole) {
  const tangent = (/** @type {Vector} */ v) => v.map((x, i) => x - dot3(v, from) * from[i]);
  const north = tangent(pole);
  const east = cross(pole, from);
  const aside = tangent(to);
  const angle = Math.atan2(
    dot3(aside, east) / Math.hypot(...east),
    dot3(aside, north) / Math.hypot(...north),
  );
  return (angle + 2 * Math.PI) % (2 * Math.PI);
}

/**
 * The direction an angle from `a` along the great circle that leads through `b`, also beyond it.
 * @param {Vector} a @param {Vector} b @param {number} angle rad
 * @returns {Vector}
 */
export function alongArc(a, b, angle) {
  const aside = b.map((x, i) => x - dot3(b, a) * a[i]);
  const length = Math.hypot(...aside);
  return a.map((x, i) => x * Math.cos(angle) + (aside[i] / length) * Math.sin(angle));
}
