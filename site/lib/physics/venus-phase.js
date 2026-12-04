/**
 * Venus in two idealised models, circular orbits in one plane, uniform motion: with the Sun in
 * the middle, and in the arrangement of Ptolemy, where Venus goes round a small circle whose
 * centre always lies between the Earth and the Sun. What the Earth sees of it in each: the
 * angle from the Sun, the lit part of the disc and the distance.
 *
 * SI units, angles counterclockwise, time from a superior conjunction. See
 * docs/models/circular-models.md.
 */

import {
  EARTH_ORBIT,
  VENUS_ORBIT,
  circularPosition,
  directionOf,
  heliocentric,
  separationAt,
} from './circular-models.js';
import { synodicPeriod } from './circular-retrograde.js';
import { wrapAngle } from './geocentric.js';

const TURN = 2 * Math.PI;
/** At time 0 Venus stands beyond the Sun: half a turn ahead of the Earth. */
const BEYOND = Math.PI;

/** @typedef {import('./circular-models.js').Pair} Pair */

export const VENUS_PAIR = Object.freeze({ earth: EARTH_ORBIT, planet: VENUS_ORBIT });
/**
 * The radius of the deferent of Venus as a share of the radius of the Sun's circle. The
 * arrangement does not fix it; this value is a choice (owner, 2026-12-04).
 */
export const PTOLEMY_SHARE = 0.5;

/**
 * The model with the Sun in the middle.
 * @param {Pair} pair
 * @param {number} time
 */
export function heliocentricInner(pair, time) {
  return {
    earth: heliocentric(pair, time).earth,
    planet: circularPosition(pair.planet, time, BEYOND),
  };
}

/**
 * The largest share of the Sun's circle that a deferent may have: with it the far side of the
 * epicycle would touch the Sun.
 * @param {Pair} pair
 */
export function largestDeferentShare({ earth, planet }) {
  return earth.radius / (earth.radius + planet.radius);
}

/**
 * Ptolemy's arrangement, the Earth in the middle. The centre of the epicycle goes round the
 * deferent with the Sun; Venus goes round the epicycle as it goes round the Sun in the other
 * model; the radius of the epicycle is to that of the deferent as the orbit of Venus to that of
 * the Earth.
 * @param {Pair} pair
 * @param {number} time
 * @param {number} [share] Of the deferent in the radius of the Sun's circle.
 */
export function ptolemaicInner(pair, time, share = PTOLEMY_SHARE) {
  const limit = largestDeferentShare(pair);
  if (!(share > 0 && share < limit)) {
    throw new RangeError(`the share of the deferent must lie in (0, ${limit}), got ${share}`);
  }
  const deferent = share * pair.earth.radius;
  const epicycle = deferent * (pair.planet.radius / pair.earth.radius);
  // Seen from the Earth, the Sun stands opposite to where the Earth stands seen from the Sun.
  const sun = circularPosition(pair.earth, time, Math.PI);
  const centre = circularPosition({ ...pair.earth, radius: deferent }, time, Math.PI);
  const spoke = circularPosition({ ...pair.planet, radius: epicycle }, time, BEYOND);
  return { sun, centre, planet: [centre[0] + spoke[0], centre[1] + spoke[1]], deferent, epicycle };
}

/**
 * @param {{ observer: number[], sun: number[], planet: number[] }} places
 * @returns {{ elongation: number, lit: number, distance: number }} The angle from the Sun to
 *   the planet, positive to the east (counterclockwise); the lit fraction of the disc; the
 *   distance, m.
 */
export function seenFrom({ observer, sun, planet }) {
  const phase = separationAt(planet, sun, observer);
  return {
    elongation: wrapAngle(directionOf(observer, planet) - directionOf(observer, sun)),
    lit: (1 + Math.cos(phase)) / 2,
    distance: Math.hypot(planet[0] - observer[0], planet[1] - observer[1]),
  };
}

/**
 * The two instants of the cycle at which a planet inside the Earth's orbit stands farthest from
 * the Sun on the sky: where the line of sight touches its orbit.
 * @param {Pair} pair
 * @returns {{ angle: number, first: number, second: number }} rad, and s from a superior
 *   conjunction.
 */
export function greatestElongation(pair) {
  const ratio = pair.planet.radius / pair.earth.radius;
  const synodic = synodicPeriod(pair.earth, pair.planet);
  const first = ((Math.PI - Math.acos(ratio)) / TURN) * synodic;
  return { angle: Math.asin(ratio), first, second: synodic - first };
}
