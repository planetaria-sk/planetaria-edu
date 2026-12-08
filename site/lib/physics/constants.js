/**
 * Physical constants and reference values, each with its source (docs/standards/scientific.md).
 * SI units. Sources were opened on 2026-12-02 unless a constant states its own date.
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

/**
 * Gravitational parameter of the Sun, m^3/s^2. JPL Solar System Dynamics, "Astrodynamic
 * Parameters" (the value of ephemeris DE440), https://ssd.jpl.nasa.gov/astro_par.html,
 * opened 2026-12-03.
 */
export const SUN_GM = Number('1.32712440041279419e20'); // the cited digits

/**
 * Mean distances (semi-major axes) of the Earth and Mars, m, for idealised cases on circles
 * only. NASA planetary fact sheets, opened 2026-12-03:
 * https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html and .../marsfact.html
 */
export const MEAN_ORBIT_RADIUS = Object.freeze({ earth: 149.598e9, mars: 227.956e9 });

/**
 * Mean distance (semi-major axis) of Venus, m, for the idealised circular models only. NASA
 * Venus Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/venusfact.html, opened
 * 2026-12-04.
 */
export const VENUS_MEAN_ORBIT_RADIUS = 108.21e9;

/**
 * Sidereal orbit periods, s, for the idealised circular models only: 365.256, 224.701 and
 * 686.980 days. NASA planetary fact sheets, opened 2026-12-04:
 * https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html, .../venusfact.html and
 * .../marsfact.html
 */
export const SIDEREAL_PERIOD = Object.freeze({
  earth: 365.256 * SECONDS_PER_DAY,
  venus: 224.701 * SECONDS_PER_DAY,
  mars: 686.98 * SECONDS_PER_DAY,
});

/**
 * Nominal equatorial radii of the Earth and Jupiter, m, the units in which radii of exoplanets
 * are published. IAU 2015 Resolution B3, https://arxiv.org/abs/1510.07674, opened 2026-12-05.
 */
export const NOMINAL_EARTH_EQUATORIAL_RADIUS = 6.3781e6;
export const NOMINAL_JUPITER_EQUATORIAL_RADIUS = 7.1492e7;

/**
 * Gravitational parameter of the Earth alone, without the Moon, m^3/s^2: 398600.435507 km^3/s^2.
 * JPL Solar System Dynamics, "Astrodynamic Parameters" (planetary masses of ephemeris DE440),
 * https://ssd.jpl.nasa.gov/astro_par.html, opened 2026-12-04.
 */
export const EARTH_GM = 3.98600435507e14;

/**
 * Volumetric mean radius of the Earth, m: 6371.000 km. NASA Earth Fact Sheet,
 * https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html, opened 2026-12-04.
 */
export const EARTH_MEAN_RADIUS = 6371000;

/**
 * Speed of sound at sea level in the standard atmosphere, m/s. U.S. Standard Atmosphere, 1976
 * (NOAA, NASA, USAF; NASA-TM-X-74335), Table III, p. 100, altitude 0 m: 340.29 m/s.
 * https://ntrs.nasa.gov/citations/19770009539, opened 2026-12-04.
 */
export const SEA_LEVEL_SPEED_OF_SOUND = 340.29;

/**
 * Parsec, m: exactly 648000/pi au. IAU 2015 Resolution B2, note 4, arXiv:1510.06262, opened
 * 2026-12-04.
 */
export const PARSEC = (ASTRONOMICAL_UNIT * 648000) / Math.PI;

/** The light year, m: the distance light travels in one Julian year of 365.25 days (IAU). */
export const LIGHT_YEAR = SPEED_OF_LIGHT * 365.25 * 86400;

/**
 * The Stefan-Boltzmann constant, W / (m^2 K^4): 5.670 374 419... x 10^-8, exact (CODATA 2022,
 * https://physics.nist.gov/cgi-bin/cuu/Value?sigma).
 */
export const STEFAN_BOLTZMANN = 5.670374419e-8;

/**
 * The Newtonian constant of gravitation, m^3 / (kg s^2): 6.674 30(15) x 10^-11 (CODATA 2022,
 * https://physics.nist.gov/cgi-bin/cuu/Value?bg).
 */
export const NEWTON_G = 6.6743e-11;
