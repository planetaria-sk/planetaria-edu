/**
 * Calendar conversion of simulation time, in plain integer arithmetic.
 *
 * Simulation time is in seconds from J2000.0 (2000-01-01 12:00) on the ephemeris time scale
 * (TDB); days are 86 400 s. Dates are proleptic Gregorian. The difference between TDB and civil
 * time (UTC) is ignored: dates are shown to one day. See docs/models/kepler-orbits.md.
 */

import { SECONDS_PER_DAY as DAY } from '../physics/constants.js';

const HALF_DAY = DAY / 2; // J2000.0 is noon
const DAYS_1970_TO_2000 = 10957;
const DAYS_PER_ERA = 146097; // 400 years

/**
 * Days from 1970-01-01 to a date (H. Hinnant's civil-calendar algorithm, years from March).
 * @param {number} year
 * @param {number} month 1 to 12
 * @param {number} day
 */
function daysFromCivil(year, month, day) {
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const doy = Math.floor((153 * (month > 2 ? month - 3 : month + 9) + 2) / 5) + day - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * DAYS_PER_ERA + doe - 719468;
}

/**
 * @param {number} time Simulation time, s.
 * @returns {{ year: number, month: number, day: number }}
 */
export function dateOfTime(time) {
  if (!Number.isFinite(time)) throw new RangeError(`time must be finite, got ${time}`);
  const z = Math.floor((time + HALF_DAY) / DAY) + DAYS_1970_TO_2000 + 719468;
  const era = Math.floor(z / DAYS_PER_ERA);
  const doe = z - era * DAYS_PER_ERA;
  const yoe = Math.floor(
    (doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365,
  );
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp < 10 ? mp + 3 : mp - 9;
  return { year: yoe + era * 400 + (month <= 2 ? 1 : 0), month, day };
}

/**
 * @param {number} year
 * @param {number} month 1 to 12
 * @param {number} day
 * @returns {number} Simulation time at 00:00 of that date, s.
 */
export function timeOfDate(year, month, day) {
  return (daysFromCivil(year, month, day) - DAYS_1970_TO_2000) * DAY - HALF_DAY;
}
