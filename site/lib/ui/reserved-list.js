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
export const page = (slug, seed) => ({
  slug,
  titleKey: `reserved.${slug}.title`,
  descriptionKey: `reserved.${slug}.description`,
  seed,
});

/**
 * The next one is listed here, as `page(slug, seed)`, with its directory, its strings in the
 * reserved locale file and its entry in the tests of the reserved pages.
 * @type {readonly ReservedPage[]}
 */
export const RESERVED_PAGES = [page('crisis-in-cosmology', 20261222)];
