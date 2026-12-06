// SIM-012: the values of its sentences.
import { AMOUNT, MEGAYEAR, STEP } from '../../lib/core/galaxy-state.js';
import { KILOPARSEC, NGC3198 } from '../../lib/physics/galaxy-rotation.js';
import { RING_RADII } from '../../lib/render/galaxy-scene.js';

/**
 * The measured values that stand in sentences of this page, written through the formatter in the
 * visitor's format. The values come from the models and constants; those typed here are cited
 * ones that no model holds. Keys are those of the locale file.
 *
 * @param {(value: number, decimals: number) => string} formatNumber
 * @returns {Record<string, Record<string, string>>}
 */
export function sentenceValues(formatNumber) {
  const radius = formatNumber(NGC3198.shareRadius / KILOPARSEC, 0);
  const step = formatNumber(STEP / MEGAYEAR, 0);
  const [inner, middle, outer] = RING_RADII.map((ring) => formatNumber(ring, 0));
  return {
    'sim012.assumptions': { distance: formatNumber(NGC3198.distanceMpc, 1) },
    'sim012.galaxy.note': { inner, middle, outer },
    // The share of the mass of the Solar System that is in the Sun, percent.
    'sim012.solar.note': { sun: formatNumber(99.8, 1) },
    'sim012.dark.mark': { documented: formatNumber(AMOUNT.documented * 100, 0) },
    'sim012.share': { radius },
    'sim012.timescaleStepped': { step },
    'sim012.stepped': { step },
    'sim012.explain.model': { disc: formatNumber(NGC3198.discMass / 1e9, 0), radius },
    'sim012.explain.fit': {
      from: formatNumber(NGC3198.measured.from / KILOPARSEC, 2),
      to: formatNumber(NGC3198.measured.to / KILOPARSEC, 1),
      // The largest difference of the model from the measured speeds, km/s (model page).
      speed: formatNumber(8, 0),
    },
  };
}
