/**
 * Sectors swept by the line from the Sun to a planet on an elliptical orbit, the speed along the
 * orbit and the period. Two bodies, the planet's mass neglected. SI units; positions are in the
 * orbital plane with the Sun at the origin and x towards perihelion.
 * See docs/models/kepler-second-law.md.
 */

import { SUN_GM } from './constants.js';
import { solveKepler } from './kepler.js';

const TURN = 2 * Math.PI;

/** Chords of the arc of a sector boundary, evenly spaced in eccentric anomaly. */
export const BOUNDARY_SEGMENTS = 720;

/**
 * @typedef {{ x: number, y: number }} Point
 * @typedef {{ semiMajorAxis: number, eccentricity: number }} Orbit
 * @typedef {{ from: number, to: number, area: number, points: Point[] }} Sector
 *   `from` and `to` are mean anomalies, rad; `points` runs from the focus along the arc, and the
 *   boundary closes back to the focus.
 */

/** @param {number} semiMajorAxis */
function assertAxis(semiMajorAxis) {
  if (!(Number.isFinite(semiMajorAxis) && semiMajorAxis > 0)) {
    throw new RangeError(`semi-major axis must be a positive finite number, got ${semiMajorAxis}`);
  }
}

/** @param {Orbit} orbit */
function assertOrbit({ semiMajorAxis, eccentricity }) {
  assertAxis(semiMajorAxis);
  if (!(eccentricity >= 0 && eccentricity < 1)) {
    throw new RangeError(`eccentricity must be in [0, 1), got ${eccentricity}`);
  }
}

/**
 * Period of an orbit around the Sun, T = 2 pi sqrt(a^3 / GM).
 * @param {number} semiMajorAxis m
 * @returns {number} s
 */
export function orbitalPeriod(semiMajorAxis) {
  assertAxis(semiMajorAxis);
  return TURN * Math.sqrt(semiMajorAxis ** 3 / SUN_GM);
}

/**
 * Speed at a mean anomaly, from the vis-viva equation v^2 = GM (2/r - 1/a).
 * @param {Orbit & { meanAnomaly: number }} orbit
 * @returns {number} m/s
 */
export function speedAt({ semiMajorAxis, eccentricity, meanAnomaly }) {
  assertOrbit({ semiMajorAxis, eccentricity });
  const E = solveKepler(meanAnomaly, eccentricity);
  const radius = semiMajorAxis * (1 - eccentricity * Math.cos(E));
  return Math.sqrt(SUN_GM * (2 / radius - 1 / semiMajorAxis));
}

/**
 * The sector swept from the focus while the mean anomaly goes from `from` to `to`, at most one
 * turn. The area is the analytic a b (to - from) / 2; the boundary is for drawing.
 * @param {Orbit & { from: number, to: number, segments?: number }} options
 * @returns {Sector}
 */
export function sweptSector({
  semiMajorAxis,
  eccentricity,
  from,
  to,
  segments = BOUNDARY_SEGMENTS,
}) {
  assertOrbit({ semiMajorAxis, eccentricity });
  if (!(Number.isFinite(from) && Number.isFinite(to) && to >= from && to - from <= TURN)) {
    throw new RangeError(`mean anomalies must be finite and at most one turn apart, ${from} ${to}`);
  }
  if (!(Number.isInteger(segments) && segments > 0)) {
    throw new RangeError(`segments must be a positive integer, got ${segments}`);
  }
  const semiMinorAxis = semiMajorAxis * Math.sqrt(1 - eccentricity * eccentricity);
  const start = solveKepler(from, eccentricity);
  const span = solveKepler(to, eccentricity) - start;
  const points = [{ x: 0, y: 0 }];
  for (let i = 0; i <= segments; i++) {
    const E = start + (span * i) / segments;
    points.push({
      x: semiMajorAxis * (Math.cos(E) - eccentricity),
      y: semiMinorAxis * Math.sin(E),
    });
  }
  return { from, to, area: (semiMajorAxis * semiMinorAxis * (to - from)) / 2, points };
}

/**
 * The two sectors swept in one length of time, centred on perihelion and on aphelion.
 * @param {Orbit & { fraction: number }} options `fraction` is the length of time as a fraction of
 *   the period, below one half so that the sectors do not overlap.
 * @returns {{ perihelion: Sector, aphelion: Sector }}
 */
export function equalTimePair({ semiMajorAxis, eccentricity, fraction }) {
  if (!(fraction > 0 && fraction < 0.5)) {
    throw new RangeError(`the fraction of the period must be in (0, 0.5), got ${fraction}`);
  }
  const half = Math.PI * fraction;
  const around = (/** @type {number} */ centre) =>
    sweptSector({ semiMajorAxis, eccentricity, from: centre - half, to: centre + half });
  return { perihelion: around(0), aphelion: around(Math.PI) };
}
