// SIM-014: the measured values that stand in sentences of the page, written through the formatter
// in the visitor's format. Those a model holds come from there. Keys are those of the locale file.
import { dayState } from '../../lib/core/day-view.js';
import { ENLARGEMENT, sizeChart } from '../../lib/core/size-chart.js';
import { ARCSECOND, DEGREE, MILLIARCSECOND } from '../../lib/physics/angles.js';
import { SYNODIC_MONTH_DAYS } from '../../lib/physics/moon-face.js';
import { PLANETS } from '../../lib/physics/sky-catalogue.js';

/**
 * @param {(value: number, decimals: number) => string} formatNumber
 * @returns {Record<string, Record<string, string>>}
 */
export function sentenceValues(formatNumber) {
  /** The angle a step marks, degrees, written whole. @param {string} step @param {number} [i] */
  const degrees = (step, i = 0) => formatNumber(dayState({ step }).angles[i].value / DEGREE, 0);
  /** The angle from the Sun of a phase of the row. @param {number} i */
  const phase = (i) => formatNumber(dayState({}).row[i].fromSun / DEGREE, 0);
  const chart = sizeChart();
  const coin = {
    diameter: formatNumber(chart.coin.diameter * 1000, 2),
    arcsecond: formatNumber(chart.coin.arcsecond / 1000, 1),
    milliarcsecond: formatNumber(chart.coin.milliarcsecond / 1000, 0),
  };
  return {
    'sim014.step.circle.text': { angle: degrees('circle') },
    'sim014.step.half.text': { front: degrees('half'), zenith: degrees('half', 1) },
    'sim014.step.quarter.text': { angle: degrees('quarter') },
    'sim014.step.phases.text': { a: phase(1), b: phase(2), c: phase(3), d: phase(4) },
    'sim014.step.circle.button': { angle: degrees('circle') },
    'sim014.step.half.button': { front: degrees('half'), zenith: degrees('half', 1) },
    // One degree in the smaller units: exact (SIM-014.3).
    'sim014.explain.units': {
      arcmin: formatNumber(60, 0),
      arcsec: formatNumber(3600, 0),
      mas: formatNumber(3_600_000, 0),
    },
    'sim014.explain.moon': { month: formatNumber(SYNODIC_MONTH_DAYS, 2) },
    'sim014.chart.venusNote': {
      nearest: formatNumber(chart.venus[4].diameter / ARCSECOND, 1),
      most: formatNumber(PLANETS.venus.most, 1),
    },
    'sim014.chart.saturnNote': {
      disc: formatNumber(PLANETS.saturn.most, 1),
      rings: formatNumber((chart.planets[2].ringDiameter?.largest ?? 0) / ARCSECOND, 1),
    },
    'sim014.chart.proximaNote': {
      parallax: formatNumber(chart.proxima.parallax / ARCSECOND, 2),
      mas: formatNumber(chart.proxima.parallax / MILLIARCSECOND, 0),
      share: formatNumber(chart.proxima.parallax / chart.proxima.neptune, 2),
      neptune: formatNumber(chart.proxima.neptune / ARCSECOND, 1),
      factor: formatNumber(ENLARGEMENT, 0),
    },
    'sim014.chart.coinNote': coin,
    'sim014.chart.coin': coin,
    'sim014.chart.detail': { factor: formatNumber(ENLARGEMENT, 0) },
  };
}
