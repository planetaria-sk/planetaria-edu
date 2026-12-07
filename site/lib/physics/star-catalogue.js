/**
 * The shared catalogue of stars of the platform: reads the extract of the HYG database in
 * site/assets/data/catalogues/hyg-v42-bright.json (registry record hyg-bright-extract, licence
 * CC BY-SA 4.0). Pure: the file is fetched by site/lib/ui/load-catalogue.js.
 */
import { ARCSECOND, DEGREE } from './angles.js';

/**
 * @typedef {{
 *   hip: number, hr: number, ra: number, dec: number, magnitude: number, pmRa: number,
 *   pmDec: number, name: string, bayer: string, constellation: string,
 * }} CatalogueStar `hip` or `hr` is 0 where the star has no number there. Angles in rad, the
 *   proper motions in rad per year, `pmRa` as seen on the sky (mas per year in the file).
 * @typedef {{
 *   stars: CatalogueStar[], byHip: Map<number, CatalogueStar>, byHr: Map<number, CatalogueStar>,
 *   byName: Map<string, CatalogueStar>, limit: number,
 * }} Catalogue
 */

const MAS = ARCSECOND / 1000;

/**
 * @param {{ limit: number, stars: (number | string)[][] }} data The parsed file.
 * @returns {Catalogue}
 */
export function readCatalogue(data) {
  /** @type {CatalogueStar[]} */
  const stars = data.stars.map(
    ([hip, hr, raDeg, decDeg, magnitude, pmRaMas, pmDecMas, name, bayer, constellation]) => ({
      hip: /** @type {number} */ (hip),
      hr: /** @type {number} */ (hr),
      ra: /** @type {number} */ (raDeg) * DEGREE,
      dec: /** @type {number} */ (decDeg) * DEGREE,
      magnitude: /** @type {number} */ (magnitude),
      pmRa: /** @type {number} */ (pmRaMas) * MAS,
      pmDec: /** @type {number} */ (pmDecMas) * MAS,
      name: /** @type {string} */ (name),
      bayer: /** @type {string} */ (bayer),
      constellation: /** @type {string} */ (constellation),
    }),
  );
  return {
    stars,
    limit: data.limit,
    byHip: new Map(stars.filter((s) => s.hip).map((s) => [s.hip, s])),
    byHr: new Map(stars.filter((s) => s.hr).map((s) => [s.hr, s])),
    byName: new Map(stars.filter((s) => s.name).map((s) => [s.name, s])),
  };
}

/**
 * The place of a star so many years after the epoch of the file, by its proper motion (a straight
 * line on the sky, enough for decades).
 * @param {CatalogueStar} star @param {number} years
 * @returns {{ ra: number, dec: number }}
 */
export const atEpoch = (star, years) => ({
  ra: star.ra + (star.pmRa * years) / Math.cos(star.dec),
  dec: star.dec + star.pmDec * years,
});
