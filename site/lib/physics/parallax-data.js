/**
 * The real stars and instruments of SIM-013, each with its published figure and source.
 * All sources were opened on 2026-12-05. docs/models/stellar-parallax.md quotes them.
 */
import { eclipticLatitude } from './parallax.js';

const DEGREE = Math.PI / 180;
const MILLIARCSECOND = DEGREE / 3600000;

const GAIA_DR3 = 'https://vizier.cfa.harvard.edu/viz-bin/VizieR?-source=I/355/gaiadr3';
const HIPPARCOS = 'https://vizier.cfa.harvard.edu/viz-bin/VizieR?-source=I/239/hip_main';

/**
 * @param {string} id
 * @param {number} parallax mas, as published
 * @param {number} error mas, as published
 * @param {number} ra degrees, ICRS
 * @param {number} dec degrees, ICRS
 * @param {string} catalogue The identifier in the catalogue.
 * @param {string} source
 */
const star = (id, parallax, error, ra, dec, catalogue, source) =>
  Object.freeze({
    id,
    parallax: parallax * MILLIARCSECOND,
    error: error * MILLIARCSECOND,
    ra: ra * DEGREE,
    dec: dec * DEGREE,
    latitude: eclipticLatitude(ra * DEGREE, dec * DEGREE),
    catalogue,
    source,
  });

/** Nearest first. Gaia DR3 (VizieR I/355); Vega from the Hipparcos catalogue (VizieR I/239). */
export const STARS = Object.freeze([
  star(
    'proxima',
    768.0665,
    0.0499,
    217.39232147201,
    -62.67607511677,
    'Gaia DR3 5853498713190525696',
    GAIA_DR3,
  ),
  star(
    'cyg61',
    285.9949,
    0.0599,
    316.748479294,
    38.7638624465,
    'Gaia DR3 1872046609345556480',
    GAIA_DR3,
  ),
  star('vega', 128.93, 0.55, 279.23410832, 38.78299311, 'HIP 91262', HIPPARCOS),
  star(
    'delCep',
    3.5551,
    0.1475,
    337.2928846512,
    58.41520817274,
    'Gaia DR3 2200153454733285248',
    GAIA_DR3,
  ),
  star(
    'rsPup',
    0.5693,
    0.0172,
    123.26754647233,
    -34.57851289632,
    'Gaia DR3 5546476927338700416',
    GAIA_DR3,
  ),
]);

/**
 * @param {string} id
 * @param {number} sigma mas: the typical (mean or median) published parallax uncertainty
 * @param {string} source
 */
const instrument = (id, sigma, source) =>
  Object.freeze({ id, sigma: sigma * MILLIARCSECOND, source });

/** In the order of SIM-013.14. Each figure is typical of one published sample. */
export const INSTRUMENTS = Object.freeze([
  // Optical telescopes on the ground: "The mean error on the parallax for the CTIOPI sample is
  // 1.14 mas." Subasavage et al. 2017. (Their other sample, NOFS, reaches 0.49 mas.)
  instrument('ground', 1.14, 'https://arxiv.org/abs/1706.00709'),
  // Hipparcos: Perryman et al. 1997, A&A 323, L49, Table 2: "Median sigma_pi 0.97 mas" (for
  // Hp <= 9 mag).
  instrument('hipparcos', 0.97, 'https://adsabs.harvard.edu/pdf/1997A%26A...323L..49P'),
  // Hubble, WFC3 spatial scanning: "The distances are 1.7--3.6 kpc with a mean precision of 45
  // microarcseconds". Riess et al. 2018.
  instrument('hubble', 0.045, 'https://arxiv.org/abs/1801.01120'),
  // Gaia EDR3: "The median uncertainty in parallax and annual proper motion is 0.02-0.03 mas at
  // magnitude G = 9 to 14". Lindegren et al.; the larger end of the range is used.
  instrument('gaia', 0.03, 'https://arxiv.org/abs/2012.03380'),
]);
