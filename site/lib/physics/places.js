/**
 * The three places of the distance map of SIM-007 (owner, 2026-12-06): the Milky Way, the
 * Small Magellanic Cloud and the Andromeda galaxy. Distances in parsecs, each with its uncertainty
 * as published. Sources, abstract pages opened 2026-12-06:
 *
 * - Small Magellanic Cloud, the place of Leavitt's stars (owner, 2026-12-06): Graczyk et al. 2020,
 *   ApJ, arXiv:2010.08754, "We derive a distance to the SMC center of D_SMC=62.44 +/- 0.47 (stat.)
 *   +/- 0.81 (syst.) kpc".
 * - Andromeda galaxy: Riess, Fliri and Valls-Gabaud 2012, ApJ 745, 156, arXiv:1110.3769, "mu_0=24.42
 *   +/- 0.05 (statistical) +/- 0.03 (systematic), 765 +/- 28 kpc". The abstract does not say what
 *   the 28 kpc is, and it is kept as published.
 * - The Galactic centre, from which the extent of the Milky Way is taken: GRAVITY Collaboration
 *   2019, A&A 625, L10, arXiv:1904.05721, "R0 = 8178 +- 13(stat.) +- 22(sys.) pc".
 */

export const PLACE_NAMES = /** @type {const} */ (['milkyWay', 'smc', 'andromeda']);

export const PLACES = Object.freeze({
  /** The Sun is in it; its centre is `centre` pc away. */
  milkyWay: Object.freeze({ centre: 8178, statistical: 13, systematic: 22 }),
  /** Distance of the centre of the Small Magellanic Cloud. */
  smc: Object.freeze({ distance: 62440, statistical: 470, systematic: 810 }),
  andromeda: Object.freeze({ distance: 765000, uncertainty: 28000 }),
});

/**
 * Stars nearer than this are in the Milky Way: the stars of its disc, about 26 kpc across, lie
 * within it of the Sun (the Sun is 8.2 kpc from the centre).
 */
export const MILKY_WAY_LIMIT = 25000;
/** Stars from here outwards are in Andromeda; between the two limits, in the Clouds. */
export const SMC_LIMIT = 300000;

/**
 * @param {number} distance pc
 * @returns {'milkyWay' | 'smc' | 'andromeda'}
 */
export function placeOf(distance) {
  if (distance < MILKY_WAY_LIMIT) return 'milkyWay';
  return distance < SMC_LIMIT ? 'smc' : 'andromeda';
}
