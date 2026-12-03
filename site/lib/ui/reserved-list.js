/**
 * The planned simulations that have an address and no content yet. The addresses are permanent:
 * an address is never renamed. The epic that builds a simulation replaces the page at its
 * address and takes its entry off this list.
 *
 * The seed fixes the illustrative star field of the page.
 */

/**
 * @typedef {{ slug: string, titleKey: string, descriptionKey: string, seed: number }} ReservedPage
 */

/**
 * @param {string} slug Directory under site/simulations/.
 * @param {number} seed
 * @returns {ReservedPage}
 */
const page = (slug, seed) => ({
  slug,
  titleKey: `reserved.${slug}.title`,
  descriptionKey: `reserved.${slug}.description`,
  seed,
});

/** @type {readonly ReservedPage[]} */
export const RESERVED_PAGES = [
  page('kepler-second-law', 20261204),
  page('newton-cannon', 20261205),
  page('planetary-transits', 20261206),
  page('supernova-refsdal', 20261207),
  page('cepheids-and-distance', 20261208),
  page('gravitational-lens', 20261209),
  page('geocentric-heliocentric', 20261210),
  page('mars-retrograde-motion', 20261213),
  page('jupiter-moons', 20261211),
  page('galaxy-rotation-curves', 20261212),
];
