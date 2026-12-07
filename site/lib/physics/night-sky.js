/**
 * The night sky of the page on angles (SIM-014, part 2): the place of a catalogue star over the
 * horizon at a time, a group of stars shown at another place of the sky for the page, and how far
 * a line leans from the vertical. Pure functions.
 */
import { cross, positionAngle, vectorOf } from './directions.js';
import { atEpoch } from './star-catalogue.js';
import { horizontalAt, precessed } from './sky-position.js';

/** @typedef {import('./dome.js').Horizontal} Horizontal */
/** @typedef {import('./directions.js').Vector} Vector */

const SECONDS_PER_YEAR = 365.25 * 86400;

/**
 * The azimuth and altitude of a catalogue star: its proper motion since the epoch of the
 * catalogue (J2000.0), the precession to the date, then the place of the observer.
 * @param {{ ra: number, dec: number, pmRa: number, pmDec: number }} star
 * @param {number} time Seconds from J2000. @param {{ latitude: number, longitude: number }} site
 * @returns {Horizontal}
 */
export function starHorizontal(star, time, site) {
  const moved = atEpoch(/** @type {any} */ (star), time / SECONDS_PER_YEAR);
  return horizontalAt(site.latitude, site.longitude, precessed(moved, time), time);
}

/** @param {Vector} v @returns {Horizontal} */
export const horizontalOf = (v) => ({
  azimuth: Math.atan2(v[0], v[1]),
  altitude: Math.asin(Math.max(-1, Math.min(1, v[2] / Math.hypot(...v)))),
});

/**
 * Shows a group of stars round another centre: each star keeps its position angle from the
 * celestial north round the centre, and its distance from the centre is multiplied by `scale`.
 * The shapes and sizes are real, the place and the multiple (SIM-014.10) are the page's.
 * @param {{ centre: Horizontal, stars: Horizontal[], to: Horizontal, scale: number, pole: Vector }} group
 *   `pole` is the direction of the celestial pole in the same frame.
 * @returns {Horizontal[]}
 */
export function placeGroup({ centre, stars, to, scale, pole }) {
  const from = vectorOf(centre);
  const target = vectorOf(to);
  const along = pole[0] * target[0] + pole[1] * target[1] + pole[2] * target[2];
  const north = pole.map((v, i) => v - along * target[i]);
  const east = cross(pole, target);
  const nl = Math.hypot(...north);
  const el = Math.hypot(...east);
  return stars.map((star) => {
    const v = vectorOf(star);
    const distance =
      Math.atan2(Math.hypot(...cross(from, v)), from[0] * v[0] + from[1] * v[1] + from[2] * v[2]) *
      scale;
    const angle = positionAngle(from, v, pole);
    const way = north.map((n, i) => (n / nl) * Math.cos(angle) + (east[i] / el) * Math.sin(angle));
    return horizontalOf(target.map((t, i) => t * Math.cos(distance) + way[i] * Math.sin(distance)));
  });
}

/**
 * The angle at which a line from one direction to another leans from the vertical, rad, from -pi
 * to pi: 0 for a line straight up, positive for one leaning to the east (the right, when the
 * observer faces north).
 * @param {Horizontal} from @param {Horizontal} to
 */
export function zenithAngleOf(from, to) {
  const angle = positionAngle(vectorOf(from), vectorOf(to), [0, 0, 1]);
  return angle > Math.PI ? 2 * Math.PI - angle : -angle;
}
