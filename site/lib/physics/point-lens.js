/**
 * One point mass as a thin gravitational lens (SIM-008). Angles in radians, or in any one unit:
 * the image functions are homogeneous in the angles. Equations, sources and validation:
 * docs/models/point-lens.md.
 */
import { SPEED_OF_LIGHT } from './constants.js';

/** The points of each outline before it is refined. */
const OUTLINE_POINTS = 360;
/** No two neighbouring image points lie farther apart than this share of the Einstein radius. */
const MAX_STEP = 0.04;
/** A source edge nearer the lens than this share of the Einstein radius is moved off it. */
const CLEARANCE = 1e-7;
const MAX_DEPTH = 40;

/** @typedef {{ x: number, y: number }} Point An angle on the sky from the lens. */

/** @param {Record<string, number>} values */
function assertPositive(values) {
  for (const [name, value] of Object.entries(values)) {
    if (!Number.isFinite(value) || value <= 0) {
      throw new RangeError(`${name} must be a positive finite number, got ${value}`);
    }
  }
}

/**
 * The angular Einstein radius, rad: sqrt(4 GM / c^2 * D_LS / (D_L D_S)).
 * @param {{ gm: number, dl: number, ds: number, dls: number }} lens Gravitational parameter of
 *   the lens, m^3/s^2; angular diameter distances to the lens, to the source, and between, m.
 */
export function einsteinRadius({ gm, dl, ds, dls }) {
  assertPositive({ gm, dl, ds, dls });
  return Math.sqrt(((4 * gm) / SPEED_OF_LIGHT ** 2) * (dls / (dl * ds)));
}

/**
 * The deflection of light passing a mass at a distance b, rad: 4 GM / (c^2 b).
 * @param {number} gm m^3/s^2
 * @param {number} b m
 */
export function grazingDeflection(gm, b) {
  assertPositive({ gm, b });
  return (4 * gm) / (SPEED_OF_LIGHT ** 2 * b);
}

/**
 * The two images of a point at the angle beta from the lens, along the line through both: the
 * solutions of beta = theta - thetaE^2 / theta. `upper` lies on the positive side of the lens
 * and `lower` on the negative side, whichever side the source is on.
 * @param {number} beta
 * @param {number} thetaE
 */
export function imageAngles(beta, thetaE) {
  const root = Math.hypot(beta, 2 * thetaE);
  return { upper: (beta + root) / 2, lower: (beta - root) / 2 };
}

/**
 * The brightening of a point source at u Einstein radii from the lens.
 * @param {number} u Not zero: a point exactly behind the lens would be brightened without limit.
 */
export function pointMagnification(u) {
  const a = Math.abs(u);
  assertPositive({ u: a });
  const total = (a * a + 2) / (a * Math.sqrt(a * a + 4));
  return { total, major: (total + 1) / 2, minor: (total - 1) / 2 };
}

/**
 * The two images of the point (x, y) of the sky behind the lens, which must not be the lens.
 * @param {number} x
 * @param {number} y
 * @param {number} thetaE
 */
function mapPoint(x, y, thetaE) {
  const r = Math.hypot(x, y);
  const { upper, lower } = imageAngles(r, thetaE);
  return {
    upper: { x: (x / r) * upper, y: (y / r) * upper },
    lower: { x: (x / r) * lower, y: (y / r) * lower },
  };
}

const apart = (/** @type {Point} */ a, /** @type {Point} */ b) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * The images of a round source: its outline mapped through the lens equation. The source is
 * centred at the angle beta above the lens (the y axis); x runs across.
 *
 * Beside the lens the two outlines are two closed curves around two images, `upper` above the
 * lens and `lower` below it, whichever side the source is on. Where the source covers the lens
 * (`ring`), `upper` is the outer edge of one ring and `lower` its inner edge.
 * The points are closer together where the images move fast.
 * @param {{ beta: number, radius: number, thetaE: number }} source All in one unit of angle.
 * @returns {{ upper: Point[], lower: Point[], ring: boolean }}
 */
export function imageOutlines({ beta, radius, thetaE }) {
  assertPositive({ radius, thetaE });
  if (!Number.isFinite(beta)) throw new RangeError(`beta must be finite, got ${beta}`);
  // The point of the lens itself has no direction: an edge through it is moved off by a hair.
  let r = radius;
  if (Math.abs(Math.abs(beta) - radius) < CLEARANCE * thetaE) {
    r = Math.abs(beta) + CLEARANCE * thetaE;
  }
  const at = (/** @type {number} */ angle) =>
    mapPoint(r * Math.cos(angle), beta + r * Math.sin(angle), thetaE);
  /** @type {Point[]} */
  const upper = [];
  /** @type {Point[]} */
  const lower = [];
  /**
   * Adds the points after `from` up to and including `to`.
   * @param {number} from
   * @param {ReturnType<typeof at>} first
   * @param {number} to
   * @param {ReturnType<typeof at>} last
   * @param {number} depth
   */
  const span = (from, first, to, last, depth) => {
    const gap = Math.max(apart(first.upper, last.upper), apart(first.lower, last.lower));
    if (gap > MAX_STEP * thetaE && depth < MAX_DEPTH) {
      const middle = (from + to) / 2;
      const between = at(middle);
      span(from, first, middle, between, depth + 1);
      span(middle, between, to, last, depth + 1);
      return;
    }
    upper.push(last.upper);
    lower.push(last.lower);
  };
  // The samples straddle the direction towards the lens, where the images move fastest.
  const turn = (/** @type {number} */ i) =>
    ((i + 0.5) / OUTLINE_POINTS) * 2 * Math.PI - Math.PI / 2;
  for (let i = 0; i < OUTLINE_POINTS; i++) {
    span(turn(i), at(turn(i)), turn(i + 1), at(turn(i + 1)), 0);
  }
  const ring = Math.abs(beta) < r;
  // The outer image is on the side of the source: under the lens when the source is.
  return !ring && beta < 0 ? { upper: lower, lower: upper, ring } : { upper, lower, ring };
}

/** The area inside a closed line, positive whichever way it runs. */
function area(/** @type {Point[]} */ line) {
  let twice = 0;
  line.forEach((p, i) => {
    const q = line[(i + 1) % line.length];
    twice += p.x * q.y - q.x * p.y;
  });
  return Math.abs(twice) / 2;
}

/**
 * How many times brighter a round source of even surface brightness is seen: the area of its
 * images over its own area, since a lens keeps surface brightness.
 * @param {Parameters<typeof imageOutlines>[0]} source
 */
export function sourceBrightening(source) {
  const { upper, lower, ring } = imageOutlines(source);
  const images = ring ? area(upper) - area(lower) : area(upper) + area(lower);
  return images / (Math.PI * source.radius ** 2);
}
