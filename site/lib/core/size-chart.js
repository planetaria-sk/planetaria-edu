/**
 * The comparison of sizes of SIM-014.13: Venus in five states, the five outer planets at their
 * largest and smallest, the close pairs of epsilon Lyrae, the parallax of Proxima against Neptune,
 * and the coin. Every figure is a published value or is computed from published sizes and
 * distances (sources in sky-catalogue.js and docs/models/sky-angles.md). Plain data, in radians
 * and metres; the drawing and the words are made elsewhere.
 */
import {
  ARCSECOND,
  DEGREE,
  MILLIARCSECOND,
  angleOfObject,
  distanceForAngle,
} from '../physics/angles.js';
import { ASTRONOMICAL_UNIT } from '../physics/constants.js';
import {
  COIN_DIAMETER,
  PLANETS,
  PROXIMA,
  SATURN_RINGS,
  WDS_LYRAE,
} from '../physics/sky-catalogue.js';

/** How much larger the detail of the parallax is drawn than the chart: stated on the page. */
export const ENLARGEMENT = 20;
/** The tilt of Saturn's rings in the drawing: an illustration, not a date. */
export const SATURN_TILT = 12 * DEGREE;
/** The Sun-Venus-Earth angle of the five states, from the far side of the Sun towards the Earth. */
const VENUS_PHASE_ANGLES = [0, 60, 90, 120, 155].map((d) => d * DEGREE);

/**
 * Venus for one Sun-Venus-Earth angle `i`: the distance from the triangle with the orbit radii (law
 * of cosines), the lit fraction (1 + cos i) / 2 and the apparent diameter from the radius of
 * Venus. Circular orbits: the published extremes differ by a few per cent.
 * @param {number} phaseAngle rad
 */
export function venusState(phaseAngle) {
  const a = PLANETS.venus.orbit;
  const e = ASTRONOMICAL_UNIT;
  const distance = a * Math.cos(phaseAngle) + Math.sqrt(e * e - (a * Math.sin(phaseAngle)) ** 2);
  return {
    phaseAngle,
    distance,
    lit: (1 + Math.cos(phaseAngle)) / 2,
    diameter: angleOfObject(2 * PLANETS.venus.radius, distance),
  };
}

/** The distances at which the coin spans one arcsecond and one milliarcsecond, m. */
export function coinDistances() {
  return {
    diameter: COIN_DIAMETER,
    arcsecond: distanceForAngle(COIN_DIAMETER, ARCSECOND),
    milliarcsecond: distanceForAngle(COIN_DIAMETER, MILLIARCSECOND),
  };
}

export function sizeChart() {
  const venus = VENUS_PHASE_ANGLES.map(venusState);
  const planets = ['mars', 'jupiter', 'saturn', 'uranus', 'neptune'].map((id) => {
    const p = PLANETS[/** @type {'mars'} */ (id)];
    const largest = p.most * ARCSECOND;
    const smallest = p.least * ARCSECOND;
    return {
      id,
      largest,
      smallest,
      ...(id === 'saturn'
        ? {
            rings: SATURN_RINGS,
            tilt: SATURN_TILT,
            ringDiameter: {
              largest: largest * SATURN_RINGS.aOuter,
              smallest: smallest * SATURN_RINGS.aOuter,
            },
          }
        : {}),
    };
  });
  const lyrae = [WDS_LYRAE.ab, WDS_LYRAE.cd].map((v) => ({ angle: v * ARCSECOND }));
  const widths = [
    ...venus.map((v) => v.diameter),
    ...planets.flatMap((p) => [p.largest, p.smallest]),
    ...planets.flatMap((p) => (p.ringDiameter ? [p.ringDiameter.largest] : [])),
  ];
  return {
    venus,
    planets,
    lyrae,
    proxima: {
      parallax: PROXIMA.parallax * MILLIARCSECOND,
      neptune: PLANETS.neptune.most * ARCSECOND,
      enlargement: ENLARGEMENT,
    },
    coin: coinDistances(),
    bar: 20 * ARCSECOND,
    widest: Math.max(...widths),
  };
}
