// SIM-022: the measured values that stand in sentences of the page, written through the formatter
// in the visitor's format. All come from the data of the page. Keys are those of the locale file.
import { ZOOM_SPAN } from '../../lib/render/ladder-scene.js';
import { LIGHT_YEAR } from '../../lib/physics/constants.js';
import {
  COSMOLOGY,
  EDGE,
  H0_EARLY,
  H0_LADDER,
  MEGAPARSEC,
  OBJECTS,
  RADIATION,
} from '../../lib/physics/ladder-data.js';

const objectOf = (/** @type {string} */ id) =>
  /** @type {(typeof OBJECTS)[number]} */ (OBJECTS.find((one) => one.id === id));

/**
 * @param {(value: number, decimals: number) => string} formatNumber
 * @returns {Record<string, Record<string, string>>}
 */
export function sentenceValues(formatNumber) {
  const gly = (/** @type {number} */ metres) => formatNumber(metres / (1e9 * LIGHT_YEAR), 1);
  return {
    'sim022.where.zoom.note': { span: formatNumber(ZOOM_SPAN, 0) },
    'sim022.caption.galcentre': {
      distance: formatNumber(7.9, 1),
      error: formatNumber(0.2, 1),
      unit: 'kpc',
    },
    'sim022.caption.polaris': { hst: formatNumber(6.26, 2), hip: formatNumber(7.54, 2) },
    'sim022.caption.sn1994d': { rate: formatNumber(65, 0) },
    'sim022.caption.sn1997cj': {
      z: formatNumber(objectOf('sn1997cj').redshift ?? 0, 2),
      modulus: formatNumber(42.4, 2),
      lmc: formatNumber(18.5, 2),
      rate: formatNumber(65.2, 1),
    },
    'sim022.caption.sn1997ff': { z: formatNumber(objectOf('sn1997ff').redshift ?? 0, 1) },
    'sim022.caption.moon': { axis: formatNumber(objectOf('moon').distance / 1e9, 4) },
    'sim022.crisis.text': {
      ladder: formatNumber(H0_LADDER.value, 2),
      ladderError: formatNumber(H0_LADDER.error, 2),
      early: formatNumber(H0_EARLY.value, 1),
      earlyError: formatNumber(H0_EARLY.error, 1),
    },
    'sim022.explain.cosmology': {
      h0: formatNumber(COSMOLOGY.h0 * (MEGAPARSEC / 1000), 1),
      matter: formatNumber(COSMOLOGY.omegaM, 3),
      radiation: `${formatNumber(COSMOLOGY.omegaR * 1e5, 2)} × 10⁻⁵`,
      temperature: formatNumber(RADIATION.temperature, 4),
      neutrinos: formatNumber(RADIATION.neutrinos, 3),
      edge: gly(EDGE.distance),
      computed: gly(EDGE.computed),
      ladderRate: formatNumber(H0_LADDER.value, 2),
      ladderEdge: gly(EDGE.ladder),
    },
  };
}
