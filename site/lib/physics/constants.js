/**
 * Physical constants and reference values, each with its source (docs/standards/scientific.md).
 * SI units. All sources were opened on 2026-12-02.
 */

/** Speed of light in vacuum, m/s. Exact (SI). NIST CODATA, physics.nist.gov/cgi-bin/cuu/Value?c */
export const SPEED_OF_LIGHT = 299792458;

/** Astronomical unit, m. Exact. IAU 2012 Resolution B2, doi.org/10.1017/S1743921315005463 */
export const ASTRONOMICAL_UNIT = 149597870700;

/**
 * Nominal solar radius, m. IAU 2015 Resolution B3,
 * https://www.iau.org/common/Uploaded%20files/IAUGA2015-Resolution-B3-recommended-nominal-conversion.pdf
 */
export const SOLAR_RADIUS = 6.957e8;

/**
 * Sun-Earth-Mars angle below which the radio link counts as disrupted, rad. A planning
 * assumption that depends on the radio band, not a physical limit: McBrayer, Chai and Judd,
 * NASA Langley, NTRS 20220013418, p. 2. See docs/models/light-time.md.
 */
export const DISRUPTION_ANGLE = (2 * Math.PI) / 180;

/** Seconds in a day. */
export const SECONDS_PER_DAY = 86400;

/** Days in a Julian century. */
export const DAYS_PER_JULIAN_CENTURY = 36525;
