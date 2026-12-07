/**
 * SIM-022, the cosmic distance ladder: which rungs reach a distance, the chain beneath a rung,
 * the band two rungs share, the accumulated uncertainty and the scaling of the rate of
 * expansion. Pure functions. See docs/models/cosmic-distance-ladder.md.
 *
 * The rungs and their ranges are in ladder-data.js, which imports `percentOfMagnitudes` from here
 * and is imported by this file: a cycle that works because that one is a function declaration.
 */
import { SPEED_OF_LIGHT } from './constants.js';
import { distanceFromMagnitudes } from './cepheid.js';
import { RUNGS, RUNG_IDS } from './ladder-data.js';

/** @param {string} id */
function rungOf(id) {
  const found = RUNGS.find((one) => one.id === id);
  if (!found) throw new RangeError(`unknown rung "${id}"`);
  return found;
}

/**
 * A distance within the bar of a rung, its edges included: the bar shows where the method is
 * used, which is no sharp limit.
 * @param {string} id @param {number} distance m
 */
export function reaches(id, distance) {
  const { from, to } = rungOf(id);
  return distance >= from && distance <= to;
}

/** @param {number} distance m @returns {string[]} The rungs that reach it, from the bottom. */
export const rungsReaching = (distance) => RUNG_IDS.filter((id) => reaches(id, distance));

/** @param {number} distance m @returns {string | null} The highest rung that reaches it. */
export const topRung = (distance) => rungsReaching(distance).at(-1) ?? null;

/** @param {string} id @returns {string[]} The rung and every rung below it, from the bottom. */
export function chainTo(id) {
  rungOf(id);
  return RUNG_IDS.slice(0, RUNG_IDS.indexOf(id) + 1);
}

/**
 * The band that two neighbouring rungs share: the lower calibrates the upper there. Null where
 * they share none (radar and parallax: the link is the size of the orbit of the Earth).
 * @param {string} lower @param {string} upper
 */
export function bandBetween(lower, upper) {
  if (RUNG_IDS.indexOf(upper) - RUNG_IDS.indexOf(lower) !== 1) {
    throw new RangeError(`"${lower}" and "${upper}" are not neighbours, lower first`);
  }
  const from = Math.max(rungOf(lower).from, rungOf(upper).from);
  const to = Math.min(rungOf(lower).to, rungOf(upper).to);
  return from < to ? { from, to } : null;
}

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

/**
 * The rate of expansion that the ladder gives when all its distances are `scale` times greater:
 * H0 = v / d, so it falls as they grow.
 * @param {number} rate @param {number} scale
 */
export function rateScaled(rate, scale) {
  if (!(scale > 0)) throw new RangeError(`the scale of distances must be positive, got ${scale}`);
  return rate / scale;
}

/**
 * The rates for a scale of the distances uncertain by `percent`: from distances that much
 * greater to distances that much smaller.
 * @param {number} rate @param {number} percent
 */
export function rateRange(rate, percent) {
  const { share } = rangeOf(1, percent);
  return { low: rateScaled(rate, 1 + share), high: rateScaled(rate, 1 - share) };
}

/** The factor by which every distance would have to grow to bring one rate to another. */
export const scaleToMatch = (/** @type {number} */ rate, /** @type {number} */ other) =>
  rate / other;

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
