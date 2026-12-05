/**
 * The systems the page on transits offers, with the source of every value. Metres, seconds,
 * radians. See docs/models/planetary-transits.md.
 *
 * Solar System: NASA planetary fact sheets, https://nssdc.gsfc.nasa.gov/planetary/factsheet/
 * (earthfact, marsfact, neptunefact, saturnfact, jupiterfact, moonfact): volumetric mean radius,
 * semimajor axis and sidereal period; Saturnian Rings Fact Sheet (satringfact): edges of the
 * rings. All opened 2026-12-05.
 *
 * Exoplanets: NASA Exoplanet Archive, table of published parameter sets,
 * https://exoplanetarchive.ipac.caltech.edu/ , opened 2026-12-05; one published set for each.
 */

import {
  ASTRONOMICAL_UNIT,
  EARTH_MEAN_RADIUS,
  MEAN_ORBIT_RADIUS,
  NOMINAL_EARTH_EQUATORIAL_RADIUS as EARTH_RADIUS_UNIT,
  NOMINAL_JUPITER_EQUATORIAL_RADIUS as JUPITER_RADIUS_UNIT,
  SECONDS_PER_DAY,
  SIDEREAL_PERIOD,
  SOLAR_RADIUS,
} from './constants.js';

const KM = 1000;
const DEGREE = Math.PI / 180;

/**
 * @param {number} radius km
 * @param {number} distance millions of km
 * @param {number} period days
 */
const solarPlanet = (radius, distance, period) => ({
  star: Object.freeze({ radius: SOLAR_RADIUS }),
  planet: Object.freeze({ radius: radius * KM }),
  orbit: Object.freeze({ semiMajorAxis: distance * 1e6 * KM, period: period * SECONDS_PER_DAY }),
});

/**
 * The Earth and Mars: distance and period as the constants already hold them.
 * @param {number} radius km
 * @param {'earth' | 'mars'} name
 */
const knownPlanet = (radius, name) => ({
  star: Object.freeze({ radius: SOLAR_RADIUS }),
  planet: Object.freeze({ radius: radius * KM }),
  orbit: Object.freeze({
    semiMajorAxis: MEAN_ORBIT_RADIUS[name],
    period: SIDEREAL_PERIOD[name],
  }),
});

const MARS = knownPlanet(3389.5, 'mars');
const EARTH = knownPlanet(EARTH_MEAN_RADIUS / KM, 'earth');
const NEPTUNE = solarPlanet(24622, 4514.953, 60189.018);
const SATURN = solarPlanet(58232, 1432.041, 10755.699);
const JUPITER = solarPlanet(69911, 778.479, 4332.589);

/** The Moon: volumetric mean radius and mean distance from the Earth, km (moonfact). */
const MOON_RADIUS = 1737.4 * KM;
const MOON_DISTANCE = 384400 * KM;

/**
 * Saturn's rings C, B, the Cassini division and A. The edges are those of the fact sheet. The
 * opacities (the share of light a band stops) and the opening of the rings are CHOSEN values for
 * this page, not measurements.
 * @param {number} inner km
 * @param {number} outer km
 * @param {number} opacity
 */
const band = (inner, outer, opacity) =>
  Object.freeze({ inner: inner * KM, outer: outer * KM, opacity });

const SATURN_RING = Object.freeze({
  tilt: 26.7 * DEGREE,
  bands: Object.freeze([
    band(74658, 91975, 0.15),
    band(91975, 117507, 0.8),
    band(117507, 122340, 0.05),
    band(122340, 136780, 0.5),
  ]),
});

/**
 * A planet of another star: radius of the planet and of the star, distance and period of one
 * published set.
 * @param {number} planet m
 * @param {number} star radii of the Sun
 * @param {number} distance au
 * @param {number} period days
 */
const exoplanet = (planet, star, distance, period) => ({
  star: Object.freeze({ radius: star * SOLAR_RADIUS }),
  planet: Object.freeze({ radius: planet }),
  orbit: Object.freeze({
    semiMajorAxis: distance * ASTRONOMICAL_UNIT,
    period: period * SECONDS_PER_DAY,
  }),
});

/** A model, not a real object: a Sun-like star and an orbit chosen as that of the Earth. */
const model = (/** @type {number} */ planet) => ({
  star: Object.freeze({ radius: SOLAR_RADIUS }),
  planet: Object.freeze({ radius: planet * SOLAR_RADIUS }),
  orbit: EARTH.orbit,
  illustrative: true,
});

export const SYSTEM_GROUPS = Object.freeze(['solar', 'real', 'exo', 'model']);

/**
 * @typedef {import('./transit.js').System & { id: string, group: string, illustrative?: boolean }}
 *   TransitSystem
 */

/** @type {readonly Readonly<TransitSystem>[]} */
export const SYSTEMS = Object.freeze(
  [
    { id: 'mars', group: 'solar', ...MARS },
    { id: 'earth', group: 'solar', ...EARTH },
    { id: 'neptune', group: 'solar', ...NEPTUNE },
    { id: 'saturn', group: 'solar', ...SATURN, ring: SATURN_RING },
    { id: 'jupiter', group: 'solar', ...JUPITER },
    // The Moon is placed behind the Earth along its path, at its mean distance: a chosen moment.
    {
      id: 'earth-moon',
      group: 'real',
      ...EARTH,
      moon: Object.freeze({ radius: MOON_RADIUS, offset: -MOON_DISTANCE }),
    },
    { id: 'saturn-rings', group: 'real', ...SATURN, ring: SATURN_RING },
    // Torres, Winn and Holman 2008, ApJ 677, 1324: Rp 1.359 R_J, Rs 1.155 R_Sun.
    {
      id: 'hd-209458-b',
      group: 'exo',
      ...exoplanet(1.359 * JUPITER_RADIUS_UNIT, 1.155, 0.04707, 3.524746),
    },
    // Mahajan et al. 2024, ApJ 963, L37: Rp 2.733 R_E, Rs 0.2162 R_Sun.
    {
      id: 'gj-1214-b',
      group: 'exo',
      ...exoplanet(2.733 * EARTH_RADIUS_UNIT, 0.2162, 0.01505, 1.580404531),
    },
    // Essack et al. 2023, AJ 165, 47: Rp 1.791 R_E, Rs 0.581 R_Sun.
    {
      id: 'toi-1075-b',
      group: 'exo',
      ...exoplanet(1.791 * EARTH_RADIUS_UNIT, 0.581, 0.01159, 0.6047328),
    },
    // Sizes chosen so that the marks of the moon and of the ring are easy to see.
    {
      id: 'model-moon',
      group: 'model',
      ...model(0.09),
      moon: Object.freeze({ radius: 0.065 * SOLAR_RADIUS, offset: -0.55 * SOLAR_RADIUS }),
    },
    {
      id: 'model-ring',
      group: 'model',
      ...model(0.07),
      ring: Object.freeze({
        tilt: 30 * DEGREE,
        bands: Object.freeze([
          Object.freeze({
            inner: 0.13 * SOLAR_RADIUS,
            outer: 0.25 * SOLAR_RADIUS,
            opacity: 0.6,
          }),
        ]),
      }),
    },
  ].map((system) => Object.freeze(system)),
);

/** @param {string} id */
export function systemById(id) {
  const system = SYSTEMS.find((s) => s.id === id);
  if (!system) throw new RangeError(`unknown system "${id}"`);
  return system;
}
