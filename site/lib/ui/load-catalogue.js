/**
 * Loads the shared catalogue of stars (site/assets/data/catalogues/hyg-v42-bright.json, registry
 * record hyg-bright-extract) for any page. The address is relative to this module, so it holds
 * under any subpath.
 */
import { readCatalogue } from '../physics/star-catalogue.js';

export const CATALOGUE_URL = new URL(
  '../../assets/data/catalogues/hyg-v42-bright.json',
  import.meta.url,
);

/**
 * @param {typeof fetch} [fetcher]
 * @returns {Promise<import('../physics/star-catalogue.js').Catalogue>}
 */
export async function loadCatalogue(fetcher = fetch) {
  const response = await fetcher(CATALOGUE_URL);
  if (!response.ok)
    throw new Error(`The catalogue of stars could not be loaded (${response.status}).`);
  return readCatalogue(await response.json());
}
