/**
 * A body fired horizontally from a given distance to the centre of a spherical planet: the two-body
 * conic, where it meets the ground, and the motion along it. See docs/models/newton-cannon.md.
 *
 * The frame is the plane of the path: the centre of the planet at the origin, the launch point on
 * the +y axis, the shot towards +x. The angle is travelled from the launch point towards +x.
 *
 * With k = (v / v_circular)^2 every conic of a horizontal launch is r(angle) = r0 k / (1 + (k - 1)
 * cos angle). For k < 1 the launch point is the apogee, for k > 1 the perigee.
 */

import { solveKepler } from './kepler.js';

const TURN = 2 * Math.PI;
/** A speed within this relative share of the circular or escape speed squared counts as it. */
const EXACT = 1e-9;
const MAX_ITERATIONS = 100;

/**
 * @typedef {'impact' | 'circle' | 'ellipse' | 'parabola' | 'hyperbola'} Kind
 *
 * @typedef {object} Path
 * @property {number} radius Distance of the launch point from the centre, m.
 * @property {number} speed Launch speed, m/s.
 * @property {number} mu Gravitational parameter, m^3/s^2.
 * @property {number} surfaceRadius m.
 * @property {number} k The launch speed squared over the circular speed squared.
 * @property {Kind} kind
 * @property {number} eccentricity
 * @property {number} semiLatusRectum m.
 * @property {number} semiMajorAxis m; Infinity for a parabola, negative for a hyperbola.
 * @property {number} perigeeRadius m; below the surface on a path that ends on the ground.
 * @property {number | null} apogeeRadius m; null on an open path.
 * @property {number | null} period s; null unless the body goes round and round.
 * @property {{ angle: number, time: number } | null} impact Where and when it meets the ground.
 */

/** @param {number} value @param {string} name */
function assertPositive(value, name) {
  if (!(Number.isFinite(value) && value > 0)) {
    throw new RangeError(`${name} must be a positive finite number, got ${value}`);
  }
}

/** @param {number} mu m^3/s^2 @param {number} radius m @returns {number} m/s */
export const circularSpeed = (mu, radius) => Math.sqrt(mu / radius);

/** @param {number} mu m^3/s^2 @param {number} radius m @returns {number} m/s */
export const escapeSpeed = (mu, radius) => Math.sqrt((2 * mu) / radius);

/**
 * @param {{ radius: number, speed: number, mu: number, surfaceRadius: number }} launch
 * @returns {Path}
 */
export function launchPath({ radius, speed, mu, surfaceRadius }) {
  assertPositive(speed, 'speed');
  assertPositive(mu, 'gravitational parameter');
  assertPositive(surfaceRadius, 'surface radius');
  assertPositive(radius, 'launch radius');
  if (!(radius > surfaceRadius)) {
    throw new RangeError(`the launch point must be above the surface, got ${radius}`);
  }
  let k = (speed * speed * radius) / mu;
  if (Math.abs(k - 1) < EXACT) k = 1;
  if (Math.abs(k - 2) < EXACT) k = 2;
  const open = k >= 2;
  const other = open ? null : (radius * k) / (2 - k);
  const perigeeRadius = k < 1 ? /** @type {number} */ (other) : radius;
  const apogeeRadius = open ? null : k < 1 ? radius : /** @type {number} */ (other);
  const lands = perigeeRadius < surfaceRadius;
  const semiMajorAxis = k === 2 ? Infinity : radius / (2 - k);

  /** @type {Kind} */
  let kind = 'ellipse';
  if (lands) kind = 'impact';
  else if (k === 1) kind = 'circle';
  else if (k === 2) kind = 'parabola';
  else if (k > 2) kind = 'hyperbola';

  /** @type {Path} */
  const path = {
    radius,
    speed,
    mu,
    surfaceRadius,
    k,
    kind,
    eccentricity: Math.abs(k - 1),
    semiLatusRectum: radius * k,
    semiMajorAxis,
    perigeeRadius,
    apogeeRadius,
    period: open || lands ? null : TURN * Math.sqrt(semiMajorAxis ** 3 / mu),
    impact: null,
  };
  if (lands) {
    // r(angle) = R, written for the versine so that a very short fall keeps its digits.
    const halfSine = Math.sqrt((k * (radius - surfaceRadius)) / (2 * surfaceRadius * (1 - k)));
    const angle = 2 * Math.asin(halfSine);
    path.impact = { angle, time: timeAtAngle(path, angle) };
  }
  return path;
}

/**
 * The same shot over a flat Earth, with the gravity of its surface everywhere: the fall of a
 * stone from the launch height, carried sideways at the launch speed. For comparison with the
 * path over the round Earth.
 * @param {{ height: number, speed: number, mu: number, surfaceRadius: number }} shot
 * @returns {{ time: number, distance: number }} s and m.
 */
export function flatFall({ height, speed, mu, surfaceRadius }) {
  assertPositive(height, 'height');
  assertPositive(speed, 'speed');
  assertPositive(mu, 'gravitational parameter');
  assertPositive(surfaceRadius, 'surface radius');
  const time = Math.sqrt((2 * height) / (mu / surfaceRadius ** 2));
  return { time, distance: speed * time };
}

/** @param {Path} path @param {number} angle rad @returns {number} Distance from the centre, m. */
export const radiusAt = ({ radius, k }, angle) => (radius * k) / (1 + (k - 1) * Math.cos(angle));

/** The angle an open path approaches and never reaches. @param {Path} path */
export const limitAngle = ({ k }) => (k < 2 ? Infinity : Math.acos(-1 / (k - 1)));

/** The true anomaly of the launch point: apogee below circular speed, else perigee. */
const launchAnomaly = (/** @type {number} */ k) => (k < 1 ? Math.PI : 0);

/** The value that differs from `value` by whole turns and lies nearest to `near`. */
const unwrap = (/** @type {number} */ value, /** @type {number} */ near) =>
  value + TURN * Math.round((near - value) / TURN);

/**
 * @param {Path} path
 * @param {number} angle Travelled from the launch point, rad.
 * @returns {number} Time from the launch, s.
 */
export function timeAtAngle(path, angle) {
  if (!(angle >= 0 && angle < limitAngle(path))) {
    throw new RangeError(`the path never reaches the angle ${angle}`);
  }
  // Exactly: sin of the apogee anomaly is not quite zero in double precision.
  if (angle === 0) return 0;
  const { k, mu, eccentricity: e, semiLatusRectum: p, semiMajorAxis: a } = path;
  if (k === 2) {
    const d = Math.tan(angle / 2);
    return 0.5 * Math.sqrt(p ** 3 / mu) * (d + d ** 3 / 3);
  }
  if (k > 2) {
    const h = 2 * Math.atanh(Math.sqrt((e - 1) / (e + 1)) * Math.tan(angle / 2));
    return (e * Math.sinh(h) - h) / Math.sqrt(mu / (-a) ** 3);
  }
  const start = launchAnomaly(k);
  const anomaly = start + angle;
  const eccentric = Math.atan2(Math.sqrt(k * (2 - k)) * Math.sin(anomaly), e + Math.cos(anomaly));
  const mean = eccentric - e * Math.sin(eccentric);
  // The mean anomaly differs from the true one by less than half a turn.
  return (unwrap(mean, anomaly) - start) / Math.sqrt(mu / a ** 3);
}

/** The solution H of e sinh H - H = M, for M >= 0 and e > 1, by Newton's method. */
function solveHyperbolic(/** @type {number} */ mean, /** @type {number} */ e) {
  let h = Math.asinh(mean / e);
  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const step = (e * Math.sinh(h) - h - mean) / (e * Math.cosh(h) - 1);
    h -= step;
    if (Math.abs(step) <= 1e-14 * (1 + Math.abs(h))) break;
  }
  return h;
}

/** @param {Path} path @param {number} time s, from the launch. */
function angleAtTime(path, time) {
  const { k, mu, eccentricity: e, semiLatusRectum: p, semiMajorAxis: a } = path;
  if (k === 2) {
    // Barker's equation, d + d^3 / 3 = 2 t sqrt(mu / p^3), solved in closed form.
    const half = 3 * time * Math.sqrt(mu / p ** 3);
    return 2 * Math.atan(2 * Math.sinh(Math.asinh(half) / 3));
  }
  if (k > 2) {
    const h = solveHyperbolic(time * Math.sqrt(mu / (-a) ** 3), e);
    return 2 * Math.atan(Math.sqrt((e + 1) / (e - 1)) * Math.tanh(h / 2));
  }
  const start = launchAnomaly(k);
  const mean = start + time * Math.sqrt(mu / a ** 3);
  const eccentric = solveKepler(mean, e);
  const anomaly = Math.atan2(Math.sqrt(k * (2 - k)) * Math.sin(eccentric), Math.cos(eccentric) - e);
  return unwrap(anomaly, mean) - start;
}

/**
 * The body a time after the launch. After it has landed, it stays where it landed.
 * @param {Path} path
 * @param {number} time s.
 */
export function stateAtTime(path, time) {
  if (!(Number.isFinite(time) && time >= 0)) {
    throw new RangeError(`time must be a non-negative finite number, got ${time}`);
  }
  const { k, mu, semiLatusRectum: p, impact } = path;
  const landed = impact !== null && time >= impact.time;
  const angle = impact && landed ? impact.angle : angleAtTime(path, time);
  const radius = radiusAt(path, angle);
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  const scale = Math.sqrt(mu / p);
  const radial = scale * (k - 1) * sin;
  const along = scale * (1 + (k - 1) * cos);
  const vx = radial * sin + along * cos;
  const vy = radial * cos - along * sin;
  return { angle, radius, x: radius * sin, y: radius * cos, vx, vy, speed: Math.hypot(vx, vy) };
}
