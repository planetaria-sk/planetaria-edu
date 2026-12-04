/**
 * Jupiter and its four large moons as seen from the centre of the Earth.
 * See docs/models/jupiter-moons.md.
 *
 * Each moon goes at a constant rate round a circle in the plane of its own equator. The Earth
 * and Jupiter come from the platform's planetary model (from the long-range elements for 1610).
 * The moons are taken where they were when the light now arriving left Jupiter. Shadows and
 * eclipses are not computed.
 *
 * Offsets are in equatorial radii of Jupiter: `east` along Jupiter's equator, positive towards
 * the east of the sky; `north` along the projection of Jupiter's axis; `towards` along the line
 * of sight, positive towards the Earth.
 */

import { SECONDS_PER_DAY, SPEED_OF_LIGHT, DAYS_PER_JULIAN_CENTURY } from './constants.js';
import { positionAt } from './planets.js';
import { longRangePositionAt } from './planets-long-range.js';

const RAD = Math.PI / 180;
/** Before this time (1800-01-01 00:00) the planets come from the long-range elements. */
const TABLE_ONE_FROM = -6311390400;
/** Obliquity of the ecliptic at J2000, from the same JPL page as the planetary elements. */
const OBLIQUITY = 23.43928 * RAD;
const LIGHT_ITERATIONS = 4;

/**
 * Radii of Jupiter, m, at the 1 bar level. NASA Jupiter Fact Sheet,
 * https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html, opened 2026-12-04.
 */
export const JUPITER_EQUATORIAL_RADIUS = 71492e3;
export const JUPITER_POLAR_RADIUS = 66854e3;

export const MOONS = /** @type {const} */ (['io', 'europa', 'ganymede', 'callisto']);
/** @typedef {(typeof MOONS)[number]} Moon */

/**
 * Jupiter's north pole: right ascension and declination at J2000 and their rates per Julian
 * century, degrees (ICRF). IAU Working Group on Cartographic Coordinates and Rotational
 * Elements, as tabulated in the NAIF kernel pck00011.tpc,
 * https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc, opened 2026-12-04.
 */
const JUPITER_POLE = {
  rightAscension: [268.056595, -0.006499],
  declination: [64.495303, 0.002413],
};

/**
 * - orbit radius: JPL, "Planetary Satellite Mean Elements", https://ssd.jpl.nasa.gov/sats/elem/,
 *   and the NASA Jovian Satellite Fact Sheet, opened 2026-12-04;
 * - rate: the rotation rate of the moon, degrees per day (pck00011.tpc). Each moon keeps one
 *   face to Jupiter, so it turns once in one revolution;
 * - longitude: the mean longitude at J2000.0 in the plane of the moon's equator, degrees from
 *   the ascending node of that equator on the equator of the ICRF. It is the mean over
 *   2000-02-01 to 2001-02-01 of the longitude of the moon in JPL Horizons (JUP365, vectors from
 *   the centre of Jupiter every 5 hours, opened 2026-12-04), reduced to J2000.0 with the rate;
 * - pole: the moon's north pole, as for Jupiter (pck00011.tpc; periodic terms left out).
 */
const TABLE = {
  io: { radius: 421800, rate: 203.4889538, longitude: 19.95, pole: [268.05, -0.009, 64.5, 0.003] },
  europa: {
    radius: 671100,
    rate: 101.3747235,
    longitude: 214.5,
    pole: [268.08, -0.009, 64.51, 0.003],
  },
  ganymede: {
    radius: 1070400,
    rate: 50.3176081,
    longitude: 221.64,
    pole: [268.2, -0.009, 64.57, 0.003],
  },
  callisto: {
    radius: 1882700,
    rate: 21.5710715,
    longitude: 80.35,
    pole: [268.72, -0.009, 64.83, 0.003],
  },
};

/** Orbit radius (m) and mean motion (rad/s) of each moon. */
export const MOON_DATA = Object.freeze(
  /** @type {Record<Moon, { orbitRadius: number, meanMotion: number }>} */ (
    Object.fromEntries(
      MOONS.map((key) => [
        key,
        {
          orbitRadius: TABLE[key].radius * 1000,
          meanMotion: (TABLE[key].rate * RAD) / SECONDS_PER_DAY,
        },
      ]),
    )
  ),
);

/** @typedef {number[]} Vector */

/** @param {Vector} a @param {Vector} b */
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** @param {Vector} a @param {Vector} b */
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
/** @param {Vector} a @param {number} factor */
const scale = (a, factor) => a.map((x) => x * factor);
/** @param {Vector} a @param {Vector} b */
const subtract = (a, b) => a.map((x, i) => x - b[i]);
/** @param {Vector} a */
const unit = (a) => scale(a, 1 / Math.hypot(...a));
/** The part of a vector at right angles to a unit vector. */
const across = (/** @type {Vector} */ a, /** @type {Vector} */ axis) =>
  subtract(a, scale(axis, dot(a, axis)));

/** From ecliptic to equatorial coordinates of J2000. */
const toEquatorial = (/** @type {Vector} */ [x, y, z]) => [
  x,
  Math.cos(OBLIQUITY) * y - Math.sin(OBLIQUITY) * z,
  Math.sin(OBLIQUITY) * y + Math.cos(OBLIQUITY) * z,
];

/** @param {number} rightAscension degrees @param {number} declination degrees */
const direction = (rightAscension, declination) => [
  Math.cos(declination * RAD) * Math.cos(rightAscension * RAD),
  Math.cos(declination * RAD) * Math.sin(rightAscension * RAD),
  Math.sin(declination * RAD),
];

/** @param {'earth' | 'jupiter'} planet @param {number} time */
const planetAt = (planet, time) =>
  time < TABLE_ONE_FROM ? longRangePositionAt(planet, time) : positionAt(planet, time);

/**
 * The direction from Jupiter to a moon, in equatorial coordinates.
 * @param {Moon} key
 * @param {number} time
 */
function moonDirection(key, time) {
  const { rate, longitude, pole } = TABLE[key];
  const days = time / SECONDS_PER_DAY;
  const centuries = days / DAYS_PER_JULIAN_CENTURY;
  const [ra, raRate, dec, decRate] = pole;
  const axis = direction(ra + raRate * centuries, dec + decRate * centuries);
  const node = unit(cross([0, 0, 1], axis));
  const ahead = cross(axis, node);
  const angle = (longitude + rate * days) * RAD;
  return node.map((x, i) => x * Math.cos(angle) + ahead[i] * Math.sin(angle));
}

/** @typedef {'front' | 'behind' | null} Hidden */

/**
 * Whether a moon cannot be seen apart from Jupiter: inside the flattened disc, in front of the
 * planet or behind it.
 * @param {{ east: number, north: number, towards: number }} offset Radii of Jupiter.
 * @returns {Hidden}
 */
export function hiddenBy({ east, north, towards }) {
  const flat = (north * JUPITER_EQUATORIAL_RADIUS) / JUPITER_POLAR_RADIUS;
  if (east * east + flat * flat >= 1) return null;
  return towards > 0 ? 'front' : 'behind';
}

/**
 * @param {number} time Simulation time, s from J2000.0: when the light reaches the Earth.
 * @returns {{ time: number, distance: number, lightTime: number, moons: {
 *   key: Moon, east: number, north: number, towards: number, hidden: Hidden,
 *   orbitRadius: number, above: { east: number, towards: number } }[] }} Distance in metres
 *   and light time in seconds; the offsets and the orbit radius in radii of Jupiter. `above`
 *   is the place of the moon seen from the north of Jupiter's equator.
 */
export function jupiterSystemAt(time) {
  if (!Number.isFinite(time)) throw new RangeError(`time must be finite, got ${time}`);
  const earth = planetAt('earth', time);
  let lightTime = 0;
  let line = subtract(planetAt('jupiter', time), earth);
  for (let i = 0; i < LIGHT_ITERATIONS; i++) {
    lightTime = Math.hypot(...line) / SPEED_OF_LIGHT;
    line = subtract(planetAt('jupiter', time - lightTime), earth);
  }
  const emitted = time - lightTime;
  const centuries = emitted / SECONDS_PER_DAY / DAYS_PER_JULIAN_CENTURY;
  const [ra, raRate] = JUPITER_POLE.rightAscension;
  const [dec, decRate] = JUPITER_POLE.declination;
  const axis = direction(ra + raRate * centuries, dec + decRate * centuries);
  const sight = unit(toEquatorial(line));
  const towardsEarth = scale(sight, -1);
  const northOnSky = unit(across(axis, sight));
  // At right angles to the axis and to the line of sight: along the equator as it appears.
  // Jupiter's north pole always lies on the northern side of the sky, so this points east.
  const eastward = unit(cross(northOnSky, sight));
  const earthInEquator = unit(across(towardsEarth, axis));

  const moons = MOONS.map((key) => {
    const orbitRadius = MOON_DATA[key].orbitRadius / JUPITER_EQUATORIAL_RADIUS;
    const place = scale(moonDirection(key, emitted), orbitRadius);
    const offset = {
      east: dot(place, eastward),
      north: dot(place, northOnSky),
      towards: dot(place, towardsEarth),
    };
    return {
      key,
      ...offset,
      hidden: hiddenBy(offset),
      orbitRadius,
      above: { east: dot(place, eastward), towards: dot(place, earthInEquator) },
    };
  });
  return { time, distance: lightTime * SPEED_OF_LIGHT, lightTime, moons };
}
