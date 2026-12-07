/**
 * Reference data of SIM-014, each with its source. SI units and radians. All sources were opened
 * on 2026-12-05.
 */
import { ARCMINUTE, ARCSECOND, DEGREE, MILLIARCSECOND } from './angles.js';
import { ASTRONOMICAL_UNIT, PARSEC, SOLAR_RADIUS } from './constants.js';

/**
 * @typedef {{ ra: number, dec: number, parallax: number, magnitude: number }} Star
 *   Direction in ICRS at the epoch J1991.25, rad; parallax in milliarcseconds; magnitude.
 */

/** @returns {Readonly<Star>} */
const star = (
  /** @type {number} */ ra,
  /** @type {number} */ dec,
  /** @type {number} */ parallax,
  /** @type {number} */ magnitude,
) => Object.freeze({ ra: ra * DEGREE, dec: dec * DEGREE, parallax, magnitude });

/**
 * Positions, parallaxes and magnitudes of the Hipparcos Catalogue (ESA 1997), VizieR I/239,
 * https://vizier.cfa.harvard.edu/viz-bin/VizieR?-source=I/239. Single entries from the main catalogue
 * (hip_main, Vmag), each with its HIP number; the components of the pairs from the component
 * solutions (h_dm_com, Hp magnitude, parallax of the solution).
 */
export const STARS = Object.freeze({
  dubhe: star(165.93265365, 61.75111888, 26.38, 1.81), // HIP 54061
  merak: star(165.4599615, 56.38234478, 41.07, 2.34), // HIP 53910
  phecda: star(178.45725536, 53.69473296, 38.99, 2.41), // HIP 58001
  megrez: star(183.85603795, 57.03259792, 40.05, 3.32), // HIP 59774
  alioth: star(193.5068041, 55.95984301, 40.3, 1.76), // HIP 62956
  mizar: star(200.98091604, 54.92541525, 41.73, 2.23), // HIP 65378
  alkaid: star(206.8856088, 49.31330288, 32.39, 1.85), // HIP 67301
  alcor: star(201.30589832, 54.98799884, 40.19, 3.99), // HIP 65477
  lyrae1: star(281.08473883, 39.66997686, 20.1, 4.67), // HIP 91919, epsilon 1 Lyrae
  lyrae2: star(281.09489936, 39.61259557, 20.34, 4.59), // HIP 91926, epsilon 2 Lyrae
  mizarA: star(200.98091604, 54.92541525, 41.73, 2.25), // CCDM 13240+5456, solution 1, A
  mizarB: star(200.98419469, 54.92187693, 41.73, 3.87), // the same, listed there as C
  lyraeA: star(281.08473883, 39.66997686, 20.1, 5.06), // CCDM 18443+3938, solution 1, A
  lyraeB: star(281.08462519, 39.67067576, 20.1, 6.19), // B
  lyraeC: star(281.09489936, 39.61259557, 20.34, 5.3), // solution 2, C
  lyraeD: star(281.09574088, 39.61263287, 20.34, 5.51), // D
});

/**
 * The last measured separations of the two close pairs of epsilon Lyrae, arcsec, and their year:
 * the Washington Double Star Catalog, STF2382 AB and STF2383 CD, VizieR B/wds,
 * https://vizier.cfa.harvard.edu/viz-bin/VizieR?-source=B/wds. The pairs move on their orbits,
 * the first noticeably since the positions of 1991.
 */
export const WDS_LYRAE = Object.freeze({ year: 2025, ab: 2.1, cd: 2.4 });

/**
 * Mizar and Alcor in space: "physically separated by 0.36 +- 0.19 pc". Mamajek et al. 2010,
 * https://arxiv.org/abs/0911.5028
 */
export const MIZAR_ALCOR = Object.freeze({ apart: 0.36, error: 0.19 });

/**
 * The two stars of epsilon Lyrae: the standard errors of their parallaxes, mas (Hipparcos,
 * HIP 91919 and 91926), and the rough period of the one about the other, years: A. Tokovinin
 * 2021, https://arxiv.org/abs/2109.09118, table 2.
 */
export const LYRAE_OUTER = Object.freeze({ errors: Object.freeze([0.76, 0.77]), period: 450000 });

/** The distance that follows from a star's parallax, m. @param {Star} of */
export const distanceOfStar = (of) => (1000 / of.parallax) * PARSEC;

/**
 * NASA Moon Fact Sheet (NSSDCA, updated 2024-01-11),
 * https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html: volumetric mean radius,
 * semi-major axis, mean perigee and apogee, and the mean apparent diameter at opposition.
 */
export const MOON = Object.freeze({
  radius: 1737.4e3,
  distance: 384.4e6,
  near: 363.3e6,
  far: 405.5e6,
  published: Object.freeze({ distance: 378e6, arcsec: 1896 }),
});

/**
 * Nominal solar radius and the astronomical unit (constants.js). Distances over the year from
 * the NASA Sun Fact Sheet (updated 2024-05-09),
 * https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html
 */
export const SUN = Object.freeze({
  radius: SOLAR_RADIUS,
  distance: ASTRONOMICAL_UNIT,
  near: 147.1e9,
  far: 152.1e9,
});

/**
 * NASA Jupiter Fact Sheet (updated 2024-10-02),
 * https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html: equatorial radius, mean
 * distance at opposition, and the least and greatest apparent diameter, arcsec.
 */
export const JUPITER = Object.freeze({
  radius: 71492e3,
  distance: 628.81e9,
  arcsec: Object.freeze({ least: 30.5, most: 50.1 }),
});

/**
 * R Doradus: angular diameter 57 +- 5 mas and distance 61 +- 7 pc. Bedding et al. 1997, MNRAS
 * 286, 957, https://arxiv.org/abs/astro-ph/9701021
 */
export const R_DORADUS = Object.freeze({
  angle: 57 * MILLIARCSECOND,
  angleError: 5 * MILLIARCSECOND,
  distance: 61 * PARSEC,
  distanceError: 7 * PARSEC,
  // The wavelength of that diameter, m, and the year of the paper, whose abstract calls the star
  // larger in apparent size than every star except the Sun.
  wavelength: 1.25e-6,
  year: 1997,
});

/**
 * Parallax of Proxima Centauri, mas: 768.0665 +- 0.0499. Gaia DR3, VizieR I/355, source
 * 5853498713190525696, https://vizier.cfa.harvard.edu/viz-bin/VizieR?-source=I/355
 */
export const PROXIMA = Object.freeze({ parallax: 768.0665 });

/**
 * Diameter of the 1 euro coin, m: 23.25 mm. European Central Bank, common sides,
 * https://www.ecb.europa.eu/euro/coins/common/html/index.en.html
 */
export const COIN_DIAMETER = 0.02325;

/**
 * The finest detail the unaided eye keeps apart: about 1 arcminute.
 * https://plus.maths.org/content/what-can-we-see
 */
export const EYE_LIMIT = ARCMINUTE;

/**
 * Approximate angles of the hand at arm's length, different from person to person. EarthSky,
 * https://earthsky.org/astronomy-essentials/sky-measurements-degrees-arc-minutes-arc-seconds/
 * and NASA Night Sky Network, https://nightsky.jpl.nasa.gov/news/236
 */
export const HAND = Object.freeze({
  fist: 10 * DEGREE,
  threeFingers: 5 * DEGREE,
  littleFinger: DEGREE,
});

/**
 * Tilt of the Earth's axis, the Sun's declination at the solstices: 23.44 degrees. NASA Earth
 * Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html
 */
export const EARTH_OBLIQUITY = 23.44 * DEGREE;

/**
 * Equinoxes and solstices of 2027, universal time. U.S. Naval Observatory, "Earth's Seasons",
 * https://aa.usno.navy.mil/api/seasons?year=2027
 */
export const SEASONS_2027 = Object.freeze({
  march: Object.freeze({ year: 2027, month: 3, day: 20 }),
  june: Object.freeze({ year: 2027, month: 6, day: 21 }),
  september: Object.freeze({ year: 2027, month: 9, day: 23 }),
  december: Object.freeze({ year: 2027, month: 12, day: 22 }),
});

/** Vega, HIP 91262: the position of the main catalogue of Hipparcos, as in the extract. */
export const VEGA = star(279.234108, 38.782993, 128.93, 0.03);

/**
 * Equatorial radius, least and greatest distance from the Earth (m), and smallest and largest
 * apparent diameter (arcsec) of the planets: NASA fact sheets, "Observational Parameters",
 * https://nssdc.gsfc.nasa.gov/planetary/factsheet/ (venusfact, marsfact, jupiterfact,
 * saturnfact, uranusfact, neptunefact), opened 2026-12-05. `orbit` is the semimajor axis of
 * Venus; `mean` the apparent diameter of Neptune at its mean distance at opposition.
 */
export const PLANETS = Object.freeze({
  venus: Object.freeze({
    radius: 6051.8e3,
    near: 38.2e9,
    far: 261.0e9,
    least: 9.7,
    most: 66.1,
    orbit: 108.21e9,
  }),
  mars: Object.freeze({ radius: 3396.2e3, near: 54.6e9, far: 401.4e9, least: 3.5, most: 25.6 }),
  jupiter: Object.freeze({
    radius: 71492e3,
    near: 588.5e9,
    far: 968.5e9,
    least: 30.5,
    most: 50.1,
  }),
  saturn: Object.freeze({
    radius: 60268e3,
    near: 1205.5e9,
    far: 1658.6e9,
    least: 14.5,
    most: 19.9,
  }),
  uranus: Object.freeze({
    radius: 25559e3,
    near: 2580.6e9,
    far: 3153.5e9,
    least: 3.3,
    most: 4.1,
  }),
  neptune: Object.freeze({
    radius: 24764e3,
    near: 4319.0e9,
    far: 4711.0e9,
    least: 2.2,
    most: 2.4,
    mean: 2.3,
  }),
});

/**
 * The Pleiades: position RA 3 h 47 min, Dec +24 deg 07 arcmin (J2000) and "angular diameter"
 * 110 arcmin; the page does not say which stars or which brightness bound it.
 * https://astropixels.com/openclusters/M45-01.html, opened 2026-12-05.
 */
export const PLEIADES = Object.freeze({
  ra: 56.75 * DEGREE,
  dec: (24 + 7 / 60) * DEGREE,
  extent: 110 * ARCMINUTE,
});

/**
 * The rings of Saturn, as radii in Saturn radii (equatorial radius 60 268 km): C ring inner edge
 * 1.239, B ring 1.526 to 1.950, the Cassini division between 1.950 and 2.030, A ring 2.030 to
 * 2.270. NASA NSSDCA, Saturnian Rings Fact Sheet (updated 19 April 2022),
 * https://nssdc.gsfc.nasa.gov/planetary/factsheet/satringfact.html, opened 2026-12-06.
 */
export const SATURN_RINGS = Object.freeze({
  cInner: 1.239,
  bInner: 1.526,
  bOuter: 1.95,
  aInner: 2.03,
  aOuter: 2.27,
});

/**
 * The photograph of the Pleiades by Stephen Rahn (registry record rahn-pleiades-m45): its scale
 * and orientation, MEASURED by the platform on 2026-12-06 by fitting seven catalogue stars (HYG,
 * J2000: Atlas, Maia, Merope, Taygeta, Pleione, Celaeno, HIP 17776) to their positions in the
 * photograph as a rotation and a scale, rms residual 19 arcsec (about 2 pixels of the original).
 * The author does not state them. The scale agrees with 2.387 arcsec per pixel that follows from
 * the instrument named on the Commons page (a Rowe-Ackermann 8-inch, focal length 400 mm by its
 * maker, with a camera of 4.63 micrometre pixels, by its maker) to 0.2 per cent. Angles in the
 * file run from the x axis towards the y axis (down). The middle of the file lies 71 arcsec east
 * and 113 arcsec north of the centre of the cluster in `PLEIADES`.
 */
export const PLEIADES_PHOTO = Object.freeze({
  /** Pixels of the original, and of the reduced copy that is stored. */
  original: Object.freeze({ width: 4144, height: 2822 }),
  copy: Object.freeze({ width: 1600, height: 1090, path: 'assets/images/rahn-pleiades-m45.jpg' }),
  arcsecPerPixel: 2.392,
  northAngle: 176.6 * DEGREE,
  eastAngle: 86.6 * DEGREE,
  centre: Object.freeze({ east: 71 * ARCSECOND, north: 113 * ARCSECOND }),
  rms: 19 * ARCSECOND,
  credit: 'Stephen Rahn',
});
