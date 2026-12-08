/**
 * SIM-022, the cosmic distance ladder: the objects on the axis, the reach of the five methods,
 * the two published rates of expansion and the starting uncertainties of the sliders. Every
 * figure has its source beside it; all sources were opened on 2026-12-07 unless a date is
 * given. docs/models/cosmic-distance-ladder.md quotes the sentence or table entry of each.
 * SI units: distances in metres.
 */
import { ASTRONOMICAL_UNIT, LIGHT_YEAR, PARSEC } from './constants.js';
import { comovingDistance, particleHorizon, radiationDensity } from './flat-cosmology.js';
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
 * What fixes the density of radiation (SIM-022): the temperature of the microwave background,
 * T0 = 2.7255 K (Fixsen 2009, arXiv:0911.1955, which Planck 2018 VI, arXiv:1807.06209, footnote
 * 14 of Sect. 3.1, takes), and the standard number of neutrino species, N_eff = 3.046 (Mangano
 * et al. 2005, arXiv:hep-ph/0506164; the Standard Model prediction named in the abstract of
 * Planck 2018 VI).
 */
export const RADIATION = Object.freeze({ temperature: 2.7255, neutrinos: 3.046 });

/**
 * The one cosmology of the page, used for every distance computed from a redshift: Planck 2018
 * results VI (arXiv:1807.06209): flat, H0 = 67.4 +- 0.5 km/s/Mpc, Omega_m = 0.315 +- 0.007 (both in
 * the abstract; Table 2, column TT,TE,EE+lowE+lensing), with the density of radiation worked out
 * from `RADIATION` for that rate (9.21e-5), which matters only for the edge of the observable
 * universe and the microwave background. 1/s.
 */
const H0_PAGE = (H0_EARLY.value * 1000) / MEGAPARSEC;
export const COSMOLOGY = Object.freeze({
  h0: H0_PAGE,
  omegaM: 0.315,
  omegaR: radiationDensity({ h0: H0_PAGE, ...RADIATION }).total,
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
const toDistance = (/** @type {number} */ z) => comovingDistance(z, COSMOLOGY);
const KPC = 1e3 * PARSEC;
const NASA = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/';

/**
 * The edge of the observable universe, shown as the commonly quoted 46.5 billion light years
 * (owner's decision; Wikipedia, "Observable universe": "about 14.26 gigaparsecs (46.5 billion
 * light-years or 4.40x10^26 m)"). `computed` is the particle horizon of the cosmology of the page
 * (Davis and Lineweaver 2004, astro-ph/0310808); `ladder` the same with the rate of the ladder.
 */
export const EDGE = Object.freeze({
  distance: 46.5e9 * LIGHT_YEAR,
  computed: particleHorizon(COSMOLOGY),
  ladder: particleHorizon({ ...COSMOLOGY, h0: (H0_LADDER.value * 1000) / MEGAPARSEC }),
  source: 'https://en.wikipedia.org/wiki/Observable_universe',
  computedSource: 'https://arxiv.org/abs/astro-ph/0310808',
});

/** The axis, log10 of metres: from a little inside the Moon to a little beyond the edge. */
export const AXIS = Object.freeze({ min: 8.4, max: 26.8 });

/**
 * One object on the rung of the method that measured its distance. `distanceSource` gives the
 * distance, `methodSource` shows by which method it was measured (SIM-022.5). `redshift` is the
 * published redshift, set where the page shows it; the distance today follows from it where no
 * measured distance is given.
 * @param {string} id
 * @param {string} rung
 * @param {number} distance m
 * @param {string} picture
 * @param {string} distanceSource
 * @param {string} methodSource
 * @param {number} [redshift]
 */
const object = (id, rung, distance, picture, distanceSource, methodSource, redshift) =>
  Object.freeze({ id, rung, distance, picture, distanceSource, methodSource, redshift });

const gaia = (/** @type {number} */ index) => distanceOfParallax(STARS[index].parallax);
const delCepIndex = STARS.findIndex((star) => star.id === 'delCep');
const vegaIndex = STARS.findIndex((star) => star.id === 'vega');

/**
 * Nearest first, within each rung. The sources were opened on 2026-12-07;
 * docs/models/cosmic-distance-ladder.md quotes the sentence of each.
 */
export const OBJECTS = Object.freeze([
  object(
    'moon',
    'radar',
    384400e3,
    'moon',
    `${NASA}moonfact.html`,
    'https://arxiv.org/abs/1309.6294',
  ),
  object(
    'venus',
    'radar',
    38.2e9,
    'venus',
    `${NASA}venusfact.html`,
    'https://www.nasa.gov/directorates/heo/scan/images/history/March1961.html',
  ),
  object(
    'sun',
    'radar',
    ASTRONOMICAL_UNIT,
    'sun',
    'https://syrte.obspm.fr/IAU_resolutions/Sumredef_au.html',
    'https://arxiv.org/abs/0907.2469',
  ),
  object(
    'saturn',
    'radar',
    9.53707032 * ASTRONOMICAL_UNIT,
    'saturn',
    `${NASA}saturnfact.html`,
    'https://doi.org/10.1051/0004-6361/202037920',
  ),
  object(
    'proxima',
    'parallax',
    gaia(0),
    'proxima',
    STARS[0].source,
    'https://arxiv.org/abs/2104.14972',
  ),
  object(
    'vega',
    'parallax',
    gaia(vegaIndex),
    'vega',
    STARS[vegaIndex].source,
    STARS[vegaIndex].source,
  ),
  object(
    'polaris',
    'parallax',
    PARSEC / 6.26e-3,
    'polaris',
    'https://arxiv.org/abs/1712.08139',
    'https://arxiv.org/abs/1712.08139',
  ),
  object(
    'delCep',
    'parallax',
    gaia(delCepIndex),
    'delcep',
    STARS[delCepIndex].source,
    'https://arxiv.org/abs/astro-ph/0206214',
  ),
  object(
    'tuc47',
    'parallax',
    4.45 * KPC,
    'tuc47',
    'https://arxiv.org/abs/1807.07089',
    'https://arxiv.org/abs/1807.07089',
  ),
  object(
    'galcentre',
    'cepheids',
    7.9e3 * PARSEC,
    'drawing-star',
    'https://arxiv.org/abs/1111.6359',
    'https://arxiv.org/abs/1111.6359',
  ),
  object(
    'lmc',
    'cepheids',
    10 ** (18.48 / 5 + 1) * PARSEC,
    'lmc',
    'https://arxiv.org/abs/1609.03554',
    'https://arxiv.org/abs/1609.03554',
  ),
  object(
    'andromeda',
    'cepheids',
    PLACES.andromeda.distance * PARSEC,
    'andromeda',
    'https://arxiv.org/abs/1110.3769',
    'https://arxiv.org/abs/1110.3769',
  ),
  object(
    'm101',
    'cepheids',
    6.4 * MEGAPARSEC,
    'm101',
    'https://arxiv.org/abs/1012.3747',
    'https://arxiv.org/abs/1012.3747',
  ),
  object(
    'virgo',
    'cepheids',
    14.6 * MEGAPARSEC,
    'virgo',
    'https://arxiv.org/abs/astro-ph/0012376',
    'https://arxiv.org/abs/astro-ph/0012376',
  ),
  object(
    'sn1994d',
    'supernovae',
    10 ** ((31.187 - 25) / 5) * MEGAPARSEC,
    'sn1994d',
    'https://arxiv.org/abs/astro-ph/0612666',
    'https://arxiv.org/abs/astro-ph/0612666',
  ),
  object(
    'coma',
    'supernovae',
    98.5 * MEGAPARSEC,
    'coma',
    'https://arxiv.org/abs/2409.14546',
    'https://arxiv.org/abs/2409.14546',
  ),
  // Riess et al. 1998, Table 5 (MLCS), row 1997cj: z = 0.50, mu_0 = 42.40 +- 0.17. The distance
  // today is the luminosity distance divided by 1 + z, which needs no cosmology.
  object(
    'sn1997cj',
    'supernovae',
    (10 ** ((42.4 + 5) / 5) * PARSEC) / 1.5,
    'sn1997cj',
    'https://arxiv.org/abs/astro-ph/9805201',
    'https://arxiv.org/abs/astro-ph/9805201',
    0.5,
  ),
  object(
    'sn1997ff',
    'supernovae',
    toDistance(1.7),
    'sn1997ff',
    'https://arxiv.org/abs/astro-ph/0104455',
    'https://arxiv.org/abs/astro-ph/0104455',
    1.7,
  ),
  object(
    'quasar3c273',
    'redshift',
    toDistance(0.158339),
    'quasar3c273',
    'https://ned.ipac.caltech.edu/cgi-bin/objsearch?objname=3C+273&extend=no&of=ascii_bar',
    'https://arxiv.org/abs/2112.04510',
    0.158339,
  ),
  object(
    'bullet',
    'redshift',
    toDistance(0.296),
    'bullet',
    'https://arxiv.org/abs/astro-ph/0608407',
    'https://arxiv.org/abs/2112.04510',
    0.296,
  ),
  object(
    'abell370',
    'redshift',
    toDistance(0.375),
    'abell370',
    'https://arxiv.org/abs/1805.08789',
    'https://arxiv.org/abs/1805.08789',
    0.375,
  ),
  object(
    'jades',
    'redshift',
    toDistance(14.32),
    'jades',
    'https://arxiv.org/abs/2405.18485',
    'https://arxiv.org/abs/2405.18485',
    14.32,
  ),
]);
export const OBJECT_IDS = Object.freeze(OBJECTS.map((one) => one.id));

/**
 * A landmark stands on an axis like an object but is no object of a rung: the sliders do not move
 * it. The cosmic microwave background is the surface the earliest light comes from, at the redshift
 * of Planck 2018 VI, Table 2, column TT,TE,EE+lowE+lensing (the column of H0 = 67.4): z_* =
 * 1089.92 +- 0.25, at the distance today that the cosmology of the page gives.
 */
export const LANDMARKS = Object.freeze([
  Object.freeze({
    id: 'cmb',
    rung: 'redshift',
    distance: toDistance(1089.92),
    picture: 'cmb',
    redshift: 1089.92,
    source: 'https://arxiv.org/abs/1807.06209',
  }),
]);

/** Three further methods, beside the ladder and independent of it (SIM-022.2). */
export const FURTHER_METHODS = Object.freeze([
  Object.freeze({ id: 'sirens', source: 'https://arxiv.org/abs/1710.05835' }),
  Object.freeze({ id: 'bao', source: 'https://arxiv.org/abs/astro-ph/0501171' }),
  Object.freeze({ id: 'cmb', source: 'https://arxiv.org/abs/1807.06209' }),
]);

/** The limits of the instruments of the page on parallax, from its own data. */
export const PARALLAX_MARKS = Object.freeze(
  INSTRUMENTS.map(({ id, sigma }) =>
    Object.freeze({ id, distance: ASTRONOMICAL_UNIT / Math.tan(10 * sigma) }),
  ),
);

const where = (/** @type {string} */ id) =>
  /** @type {(typeof OBJECTS)[number]} */ (OBJECTS.find((one) => one.id === id)).distance;

/**
 * @param {string} id
 * @param {number} from m
 * @param {number} to m
 * @param {string} source
 */
const rung = (id, from, to, source) => Object.freeze({ id, from, to, source });

/** From the bottom. The bars show where a method is used, not sharp limits. */
export const RUNGS = Object.freeze([
  rung('radar', where('moon'), where('saturn'), 'https://arxiv.org/abs/1810.08712'),
  rung('parallax', where('proxima'), where('tuc47'), 'https://arxiv.org/abs/2012.03380'),
  rung(
    'cepheids',
    where('delCep'),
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
    where('jades'),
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

/**
 * The ticks of the axis of the detail of each rung, as data (SIM-022.4): a round distance and its
 * position as a share of the width of the axis, from the first of the rung (0) to its last (1). The
 * steps between ticks are not equally wide: the owner set the positions so that the pictures are
 * spread evenly. An object stands between its two neighbouring ticks by the logarithm of its
 * distance. Round distances: au = astronomical unit, ly = light year.
 */
const tick = (/** @type {number} */ distance, /** @type {number} */ share) =>
  Object.freeze({ distance, share });
const au = (/** @type {number} */ n) => n * ASTRONOMICAL_UNIT;
const ly = (/** @type {number} */ n) => n * LIGHT_YEAR;
export const DETAIL_TICKS = Object.freeze({
  radar: Object.freeze([tick(au(0.01), 0.165), tick(au(0.1), 0.26), tick(au(1), 0.726)]),
  parallax: Object.freeze([
    tick(ly(10), 0.105),
    tick(ly(100), 0.294),
    tick(ly(500), 0.4825),
    tick(ly(1e3), 0.671),
    tick(ly(1e4), 0.954),
  ]),
  cepheids: Object.freeze([
    tick(ly(1e3), 0.007),
    tick(ly(1e4), 0.104),
    tick(ly(1e5), 0.305),
    tick(ly(1e6), 0.5),
    tick(ly(1e7), 0.697),
    tick(ly(1e8), 0.896),
  ]),
  supernovae: Object.freeze([
    tick(ly(5e7), 0.03),
    tick(ly(1e8), 0.24),
    tick(ly(1e9), 0.56),
    tick(ly(1e10), 0.88),
  ]),
  redshift: Object.freeze([
    tick(ly(1e9), 0.06),
    tick(ly(2e9), 0.2),
    tick(ly(4e9), 0.37),
    tick(ly(5e9), 0.51),
    tick(ly(1e10), 0.68),
    tick(ly(3e10), 0.83),
  ]),
});
/** Where a rung's axis ends, if not at its last object: the redshift axis runs to the edge. */
export const DETAIL_END = Object.freeze({ redshift: EDGE.distance });
