/**
 * The precision of one simulated measurement of the light curve of SIM-005 (owner, 2026-12-06).
 * Both levels are illustrative and say where they come from.
 *
 * - On the ground: Pollacco et al. 2006, "The WASP Project and the SuperWASP Cameras",
 *   arXiv:astro-ph/0608454. Read in the text of the paper (section 6.4, Photometric Performance,
 *   2026-12-06), exactly as printed: "Stars brighter than V ~ 9.4 have a precision better than
 *   0.004 mag." The abstract page does not hold it. The paper does not say whether the precision
 *   is per exposure or per visit; fields are revisited about every 10 minutes, which gives the
 *   interval below; the page takes the figure for one measurement and calls it illustrative.
 * - In space: Koch et al. 2010, "Kepler Mission Design, Realized Photometric Performance, and
 *   Early Science", arXiv:1001.0268. The text read (2026-12-06) is the caption of Figure 3, exactly
 *   as printed: "The CDPP is calculated by applying a moving-median filter that is 48 hours wide
 *   and then computing the RMS deviation for 6.5-hours. For reference, a grazing one-Earth-size
 *   transit (84 ppm) is shown to scale." The figure of 20 ppm for a star of magnitude 12 was NOT
 *   found in the text that could be read (the abstract does not hold it, and the text of the PDF
 *   could be read only in part): it comes from a search summary and could not be checked. It is
 *   kept, labelled illustrative. It is taken over 6.5 h; white noise falls with the root of the
 *   time, so for the interval of one measurement it is larger by the root of the ratio of the
 *   times, which assumes the measurements are independent.
 */

/** Seconds between two measurements: the revisit time of the ground survey. */
export const MEASURE_INTERVAL = 600;

/**
 * A magnitude error as the fraction of the flux: dm = 2.5 log10(1 + df), so df = dm ln(10) / 2.5
 * for a small error.
 * @param {number} magnitudes
 */
export function magnitudeToFlux(magnitudes) {
  return (magnitudes * Math.LN10) / 2.5;
}

/**
 * White noise over another time: it falls with the root of the time.
 * @param {number} sigma Precision over `from` seconds.
 * @param {number} from s
 * @param {number} to s
 */
export function scaleForTime(sigma, from, to) {
  return sigma * Math.sqrt(from / to);
}

export const PRECISION = Object.freeze({
  ground: Object.freeze({
    reference: 0.004,
    /** The paper's limit of brightness for that precision, magnitude V. */
    bright: 9.4,
    unit: 'mag',
    sigma: magnitudeToFlux(0.004),
    illustrative: true,
  }),
  space: Object.freeze({
    reference: 20e-6,
    hours: 6.5,
    sigma: scaleForTime(20e-6, 6.5 * 3600, MEASURE_INTERVAL),
    illustrative: true,
  }),
});
