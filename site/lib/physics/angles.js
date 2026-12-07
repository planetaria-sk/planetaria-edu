/**
 * Angles on the sky (SIM-014): the angle an object spans, the four units, directions and
 * separations on the sphere, the daily path of the Sun above a level horizon, and the phases of
 * the Moon. Pure functions; angles in radians, lengths in metres. See docs/models/sky-angles.md.
 */

export const DEGREE = Math.PI / 180;
export const ARCMINUTE = DEGREE / 60;
export const ARCSECOND = DEGREE / 3600;
export const MILLIARCSECOND = ARCSECOND / 1000;

const TURN = 2 * Math.PI;

/** @typedef {{ ra: number, dec: number }} Direction Right ascension and declination, rad. */
/** @typedef {{ x: number, y: number }} Point */

/** @param {number} value @param {string} name */
function positive(value, name) {
  if (!(value > 0)) throw new RangeError(`${name} must be positive, got ${value}`);
}

/**
 * The angle an object spans, seen from a point on the perpendicular through its middle.
 * @param {number} size @param {number} distance In the same unit.
 */
export function angleOfObject(size, distance) {
  if (!(size >= 0)) throw new RangeError(`the size must not be negative, got ${size}`);
  positive(distance, 'the distance');
  return 2 * Math.atan(size / (2 * distance));
}

/** The small-angle form, rad. @param {number} size @param {number} distance */
export const smallAngle = (size, distance) => size / distance;

/** @param {number} angle @param {number} distance */
export const sizeAtAngle = (angle, distance) => 2 * distance * Math.tan(angle / 2);

/** @param {number} size @param {number} angle */
export const distanceForAngle = (size, angle) => size / (2 * Math.tan(angle / 2));

/** One angle in the four units. @param {number} angle */
export const inUnits = (angle) => ({
  deg: angle / DEGREE,
  arcmin: angle / ARCMINUTE,
  arcsec: angle / ARCSECOND,
  mas: angle / MILLIARCSECOND,
});

/** The unit vector of a direction. @param {Direction} p */
const vector = ({ ra, dec }) => [
  Math.cos(dec) * Math.cos(ra),
  Math.cos(dec) * Math.sin(ra),
  Math.sin(dec),
];

/**
 * The angle between two directions, in the form that keeps its precision for the smallest and
 * the largest separations (the arctangent of the cross and dot products).
 * @param {Direction} a @param {Direction} b
 */
export function separation(a, b) {
  const dra = b.ra - a.ra;
  const across = Math.cos(b.dec) * Math.sin(dra);
  const along =
    Math.cos(a.dec) * Math.sin(b.dec) - Math.sin(a.dec) * Math.cos(b.dec) * Math.cos(dra);
  const dot = Math.sin(a.dec) * Math.sin(b.dec) + Math.cos(a.dec) * Math.cos(b.dec) * Math.cos(dra);
  return Math.atan2(Math.hypot(across, along), dot);
}

/** The direction halfway between two. @param {Direction} a @param {Direction} b */
export function midpoint(a, b) {
  const [x, y, z] = vector(a).map((value, i) => value + vector(b)[i]);
  return { ra: Math.atan2(y, x), dec: Math.atan2(z, Math.hypot(x, y)) };
}

/**
 * A direction on the azimuthal equidistant chart around a centre: its distance from the middle
 * is the true angle from the centre; `x` grows to the east, `y` to the north.
 * @param {Direction} centre @param {Direction} point
 * @returns {Point} rad
 */
export function project(centre, point) {
  const distance = separation(centre, point);
  if (distance === 0) return { x: 0, y: 0 };
  const dra = point.ra - centre.ra;
  const east = Math.cos(point.dec) * Math.sin(dra);
  const north =
    Math.cos(centre.dec) * Math.sin(point.dec) -
    Math.sin(centre.dec) * Math.cos(point.dec) * Math.cos(dra);
  const length = Math.hypot(east, north);
  return { x: (distance * east) / length, y: (distance * north) / length };
}

/**
 * Where a body of a given declination stands over a level horizon.
 * @param {number} latitude Of the observer. @param {number} declination
 * @param {number} hourAngle From the upper culmination, positive to the west.
 * @returns {{ altitude: number, azimuth: number }} The azimuth from north through east.
 */
export function horizontalPosition(latitude, declination, hourAngle) {
  const up =
    Math.sin(latitude) * Math.sin(declination) +
    Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle);
  const east = -Math.cos(declination) * Math.sin(hourAngle);
  const north =
    Math.sin(declination) * Math.cos(latitude) -
    Math.cos(declination) * Math.cos(hourAngle) * Math.sin(latitude);
  return {
    altitude: Math.asin(Math.min(1, Math.max(-1, up))),
    azimuth: (Math.atan2(east, north) + TURN) % TURN,
  };
}

/**
 * How much of its daily turn a body spends above an altitude, as an angle of the turn of the
 * sky (15 degrees in an hour), with its declination held fixed.
 * @param {number} latitude @param {number} declination @param {number} [horizon] The altitude.
 */
export function pathAboveHorizon(latitude, declination, horizon = 0) {
  const part = Math.sin(horizon) - Math.sin(latitude) * Math.sin(declination);
  const whole = Math.cos(latitude) * Math.cos(declination);
  // At a pole the body keeps its altitude all day.
  if (Math.abs(whole) < 1e-12) {
    if (Math.abs(part) < 1e-12) return Math.PI;
    return part < 0 ? TURN : 0;
  }
  return 2 * Math.acos(Math.min(1, Math.max(-1, part / whole)));
}

/**
 * The eight phases: the angle from the Sun counted eastward all the way round, and the angle
 * between the Sun and the Moon on the sky, which never exceeds half a turn.
 */
export const phaseAngles = () =>
  Array.from({ length: 8 }, (_, i) => {
    const elongation = (i * Math.PI) / 4;
    return { elongation, fromSun: Math.min(elongation, TURN - elongation) };
  });

/** The share of the Moon's disc seen lit, for the Sun far away. @param {number} elongation */
export const illuminatedFraction = (elongation) => (1 - Math.cos(elongation)) / 2;

/**
 * What an eye that keeps apart nothing closer than `limit` sees of points of a flat chart:
 * points closer than that, also through one another, make one blur at their mean place.
 * @param {Point[]} points @param {number} limit In the unit of the points.
 * @returns {(Point & { count: number })[]}
 */
export function groupsByEye(points, limit) {
  /** @type {Point[][]} */
  let groups = [];
  for (const point of points) {
    const near = groups.filter((group) =>
      group.some((other) => Math.hypot(point.x - other.x, point.y - other.y) < limit),
    );
    groups = [...groups.filter((group) => !near.includes(group)), [...near.flat(), point]];
  }
  return groups.map((group) => ({
    x: group.reduce((sum, p) => sum + p.x, 0) / group.length,
    y: group.reduce((sum, p) => sum + p.y, 0) / group.length,
    count: group.length,
  }));
}
