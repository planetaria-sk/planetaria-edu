/**
 * The grids drawn on the dome of the page on angles (SIM-014.2): circles of equal altitude and
 * lines of equal azimuth, and circles of equal declination and lines of equal right ascension of
 * a place and time. Both only on the half of the sky in front of the observer, and above the
 * horizon. Pure: lists of directions, which the picture projects.
 */
import { DEGREE } from './angles.js';
import { horizontalAt } from './sky-position.js';

/** @typedef {import('./dome.js').Horizontal} Horizontal */

const STEP = 3 * DEGREE;
const TURN = 2 * Math.PI;

/**
 * @param {number} facing The azimuth the observer faces, rad.
 * @param {{ altitudes?: number[], azimuthStep?: number }} [options] Degrees.
 */
export function horizonGrid(facing, { altitudes = [15, 30, 45, 60, 75], azimuthStep = 30 } = {}) {
  const from = facing - Math.PI / 2;
  const across = Math.round(180 / 3);
  return {
    altitudes: altitudes.map((degrees) => ({
      altitude: degrees * DEGREE,
      points: Array.from({ length: across + 1 }, (_, i) => ({
        azimuth: from + i * STEP,
        altitude: degrees * DEGREE,
      })),
    })),
    azimuths: Array.from({ length: Math.round(180 / azimuthStep) + 1 }, (_, i) => {
      const azimuth = from + i * azimuthStep * DEGREE;
      return {
        azimuth,
        points: Array.from({ length: 31 }, (_, k) => ({ azimuth, altitude: k * STEP })),
      };
    }),
  };
}

/**
 * Splits a curve of directions into the runs that are above the horizon and in front.
 * @param {Horizontal[]} curve @param {number} facing @returns {Horizontal[][]}
 */
function visibleRuns(curve, facing) {
  /** @type {Horizontal[][]} */
  const runs = [];
  /** @type {Horizontal[]} */
  let run = [];
  for (const p of curve) {
    const shown = p.altitude >= 0 && Math.cos(p.azimuth - facing) >= 0;
    if (shown) run.push(p);
    else if (run.length) {
      runs.push(run);
      run = [];
    }
  }
  if (run.length) runs.push(run);
  return runs.filter((r) => r.length > 1);
}

/**
 * Circles of declination every 15 degrees and lines of right ascension every 2 hours, of the
 * date, seen from a place.
 * @param {{ latitude: number, longitude: number, time: number, facing: number }} where
 * @returns {{ kind: 'dec' | 'ra', value: number, points: Horizontal[] }[]}
 */
export function equatorialGrid({ latitude, longitude, time, facing }) {
  const at = (/** @type {number} */ ra, /** @type {number} */ dec) =>
    horizontalAt(latitude, longitude, { ra, dec }, time);
  /** @type {{ kind: 'dec' | 'ra', value: number, points: Horizontal[] }[]} */
  const lines = [];
  for (let degrees = -75; degrees <= 75; degrees += 15) {
    const dec = degrees * DEGREE;
    const curve = Array.from({ length: Math.round(TURN / STEP) + 1 }, (_, i) => at(i * STEP, dec));
    for (const points of visibleRuns(curve, facing))
      lines.push({ kind: 'dec', value: dec, points });
  }
  for (let hours = 0; hours < 24; hours += 2) {
    const ra = hours * 15 * DEGREE;
    const curve = Array.from({ length: 61 }, (_, i) => at(ra, (-90 + i * 3) * DEGREE));
    for (const points of visibleRuns(curve, facing)) lines.push({ kind: 'ra', value: ra, points });
  }
  return lines;
}
