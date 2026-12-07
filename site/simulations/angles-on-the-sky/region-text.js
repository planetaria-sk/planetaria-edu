// SIM-014: the sentences about a region of the night picture, with the numbers of its view written
// through the formatter of the page. A pure function of a view: no DOM.
import { ARCMINUTE, ARCSECOND, DEGREE } from '../../lib/physics/angles.js';
import { LIGHT_YEAR, PARSEC } from '../../lib/physics/constants.js';
import { EYE_LIMIT } from '../../lib/physics/sky-catalogue.js';

/** The distance of the Pleiades as the Commons description of the photograph gives it, light years. */
const PLEIADES_DISTANCE_LY = 444;

/**
 * @param {ReturnType<typeof import('../../lib/core/region-view.js').regionView>} view
 * @param {(value: number, decimals: number) => string} number
 * @returns {{ key: string, tokens: Record<string, string> }}
 */
export function regionSentence(view, number) {
  const angle = (/** @type {string} */ id) =>
    /** @type {number} */ (view.angles.find((a) => a.id === id)?.value);
  /** @type {any} */
  const v = view;
  switch (`${view.region}${view.level}`) {
    case 'bowl0':
      return {
        key: 'sim014.text.bowl',
        tokens: {
          md: number(angle('megrez-dubhe') / DEGREE, 0),
          dm: number(angle('dubhe-merak') / DEGREE, 0),
          fist: number(v.hand[0].angle / DEGREE, 0),
          fingers: number(v.hand[1].angle / DEGREE, 0),
          dubhe: number(v.distances.dubhe / LIGHT_YEAR, 0),
          merak: number(v.distances.merak / LIGHT_YEAR, 0),
        },
      };
    case 'mizar0':
      return {
        key: 'sim014.text.mizar0',
        tokens: {
          angle: number(angle('mizar-alcor') / ARCMINUTE, 1),
          limit: number(EYE_LIMIT / ARCMINUTE, 0),
          apart: number(v.apart.value / PARSEC, 2),
          error: number(v.apart.error / PARSEC, 2),
          pair: number(v.doubles[0].separation / ARCSECOND, 1),
        },
      };
    case 'mizar1':
      return {
        key: 'sim014.text.mizar1',
        tokens: { angle: number(angle('mizar-ab') / ARCSECOND, 1) },
      };
    case 'pleiades0':
      return {
        key: 'sim014.text.pleiades',
        tokens: {
          extent: number(angle('extent') / ARCMINUTE, 0),
          moon: number(angle('moon') / ARCMINUTE, 1),
          distance: number(PLEIADES_DISTANCE_LY, 0),
          turn: number(v.turn / DEGREE, 0),
        },
      };
    case 'lyrae0':
      return {
        key: 'sim014.text.lyrae0',
        tokens: {
          angle: number(angle('wide') / ARCSECOND, 0),
          period: number(v.bound.period, 0),
          first: number(v.doubles[0].separation / ARCSECOND, 1),
          second: number(v.doubles[1].separation / ARCSECOND, 1),
          factor: number(v.enlargement, 0),
        },
      };
    default:
      throw new RangeError(`no text for the view ${view.region}${view.level}`);
  }
}
