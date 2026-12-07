/**
 * SIM-022, the cosmic distance ladder: the objects on the axis, the reach of the five methods,
 * the two published rates of expansion and the starting uncertainties of the sliders. Every
 * figure has its source beside it; all sources were opened on 2026-12-07 unless a date is
 * given. docs/models/cosmic-distance-ladder.md quotes the sentence or table entry of each.
 * SI units: distances in metres.
 */
import { ASTRONOMICAL_UNIT, PARSEC } from './constants.js';
import { comovingDistance } from './flat-cosmology.js';
import { PLACES } from './places.js';
import { distanceOfParallax } from './parallax.js';
import { INSTRUMENTS, STARS } from './parallax-data.js';
import { percentOfMagnitudes } from './ladder.js';

export const MEGAPARSEC = 1e6 * PARSEC;

/** The rate of expansion found by this ladder, km/s/Mpc: Riess et al. 2022, arXiv:2112.04510. */
export const H0_LADDER = Object.freeze({ value: 73.04, error: 1.04 });
/** The rate inferred from the early universe: Planck 2018 results VI, arXiv:1807.06209. */
export const H0_EARLY = Object.freeze({ value: 67.4, error: 0.5 });

/**
 * The cosmology that turns a redshift into a distance on this page: the rate of the ladder, 1/s,
 * and the density of matter of Planck 2018 results VI (0.315 +- 0.007), flat. The distance of a
 * far object depends on it; with the early rate it would be 8 per cent greater.
 */
export const COSMOLOGY = Object.freeze({
  h0: (H0_LADDER.value * 1000) / MEGAPARSEC,
  omegaM: 0.315,
});

/**
 * The peak absolute magnitude of a type Ia supernova in the standardisation of Pantheon+:
 * Riess et al. 2022, the text under Table 5, "M_B^0 = -19.253 +- 0.027 mag".
 */
export const PEAK_MAGNITUDE = Object.freeze({ value: -19.253, error: 0.027 });

/**
 * The redshifts that bound the methods. Brout et al. 2022, arXiv:2202.04077: "SNe Ia ranging in
 * redshift from z=0.001 to 2.26". Riess et al. 2022: Cepheids "in the hosts of 42 SNe Ia ... at
 * z<0.01" and the supernovae of the Hubble flow "0.0233 < z < 0.15". Carniani et al. 2024,
 * arXiv:2405.18485: "redshifts of z=14.32 and z=13.90" by spectra.
 */
export const REDSHIFTS = Object.freeze({
  supernovaeFirst: 0.001,
  supernovaeLast: 2.26,
  cepheidHostsLast: 0.01,
  hubbleFlowFirst: 0.0233,
  farthest: 14.32,
});

/**
 * The standardised brightness of the 12 supernovae of type Ia in the Coma cluster, magnitudes:
 * Scolnic et al. 2025, arXiv:2409.14546, "mean standardized brightness of m_B^0=15.712+-0.041
 * mag".
 */
export const COMA_SUPERNOVAE = Object.freeze({ magnitude: 15.712, error: 0.041 });

/** The axis, log10 of metres: from a little inside the Moon to a little beyond the farthest. */
export const AXIS = Object.freeze({ min: 8.4, max: 26.7 });

const NASA = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/';
const toDistance = (/** @type {number} */ z) => comovingDistance(z, COSMOLOGY);

/**
 * @param {string} id
 * @param {number} distance m
 * @param {string} source
 */
const object = (id, distance, source) => Object.freeze({ id, distance, source });

/** Nearest first. The Galaxy, the Cloud and Andromeda are as on the page on Cepheids. */
export const OBJECTS = Object.freeze([
  object('moon', 0.3844e9, `${NASA}moonfact.html`),
  object('sun', ASTRONOMICAL_UNIT, 'https://doi.org/10.1017/S1743921315005463'),
  object('saturn', 9.53707032 * ASTRONOMICAL_UNIT, `${NASA}saturnfact.html`),
  object('proxima', distanceOfParallax(STARS[0].parallax), STARS[0].source),
  object('pleiades', 136.2 * PARSEC, 'https://arxiv.org/abs/1408.6544'),
  object('centre', PLACES.milkyWay.centre * PARSEC, 'https://arxiv.org/abs/1904.05721'),
  object('smc', PLACES.smc.distance * PARSEC, 'https://arxiv.org/abs/2010.08754'),
  object('andromeda', PLACES.andromeda.distance * PARSEC, 'https://arxiv.org/abs/1110.3769'),
  object('virgo', 16.5 * MEGAPARSEC, 'https://arxiv.org/abs/astro-ph/0702510'),
  object('coma', 98.5 * MEGAPARSEC, 'https://arxiv.org/abs/2409.14546'),
  object('distant', toDistance(14.32), 'https://arxiv.org/abs/2405.18485'),
]);
export const OBJECT_IDS = Object.freeze(OBJECTS.map((one) => one.id));

/** The limits of the instruments of the page on parallax, from its own data. */
export const PARALLAX_MARKS = Object.freeze(
  INSTRUMENTS.map(({ id, sigma }) =>
    Object.freeze({ id, distance: ASTRONOMICAL_UNIT / Math.tan(10 * sigma) }),
  ),
);

const delCep = STARS.find((star) => star.id === 'delCep');
if (!delCep) throw new RangeError('delta Cephei is missing from the stars of the parallax page');

/**
 * @param {string} id
 * @param {number} from m
 * @param {number} to m
 * @param {string} source
 */
const rung = (id, from, to, source) => Object.freeze({ id, from, to, source });

/** From the bottom. The bars show where a method is used, not sharp limits. */
export const RUNGS = Object.freeze([
  rung('radar', OBJECTS[0].distance, OBJECTS[2].distance, 'https://arxiv.org/abs/1810.08712'),
  rung(
    'parallax',
    OBJECTS[3].distance,
    PARALLAX_MARKS[PARALLAX_MARKS.length - 1].distance,
    'https://arxiv.org/abs/2012.03380',
  ),
  rung(
    'cepheids',
    distanceOfParallax(delCep.parallax),
    toDistance(REDSHIFTS.cepheidHostsLast),
    'https://arxiv.org/abs/2112.04510',
  ),
  rung(
    'supernovae',
    toDistance(REDSHIFTS.supernovaeFirst),
    toDistance(REDSHIFTS.supernovaeLast),
    'https://arxiv.org/abs/2202.04077',
  ),
  rung(
    'redshift',
    toDistance(REDSHIFTS.hubbleFlowFirst),
    OBJECTS[OBJECTS.length - 1].distance,
    'https://arxiv.org/abs/2405.18485',
  ),
]);
export const RUNG_IDS = Object.freeze(RUNGS.map((one) => one.id));

/** The range of the sliders of uncertainty, per cent of a distance. */
export const SLIDER_RANGE = Object.freeze({ min: 0.001, max: 20 });

/**
 * @param {number} percent
 * @param {boolean} published Whether the value is published; otherwise a round example.
 */
const start = (percent, published) => Object.freeze({ percent, published });

/**
 * The starting uncertainty of each rung, per cent of a distance. Parallax: Riess et al. 2021,
 * arXiv:2012.08534, "The resulting geometric calibration of Cepheid luminosities has 1.0%
 * precision". Supernovae: 0.027 mag of the peak magnitude (above) as a share of a distance. The
 * other three are round examples, which the page says. Not the published error budget: the
 * published 0.027 mag already holds the parallax and the Cepheids.
 */
export const UNCERTAINTY = Object.freeze({
  radar: start(0.001, false),
  parallax: start(1, true),
  cepheids: start(1, false),
  supernovae: start(percentOfMagnitudes(PEAK_MAGNITUDE.error), true),
  redshift: start(0.5, false),
});
