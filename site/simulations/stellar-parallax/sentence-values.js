// SIM-013: the measured values that stand in sentences of the page, written through the formatter
// in the visitor's format. Those a model or the data of the page holds come from there; the
// others are cited, with their source beside them. Keys are those of the locale file.
import { INSTRUMENTS, STARS } from '../../lib/physics/parallax-data.js';

const DEGREE = Math.PI / 180;
const ARCSECOND = DEGREE / 3600;
const MILLIARCSECOND = ARCSECOND / 1000;

/**
 * @param {(value: number, decimals: number) => string} formatNumber
 * @returns {Record<string, Record<string, string>>}
 */
export function sentenceValues(formatNumber) {
  /** @param {string} id */
  const sigma = (id) => /** @type {number} */ (INSTRUMENTS.find((one) => one.id === id)?.sigma);
  const cyg61 = /** @type {{ parallax: number }} */ (STARS.find((one) => one.id === 'cyg61'));
  return {
    'sim013.explain.history': {
      // Bessel's parallax of 61 Cygni and its error, arcsec (Reid and Menten, 2020).
      bessel: formatNumber(0.314, 3),
      besselError: formatNumber(0.02, 3),
      gaia: formatNumber(cyg61.parallax / ARCSECOND, 3),
    },
    // The precision of radio astrometry, microarcseconds (Reid and Honma, 2014).
    'sim013.explain.reach': { radio: formatNumber(10, 0) },
    'sim013.explain.limit': {
      ground: formatNumber(sigma('ground') / MILLIARCSECOND, 2),
      // The other sample of the same work (Subasavage et al., 2017), mas.
      groundOther: formatNumber(0.49, 2),
      hipparcos: formatNumber(sigma('hipparcos') / MILLIARCSECOND, 2),
      hubble: formatNumber(sigma('hubble') / MILLIARCSECOND, 3),
      gaia: formatNumber(sigma('gaia') / MILLIARCSECOND, 2),
    },
  };
}
