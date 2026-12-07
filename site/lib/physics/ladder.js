/**
 * SIM-022, the cosmic distance ladder: the accumulated uncertainty, the range of a distance and
 * the arithmetic of the worked examples. Pure functions. See docs/models/cosmic-distance-ladder.md.
 *
 * The rungs and their ranges are in ladder-data.js, which imports `percentOfMagnitudes` from here.
 */
import { SPEED_OF_LIGHT } from './constants.js';
import { distanceFromMagnitudes } from './cepheid.js';

/**
 * The uncertainty accumulated at each rung: independent errors add in quadrature.
 * @param {number[]} percents Each rung's own, per cent, from the bottom.
 */
export function accumulate(percents) {
  let sum = 0;
  return percents.map((percent) => {
    if (!(percent >= 0) || !Number.isFinite(percent)) {
      throw new RangeError(`an uncertainty is a finite number from 0, got ${percent}`);
    }
    sum += percent * percent;
    return Math.sqrt(sum);
  });
}

/**
 * @param {number} distance
 * @param {number} percent
 */
export function rangeOf(distance, percent) {
  if (!(percent >= 0 && percent < 100)) {
    throw new RangeError(
      `an uncertainty of a distance is from 0 to under 100 per cent, got ${percent}`,
    );
  }
  const share = percent / 100;
  return { low: distance * (1 - share), high: distance * (1 + share), share };
}

/** @param {number} distance m @returns {number} The time a pulse needs there and back, s. */
export function roundTripTime(distance) {
  if (!(distance > 0)) throw new RangeError(`a distance is positive, got ${distance}`);
  return (2 * distance) / SPEED_OF_LIGHT;
}

/** @param {number} seconds The time there and back. @returns {number} m */
export function distanceFromRoundTrip(seconds) {
  if (!(seconds > 0)) throw new RangeError(`a time is positive, got ${seconds}`);
  return (seconds * SPEED_OF_LIGHT) / 2;
}

/**
 * The distance of a supernova from its standardised brightness and the peak magnitude: the
 * modulus of the page on Cepheids, called, not written again.
 * @param {number} apparent @param {number} absolute @returns {number} m
 */
export const distanceFromModulus = (apparent, absolute) =>
  distanceFromMagnitudes(apparent, absolute);

/** An error in magnitudes as a share of a distance, per cent: d = 10^(m/5), so ln(10) / 5 each. */
export function percentOfMagnitudes(/** @type {number} */ magnitudes) {
  return (100 * magnitudes * Math.LN10) / 5;
}

/** @param {number} z @returns {number} The speed of recession, m/s, for a small redshift. */
export function recessionSpeed(z) {
  if (!(z >= 0)) throw new RangeError(`a redshift is from 0, got ${z}`);
  return z * SPEED_OF_LIGHT;
}

/** The law of Hubble, d = v / H0. @param {number} z @param {number} h0 1/s @returns {number} m */
export function distanceFromRedshift(z, h0) {
  if (!(h0 > 0)) throw new RangeError(`the rate of expansion is positive, got ${h0}`);
  return recessionSpeed(z) / h0;
}
