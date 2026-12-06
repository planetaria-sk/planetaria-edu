// SIM-005: the values of its sentences.
import { DEPTH_AXIS, ENLARGED_TOP } from '../../lib/core/transit-state.js';
import { systemById } from '../../lib/physics/transit-systems.js';
import { centralDuration, depthAt, orbitalSpeed } from '../../lib/physics/transit.js';

const DEGREE = Math.PI / 180;
/** @param {string} id */
const ringOf = (id) =>
  /** @type {import('../../lib/physics/transit.js').Ring} */ (systemById(id).ring);

/**
 * The measured values that stand in sentences of this page, written through the formatter in the
 * visitor's format. The values come from the models and constants; those typed here are cited
 * ones that no model holds. Keys are those of the locale file.
 *
 * @param {(value: number, decimals: number) => string} formatNumber
 * @returns {Record<string, Record<string, string>>}
 */
export function sentenceValues(formatNumber) {
  const earth = systemById('earth');
  const moon = /** @type {{ radius: number, offset: number }} */ (systemById('earth-moon').moon);
  const saturnRing = ringOf('saturn');
  const modelRing = ringOf('model-ring');
  /** @param {number} part Between 0 and 1, shown in percent. */
  const share = (part) => formatNumber(part * 100, 0);
  const [c, b, cassini, a] = saturnRing.bands.map((band) => share(band.opacity));
  const tilt = formatNumber(saturnRing.tilt / DEGREE, 1);
  const percentOfTop = formatNumber(ENLARGED_TOP * 100, 2);
  const ppmOfTop = formatNumber(ENLARGED_TOP * 1e6, 0);
  return {
    'sim005.curve.axis.common': {
      line: formatNumber(DEPTH_AXIS.floor * 1000, 3),
      floor: formatNumber(DEPTH_AXIS.floor * 100, 4),
    },
    'sim005.curve.axis.enlarged': { top: percentOfTop, ppm: ppmOfTop },
    'sim005.panel.note': { ppm: ppmOfTop, percent: percentOfTop },
    'sim005.note.saturn': { tilt },
    'sim005.note.saturn-rings': { tilt },
    'sim005.note.earth-moon': {
      radius: formatNumber(moon.radius / 1000, 0),
      distance: formatNumber(-moon.offset / 1000, 0),
    },
    'sim005.explain.duration': {
      hours: formatNumber(
        centralDuration(
          earth.star.radius,
          orbitalSpeed(earth.orbit.semiMajorAxis, earth.orbit.period),
        ) / 3600,
        0,
      ),
      ppm: formatNumber(depthAt(earth, 0) * 1e6, 0),
    },
    // The bin of radii in which Essack et al. (2023) place the planet, in radii of the Earth.
    'sim005.explain.massive': { from: formatNumber(1.6, 1), to: formatNumber(2, 0) },
    'sim005.explain.chosen': {
      tilt,
      c,
      b,
      cassini,
      a,
      ringTilt: formatNumber(modelRing.tilt / DEGREE, 0),
      ringShare: share(modelRing.bands[0].opacity),
    },
  };
}
