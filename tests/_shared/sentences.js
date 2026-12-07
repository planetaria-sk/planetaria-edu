// The strings of the locale files as the pages say them with nothing stored: the measured values
// that stand in sentences filled in through the formatter, in the default format. Every other
// token stays as it is in the file. For the tests, which pin what a sentence says.
import { readFileSync } from 'node:fs';
import { numberFormatter } from '../../site/lib/core/format.js';
import { sentenceValues as sim002 } from '../../site/simulations/hohmann-transfer/sentence-values.js';
import { sentenceValues as sim004 } from '../../site/simulations/newton-cannon/sentence-values.js';
import { sentenceValues as sim005 } from '../../site/simulations/planetary-transits/sentence-values.js';
import { sentenceValues as sim007 } from '../../site/simulations/cepheids-and-distance/sentence-values.js';
import { sentenceValues as sim008 } from '../../site/simulations/gravitational-lens/sentence-values.js';
import { sentenceValues as sim010 } from '../../site/simulations/mars-retrograde-motion/sentence-values.js';
import { sentenceValues as sim011 } from '../../site/simulations/jupiter-moons/sentence-values.js';
import { sentenceValues as sim012 } from '../../site/simulations/galaxy-rotation-curves/sentence-values.js';
import { sentenceValues as sim013 } from '../../site/simulations/stellar-parallax/sentence-values.js';
import { sentenceValues as sim014 } from '../../site/simulations/angles-on-the-sky/sentence-values.js';
import { sentenceValues as sim016 } from '../../site/simulations/star-field-transits/sentence-values.js';
import { sentenceValues as sim022 } from '../../site/simulations/cosmic-distance-ladder/sentence-values.js';

const VALUES = {
  'sim-002': sim002,
  'sim-004': sim004,
  'sim-005': sim005,
  'sim-007': sim007,
  'sim-008': sim008,
  'sim-010': sim010,
  'sim-011': sim011,
  'sim-012': sim012,
  'sim-013': sim013,
  'sim-014': sim014,
  'sim-016': sim016,
  'sim-022': sim022,
};

/**
 * @param {string} namespace For example `sim-005`.
 * @returns {Record<string, string>} Empty when the locale file cannot be read.
 */
export function shownStrings(namespace) {
  let strings;
  try {
    const file = new URL(`../../site/locales/sk/${namespace}.json`, import.meta.url);
    strings = JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return {};
  }
  const written = VALUES[namespace]?.(numberFormatter().formatNumber) ?? {};
  for (const [key, tokens] of Object.entries(written)) {
    for (const [name, value] of Object.entries(tokens)) {
      strings[key] = strings[key].replaceAll(`{${name}}`, value);
    }
  }
  return strings;
}
