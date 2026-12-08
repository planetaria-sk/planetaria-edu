/**
 * The state of SIM-022, the cosmic distance ladder: the view, the chosen rung or further method,
 * the uncertainty of each rung and what follows from them, and the session of the page. Every value
 * shown comes from the models; the worked examples call the models of the pages that teach each
 * method. Nothing here reads wall-clock time or the page.
 *
 * Distances are in metres and the uncertainties in per cent of a distance.
 */
import { PARSEC, SECONDS_PER_DAY, SPEED_OF_LIGHT } from '../physics/constants.js';
import {
  absoluteMagnitude,
  apparentMagnitude,
  distanceFromMagnitudes,
} from '../physics/cepheid.js';
import { comovingDistance, lookbackTime } from '../physics/flat-cosmology.js';
import { distanceOfParallax } from '../physics/parallax.js';
import { STARS } from '../physics/parallax-data.js';
import {
  COMA_SUPERNOVAE,
  COSMOLOGY,
  EDGE,
  FURTHER_METHODS,
  LANDMARKS,
  OBJECTS,
  PEAK_MAGNITUDE,
  RUNGS,
  RUNG_IDS,
  SLIDER_RANGE,
  UNCERTAINTY,
} from '../physics/ladder-data.js';
import {
  accumulate,
  distanceFromModulus,
  distanceFromRoundTrip,
  rangeOf,
  roundTripTime,
} from '../physics/ladder.js';
import { presetParameters } from './cepheid-state.js';

/** The page opens on the ladder with the Cepheids chosen, as the owner decided (SIM-022.3). */
export const DEFAULTS = Object.freeze({
  view: /** @type {string} */ ('ladder'),
  rung: /** @type {string} */ ('cepheids'),
  further: /** @type {boolean} */ (false),
  method: /** @type {string | null} */ (null),
});
export const VIEWS = Object.freeze(['ladder', 'where']);
/** The seven objects on the distance line of view 2 (SIM-022.8), nearest first. */
export const WHERE_IDS = Object.freeze([
  'sun',
  'proxima',
  'lmc',
  'andromeda',
  'sn1994d',
  'quasar3c273',
  'jades',
]);

const STARTS = Object.freeze(
  RUNG_IDS.map(
    (id) => /** @type {Record<string, { percent: number }>} */ (UNCERTAINTY)[id].percent,
  ),
);

/** @param {string} id */
function objectOf(id) {
  const found = [...OBJECTS, ...LANDMARKS].find((one) => one.id === id);
  if (!found) throw new RangeError(`unknown object "${id}"`);
  return found;
}

/** @param {number[]} sigmas */
function assertSigmas(sigmas) {
  if (!Array.isArray(sigmas) || sigmas.length !== RUNG_IDS.length) {
    throw new RangeError(`one uncertainty for each of ${RUNG_IDS.length} rungs`);
  }
  for (const percent of sigmas) {
    if (!(percent >= SLIDER_RANGE.min && percent <= SLIDER_RANGE.max)) {
      throw new RangeError(
        `an uncertainty is from ${SLIDER_RANGE.min} to ${SLIDER_RANGE.max} per cent, got ${percent}`,
      );
    }
  }
}

/**
 * The worked example of each rung. Each is made by the model of the page that teaches the method
 * (SIM-013 parallax, SIM-007 Cepheids), by the platform's cosmology, or by the arithmetic of the
 * ladder; no number of another page is typed here but the cited ones in ladder-data.js.
 */
function makeExamples() {
  const moon = objectOf('moon').distance;
  const roundTrip = roundTripTime(moon);

  const star = STARS[0];
  const parallaxDistance = distanceOfParallax(star.parallax);

  // The star V1 of the Andromeda galaxy, as the preset of the page on Cepheids has it.
  const v1 = presetParameters('v1');
  const period = v1.periodB * SECONDS_PER_DAY;
  const absolute = absoluteMagnitude(period);
  const cepheidDistance = v1.distanceB * PARSEC;
  const apparent = apparentMagnitude(absolute, cepheidDistance);

  const peak = PEAK_MAGNITUDE.value;
  return Object.freeze({
    radar: Object.freeze({
      object: 'moon',
      distance: moon,
      roundTrip,
      found: distanceFromRoundTrip(roundTrip),
    }),
    parallax: Object.freeze({
      star: star.id,
      parallax: star.parallax,
      error: star.error,
      distance: parallaxDistance,
    }),
    cepheids: Object.freeze({
      object: 'andromeda',
      periodDays: v1.periodB,
      absolute,
      apparent,
      modulus: apparent - absolute,
      distance: cepheidDistance,
      found: distanceFromMagnitudes(apparent, absolute),
    }),
    supernovae: Object.freeze({
      object: 'coma',
      apparent: COMA_SUPERNOVAE.magnitude,
      absolute: peak,
      modulus: COMA_SUPERNOVAE.magnitude - peak,
      distance: distanceFromModulus(COMA_SUPERNOVAE.magnitude, peak),
      published: objectOf('coma').distance,
    }),
    // The two objects of the page placed by their redshift. The distance is the one of the page's
    // cosmology (as for the object itself), and the speed of recession today is H0 times it,
    // with the H0 of that cosmology: it is not c times z, and may exceed c.
    redshift: Object.freeze({
      objects: Object.freeze(
        ['abell370', 'jades'].map((id) => {
          const z = /** @type {number} */ (objectOf(id).redshift);
          const distance = comovingDistance(z, COSMOLOGY);
          const speed = COSMOLOGY.h0 * distance;
          return Object.freeze({ object: id, z, distance, speed, ratio: speed / SPEED_OF_LIGHT });
        }),
      ),
    }),
  });
}

/**
 * The time light has travelled from an object placed by its redshift, s; null for the others.
 * @param {string} id
 */
export function travelTime(id) {
  const { redshift } = objectOf(id);
  return redshift === undefined ? null : lookbackTime(redshift, COSMOLOGY);
}

const EXAMPLES = makeExamples();
/** The worked example of every rung, in SI units. */
export const examples = () => EXAMPLES;

/**
 * Everything the page shows.
 * @param {{ view?: string, rung?: string, further?: boolean, method?: string | null,
 *   sigmas?: number[] }} input
 */
export function computeState({
  view = DEFAULTS.view,
  rung = DEFAULTS.rung,
  further = DEFAULTS.further,
  method = DEFAULTS.method,
  sigmas = [...STARTS],
}) {
  if (!VIEWS.includes(view)) throw new RangeError(`unknown view "${view}"`);
  const index = RUNG_IDS.indexOf(rung);
  if (index < 0) throw new RangeError(`unknown rung "${rung}"`);
  if (method !== null && !FURTHER_METHODS.some((one) => one.id === method)) {
    throw new RangeError(`unknown method "${method}"`);
  }
  if (method !== null && !further) throw new RangeError('a further method needs them shown');
  assertSigmas(sigmas);
  const accumulated = accumulate(sigmas);

  const reach = RUNGS[index];
  const detail = method
    ? { kind: 'method', id: method }
    : {
        kind: 'rung',
        id: rung,
        from: reach.from,
        to: reach.to,
        calibratedBy: index > 0 ? RUNG_IDS[index - 1] : null,
        calibrates: index < RUNG_IDS.length - 1 ? RUNG_IDS[index + 1] : null,
        objects: [...OBJECTS, ...LANDMARKS].filter((one) => one.rung === rung).map((one) => one.id),
      };

  /** @param {number} distance @param {number} percent */
  const bar = (distance, percent) => {
    const { low, high } = rangeOf(distance, percent);
    return { distance, percent, low, high };
  };
  const where = {
    objects: WHERE_IDS.map((id) => {
      const one = objectOf(id);
      return { id, rung: one.rung, ...bar(one.distance, accumulated[RUNG_IDS.indexOf(one.rung)]) };
    }),
    edge: bar(EDGE.distance, accumulated[RUNG_IDS.length - 1]),
  };
  return {
    view,
    rung,
    further,
    method,
    detail,
    sigmas: [...sigmas],
    accumulated,
    where,
  };
}

/** The state of one visit to the page: what the visitor has chosen and set. */
export function createSession() {
  let input = { ...DEFAULTS, sigmas: [...STARTS] };
  const listeners = new Set();

  const state = () => computeState(input);
  /** @param {Partial<typeof input>} change */
  function set(change) {
    const next = { ...input, ...change };
    computeState(next);
    input = next;
    for (const listener of listeners) listener(state());
  }

  return {
    getState: state,
    /** @param {(state: ReturnType<typeof computeState>) => void} listener */
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    /** @param {string} view */
    chooseView: (view) => set({ view }),
    /** Choosing a rung puts a further method away. @param {string} rung */
    chooseRung: (rung) => set({ rung, method: null }),
    /** @param {boolean} shown */
    setFurther: (shown) => set({ further: shown, method: shown ? input.method : null }),
    /** @param {string} method */
    chooseMethod: (method) => set({ method }),
    /** @param {number} index @param {number} percent */
    setSigma(index, percent) {
      if (!Number.isInteger(index) || index < 0 || index >= RUNG_IDS.length) {
        throw new RangeError(`no rung ${index}`);
      }
      const sigmas = [...input.sigmas];
      sigmas[index] = percent;
      set({ sigmas });
    },
    resetSigmas: () => set({ sigmas: [...STARTS] }),
    reset: () => set({ ...DEFAULTS, sigmas: [...STARTS] }),
  };
}
